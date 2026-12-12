import { Request, Response, NextFunction } from 'express';
import { Pool } from 'pg';
import { AuthRequest, getPool, setPool } from './auth';
import { TABLES } from './schema';
import {
  Employee,
  EmployeeStatus,
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
  EmployeeListParams,
  PaginatedResponse,
  ErrorResponse,
  UserRole,
} from './types';

// Employee list response
interface EmployeeListResponse {
  employees: Employee[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

// Map a database row to an Employee object
function mapRowToEmployee(row: any): Employee {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    department: row.department,
    designation: row.designation,
    dateOfJoining: row.date_of_joining
      ? new Date(row.date_of_joining).toISOString().split('T')[0]
      : '',
    managerId: row.manager_id ?? null,
    status: row.status as EmployeeStatus,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : '',
  };
}

// Validate employee creation input
function validateCreateEmployee(body: any): Array<{ field: string; message: string }> {
  const errors: Array<{ field: string; message: string }> = [];

  if (!body.fullName || typeof body.fullName !== 'string' || body.fullName.trim() === '') {
    errors.push({ field: 'fullName', message: 'Full name is required' });
  }

  if (!body.email || typeof body.email !== 'string' || body.email.trim() === '') {
    errors.push({ field: 'email', message: 'Email is required' });
  }

  if (!body.phone || typeof body.phone !== 'string' || body.phone.trim() === '') {
    errors.push({ field: 'phone', message: 'Phone is required' });
  }

  if (!body.department || typeof body.department !== 'string' || body.department.trim() === '') {
    errors.push({ field: 'department', message: 'Department is required' });
  }

  if (!body.designation || typeof body.designation !== 'string' || body.designation.trim() === '') {
    errors.push({ field: 'designation', message: 'Designation is required' });
  }

  if (!body.dateOfJoining || typeof body.dateOfJoining !== 'string') {
    errors.push({ field: 'dateOfJoining', message: 'Date of joining is required (YYYY-MM-DD)' });
  } else {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(body.dateOfJoining)) {
      errors.push({ field: 'dateOfJoining', message: 'Date of joining must be in YYYY-MM-DD format' });
    }
  }

  return errors;
}

// Validate employee update input
function validateUpdateEmployee(body: any): Array<{ field: string; message: string }> {
  const errors: Array<{ field: string; message: string }> = [];

  if (body.email !== undefined && (!body.email || typeof body.email !== 'string' || body.email.trim() === '')) {
    errors.push({ field: 'email', message: 'Email is required' });
  }

  if (body.phone !== undefined && (!body.phone || typeof body.phone !== 'string' || body.phone.trim() === '')) {
    errors.push({ field: 'phone', message: 'Phone is required' });
  }

  if (body.department !== undefined && (!body.department || typeof body.department !== 'string' || body.department.trim() === '')) {
    errors.push({ field: 'department', message: 'Department is required' });
  }

  if (body.designation !== undefined && (!body.designation || typeof body.designation !== 'string' || body.designation.trim() === '')) {
    errors.push({ field: 'designation', message: 'Designation is required' });
  }

  if (body.dateOfJoining !== undefined) {
    if (typeof body.dateOfJoining !== 'string') {
      errors.push({ field: 'dateOfJoining', message: 'Date of joining is required (YYYY-MM-DD)' });
    } else {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(body.dateOfJoining)) {
        errors.push({ field: 'dateOfJoining', message: 'Date of joining must be in YYYY-MM-DD format' });
      }
    }
  }

  return errors;
}

// GET /api/employees - List employees with search, filter, pagination
export async function listEmployees(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const { search, department, page = 1, pageSize = 10 } = req.query as unknown as EmployeeListParams;

  const pageNum = Math.max(parseInt(String(page), 10) || 1, 1);
  const pageSizeNum = Math.max(Math.min(parseInt(String(pageSize), 10) || 10, 100), 1);
  const offset = (pageNum - 1) * pageSizeNum;

  try {
    // Build WHERE clause based on role
    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];
    let paramIndex = 1;

    // Role-based filtering: employees can only see their own data
    if (req.user?.role === 'EMPLOYEE') {
      whereClause += ` AND e.id = $${paramIndex++}`;
      queryParams.push(req.user.id);
    }

    // Search by name
    if (search && search.trim() !== '') {
      whereClause += ` AND e.full_name ILIKE $${paramIndex++}`;
      queryParams.push(`%${search.trim()}%`);
    }

    // Filter by department
    if (department && department.trim() !== '') {
      whereClause += ` AND e.department ILIKE $${paramIndex++}`;
      queryParams.push(`%${department.trim()}%`);
    }

    // Count total
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM ${TABLES.EMPLOYEES} e ${whereClause}`,
      queryParams
    );
    const total = parseInt(countResult.rows[0].count, 10);

    // Fetch employees
    const dataResult = await pool.query(
      `SELECT e.id, e.full_name, e.email, e.phone, e.department, e.designation,
              e.date_of_joining, e.manager_id, e.status, e.created_at, e.updated_at
       FROM ${TABLES.EMPLOYEES} e
       ${whereClause}
       ORDER BY e.id
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...queryParams, pageSizeNum, offset]
    );

    const employees = dataResult.rows.map(mapRowToEmployee);
    const totalPages = Math.ceil(total / pageSizeNum);

    res.status(200).json({
      employees,
      pagination: {
        page: pageNum,
        pageSize: pageSizeNum,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error('List employees error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}

// GET /api/employees/:id - View a single employee
export async function getEmployee(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const employeeId = parseInt(req.params.id, 10);

  if (isNaN(employeeId)) {
    res.status(400).json({
      errors: [{ field: 'id', message: 'Invalid employee ID' }],
    });
    return;
  }

  try {
    // Role-based access: employees can only view their own data
    let whereClause = 'WHERE e.id = $1';
    const queryParams: any[] = [employeeId];

    if (req.user?.role === 'EMPLOYEE') {
      whereClause += ' AND e.id = $2';
      queryParams.push(req.user.id);
    }

    const result = await pool.query(
      `SELECT e.id, e.full_name, e.email, e.phone, e.department, e.designation,
              e.date_of_joining, e.manager_id, e.status, e.created_at, e.updated_at
       FROM ${TABLES.EMPLOYEES} e
       ${whereClause}`,
      queryParams
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        errors: [{ field: 'id', message: 'Employee not found' }],
      });
      return;
    }

    res.status(200).json({ employee: mapRowToEmployee(result.rows[0]) });
  } catch (error) {
    console.error('Get employee error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}

// POST /api/employees - Create a new employee (ADMIN only)
export async function createEmployee(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const body = req.body;

  // Validate input
  const validationErrors = validateCreateEmployee(body);
  if (validationErrors.length > 0) {
    res.status(400).json({ errors: validationErrors });
    return;
  }

  const { fullName, email, phone, department, designation, dateOfJoining, managerId } = body;

  try {
    // Check if email already exists
    const existingResult = await pool.query(
      `SELECT id FROM ${TABLES.EMPLOYEES} WHERE email = $1`,
      [email]
    );

    if (existingResult.rows.length > 0) {
      res.status(400).json({
        errors: [{ field: 'email', message: 'Email already exists' }],
      });
      return;
    }

    // Validate manager exists if provided
    if (managerId) {
      const managerResult = await pool.query(
        `SELECT id FROM ${TABLES.EMPLOYEES} WHERE id = $1 AND status = 'ACTIVE'`,
        [managerId]
      );
      if (managerResult.rows.length === 0) {
        res.status(400).json({
          errors: [{ field: 'managerId', message: 'Manager not found or inactive' }],
        });
        return;
      }
    }

    // Insert employee
    const result = await pool.query(
      `INSERT INTO ${TABLES.EMPLOYEES} (full_name, email, phone, department, designation, date_of_joining, manager_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE')
       RETURNING id, full_name, email, phone, department, designation, date_of_joining, manager_id, status, created_at, updated_at`,
      [fullName.trim(), email.trim(), phone.trim(), department.trim(), designation.trim(), dateOfJoining, managerId || null]
    );

    res.status(201).json({ employee: mapRowToEmployee(result.rows[0]) });
  } catch (error) {
    console.error('Create employee error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}

// PUT /api/employees/:id - Update an employee (ADMIN only)
export async function updateEmployee(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const employeeId = parseInt(req.params.id, 10);
  const body = req.body;

  if (isNaN(employeeId)) {
    res.status(400).json({
      errors: [{ field: 'id', message: 'Invalid employee ID' }],
    });
    return;
  }

  // Validate input
  const validationErrors = validateUpdateEmployee(body);
  if (validationErrors.length > 0) {
    res.status(400).json({ errors: validationErrors });
    return;
  }

  try {
    // Check if employee exists
    const existingResult = await pool.query(
      `SELECT id FROM ${TABLES.EMPLOYEES} WHERE id = $1`,
      [employeeId]
    );

    if (existingResult.rows.length === 0) {
      res.status(404).json({
        errors: [{ field: 'id', message: 'Employee not found' }],
      });
      return;
    }

    // Check email uniqueness if email is being changed
    if (body.email) {
      const emailResult = await pool.query(
        `SELECT id FROM ${TABLES.EMPLOYEES} WHERE email = $1 AND id != $2`,
        [body.email, employeeId]
      );
      if (emailResult.rows.length > 0) {
        res.status(400).json({
          errors: [{ field: 'email', message: 'Email already exists' }],
        });
        return;
      }
    }

    // Validate manager exists if provided
    if (body.managerId !== undefined && body.managerId !== null) {
      const managerResult = await pool.query(
        `SELECT id FROM ${TABLES.EMPLOYEES} WHERE id = $1 AND status = 'ACTIVE'`,
        [body.managerId]
      );
      if (managerResult.rows.length === 0) {
        res.status(400).json({
          errors: [{ field: 'managerId', message: 'Manager not found or inactive' }],
        });
        return;
      }
    }

    // Build dynamic update query
    const updates: string[] = [];
    const queryParams: any[] = [employeeId];
    let paramIndex = 2;

    const fieldMap: Record<string, string> = {
      fullName: 'full_name',
      email: 'email',
      phone: 'phone',
      department: 'department',
      designation: 'designation',
      dateOfJoining: 'date_of_joining',
      managerId: 'manager_id',
      status: 'status',
    };

    for (const [key, dbColumn] of Object.entries(fieldMap)) {
      if (body[key] !== undefined) {
        updates.push(`${dbColumn} = $${paramIndex++}`);
        queryParams.push(body[key]);
      }
    }

    if (updates.length === 0) {
      res.status(400).json({
        errors: [{ field: 'body', message: 'No fields to update' }],
      });
      return;
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    const result = await pool.query(
      `UPDATE ${TABLES.EMPLOYEES}
       SET ${updates.join(', ')}
       WHERE id = $1
       RETURNING id, full_name, email, phone, department, designation, date_of_joining, manager_id, status, created_at, updated_at`,
      queryParams
    );

    res.status(200).json({ employee: mapRowToEmployee(result.rows[0]) });
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}

// DELETE /api/employees/:id - Deactivate an employee (ADMIN only, no hard delete)
export async function deactivateEmployee(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const employeeId = parseInt(req.params.id, 10);

  if (isNaN(employeeId)) {
    res.status(400).json({
      errors: [{ field: 'id', message: 'Invalid employee ID' }],
    });
    return;
  }

  try {
    // Check if employee exists
    const existingResult = await pool.query(
      `SELECT id, status FROM ${TABLES.EMPLOYEES} WHERE id = $1`,
      [employeeId]
    );

    if (existingResult.rows.length === 0) {
      res.status(404).json({
        errors: [{ field: 'id', message: 'Employee not found' }],
      });
      return;
    }

    if (existingResult.rows[0].status === 'INACTIVE') {
      res.status(400).json({
        errors: [{ field: 'status', message: 'Employee is already inactive' }],
      });
      return;
    }

    // Deactivate (set status to INACTIVE)
    const result = await pool.query(
      `UPDATE ${TABLES.EMPLOYEES}
       SET status = 'INACTIVE', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, full_name, email, phone, department, designation, date_of_joining, manager_id, status, created_at, updated_at`,
      [employeeId]
    );

    res.status(200).json({
      message: 'Employee deactivated successfully',
      employee: mapRowToEmployee(result.rows[0]),
    });
  } catch (error) {
    console.error('Deactivate employee error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}

// Middleware: ensure only ADMIN can access employee management routes
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({
      errors: [{ field: 'authorization', message: 'Authentication required' }],
    });
    return;
  }

  if (req.user.role !== 'ADMIN') {
    res.status(403).json({
      errors: [{ field: 'role', message: 'Insufficient permissions - admin access required' }],
    });
    return;
  }

  next();
}

export { getPool, setPool };
export type { EmployeeListResponse };