import request from 'supertest';
import { app } from '../server';
import { hashPassword, setPool } from '../auth';
import { Pool } from 'pg';

// Mock database pool for testing without a real PostgreSQL instance
const mockEmployees: Map<number, any> = new Map();

const mockPool = {
  query: jest.fn(),
};

beforeAll(async () => {
  // Replace the real pool with the mock
  setPool(mockPool as unknown as Pool);
});

afterAll(async () => {
  // Restore the real pool
  setPool(new Pool({ connectionString: process.env.DATABASE_URL }));
});

beforeEach(() => {
  mockEmployees.clear();
  jest.clearAllMocks();

  // Seed some mock employees
  mockEmployees.set(1, {
    id: 1,
    full_name: 'Admin User',
    email: 'admin@company.com',
    phone: '+1-555-0100',
    department: 'HR',
    designation: 'HR Manager',
    date_of_joining: '2020-01-01',
    manager_id: null,
    status: 'ACTIVE',
    created_at: '2020-01-01T00:00:00Z',
    updated_at: '2020-01-01T00:00:00Z',
  });
  mockEmployees.set(2, {
    id: 2,
    full_name: 'Manager One',
    email: 'manager1@company.com',
    phone: '+1-555-0101',
    department: 'Engineering',
    designation: 'Engineering Lead',
    date_of_joining: '2021-01-15',
    manager_id: 1,
    status: 'ACTIVE',
    created_at: '2021-01-15T00:00:00Z',
    updated_at: '2021-01-15T00:00:00Z',
  });
  mockEmployees.set(3, {
    id: 3,
    full_name: 'Employee One',
    email: 'employee1@company.com',
    phone: '+1-555-0110',
    department: 'Engineering',
    designation: 'Software Engineer',
    date_of_joining: '2022-01-10',
    manager_id: 2,
    status: 'ACTIVE',
    created_at: '2022-01-10T00:00:00Z',
    updated_at: '2022-01-10T00:00:00Z',
  });
  mockEmployees.set(4, {
    id: 4,
    full_name: 'Employee Two',
    email: 'employee2@company.com',
    phone: '+1-555-0111',
    department: 'Sales',
    designation: 'Sales Executive',
    date_of_joining: '2022-02-15',
    manager_id: 3,
    status: 'ACTIVE',
    created_at: '2022-02-15T00:00:00Z',
    updated_at: '2022-02-15T00:00:00Z',
  });
});

function mockQuery(rows: any, rowCount?: number) {
  return {
    rows,
    rowCount: rowCount ?? rows.length,
  };
}

describe('Employee Management API', () => {
  let adminToken: string;
  let managerToken: string;
  let employeeToken: string;

  beforeAll(async () => {
    // Get admin token
    const adminPassword = 'adminpassword123';
    const adminHash = await hashPassword(adminPassword);

    (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([{
      id: 1,
      email: 'admin@company.com',
      password_hash: adminHash,
      role: 'ADMIN',
      created_at: new Date().toISOString(),
    }]));

    const adminLoginRes = await request(app)
      .post('/api/login')
      .send({ email: 'admin@company.com', password: adminPassword });
    adminToken = adminLoginRes.body.token;

    // Get manager token
    const managerPassword = 'managerpassword123';
    const managerHash = await hashPassword(managerPassword);

    (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([{
      id: 2,
      email: 'manager1@company.com',
      password_hash: managerHash,
      role: 'MANAGER',
      created_at: new Date().toISOString(),
    }]));

    const managerLoginRes = await request(app)
      .post('/api/login')
      .send({ email: 'manager1@company.com', password: managerPassword });
    managerToken = managerLoginRes.body.token;

    // Get employee token
    const empPassword = 'emppassword123';
    const empHash = await hashPassword(empPassword);

    (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([{
      id: 3,
      email: 'employee1@company.com',
      password_hash: empHash,
      role: 'EMPLOYEE',
      created_at: new Date().toISOString(),
    }]));

    const empLoginRes = await request(app)
      .post('/api/login')
      .send({ email: 'employee1@company.com', password: empPassword });
    employeeToken = empLoginRes.body.token;
  });

  describe('GET /api/employees - List employees', () => {
    it('should return paginated employee list for ADMIN', async () => {
      const allEmployees = Array.from(mockEmployees.values());
      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([{ count: allEmployees.length.toString() }]))
        .mockResolvedValueOnce(mockQuery(allEmployees));

      const response = await request(app)
        .get('/api/employees')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.employees).toBeDefined();
      expect(response.body.pagination).toBeDefined();
      expect(response.body.employees.length).toBeGreaterThan(0);
    });

    it('should allow MANAGER to list employees', async () => {
      const allEmployees = Array.from(mockEmployees.values());
      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([{ count: allEmployees.length.toString() }]))
        .mockResolvedValueOnce(mockQuery(allEmployees));

      const response = await request(app)
        .get('/api/employees')
        .set('Authorization', `Bearer ${managerToken}`);

      expect(response.status).toBe(200);
    });

    it('should allow EMPLOYEE to list only their own data', async () => {
      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([{ count: '1' }]))
        .mockResolvedValueOnce(mockQuery([mockEmployees.get(3)]));

      const response = await request(app)
        .get('/api/employees')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(200);
      expect(response.body.employees).toHaveLength(1);
      expect(response.body.employees[0].id).toBe(3);
    });

    it('should filter by search term', async () => {
      const allEmployees = Array.from(mockEmployees.values());
      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([{ count: allEmployees.length.toString() }]))
        .mockResolvedValueOnce(mockQuery(allEmployees));

      const response = await request(app)
        .get('/api/employees?search=Manager')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });

    it('should filter by department', async () => {
      const allEmployees = Array.from(mockEmployees.values());
      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([{ count: allEmployees.length.toString() }]))
        .mockResolvedValueOnce(mockQuery(allEmployees));

      const response = await request(app)
        .get('/api/employees?department=Engineering')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app).get('/api/employees');
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/employees/:id - View employee', () => {
    it('should return employee details for ADMIN', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([mockEmployees.get(1)]));

      const response = await request(app)
        .get('/api/employees/1')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.employee).toBeDefined();
      expect(response.body.employee.id).toBe(1);
      expect(response.body.employee.fullName).toBe('Admin User');
    });

    it('should return 404 for non-existent employee', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([]));

      const response = await request(app)
        .get('/api/employees/999')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
      expect(response.body.errors).toBeDefined();
    });

    it('should allow EMPLOYEE to view their own profile', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([mockEmployees.get(3)]));

      const response = await request(app)
        .get('/api/employees/3')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(200);
      expect(response.body.employee.id).toBe(3);
    });

    it('should deny EMPLOYEE access to another employee profile (404)', async () => {
      // Employee tries to view admin's profile - should not find it due to role filter
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([]));

      const response = await request(app)
        .get('/api/employees/1')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/employees - Create employee', () => {
    it('should create a new employee as ADMIN', async () => {
      const newEmployee = {
        fullName: 'New Employee',
        email: 'newemployee@company.com',
        phone: '+1-555-0200',
        department: 'Engineering',
        designation: 'Software Engineer',
        dateOfJoining: '2024-01-01',
        managerId: 2,
      };

      // Check email uniqueness
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([]));
      // Insert and return
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([{
        id: 5,
        full_name: 'New Employee',
        email: 'newemployee@company.com',
        phone: '+1-555-0200',
        department: 'Engineering',
        designation: 'Software Engineer',
        date_of_joining: '2024-01-01',
        manager_id: 2,
        status: 'ACTIVE',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      }]));

      const response = await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newEmployee);

      expect(response.status).toBe(201);
      expect(response.body.employee).toBeDefined();
      expect(response.body.employee.email).toBe('newemployee@company.com');
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ fullName: 'Incomplete' });

      expect(response.status).toBe(400);
      expect(response.body.errors).toBeDefined();
      expect(response.body.errors.length).toBeGreaterThan(0);
    });

    it('should return 400 for duplicate email', async () => {
      const newEmployee = {
        fullName: 'Duplicate Employee',
        email: 'admin@company.com',
        phone: '+1-555-0200',
        department: 'Engineering',
        designation: 'Software Engineer',
        dateOfJoining: '2024-01-01',
      };

      // Email already exists
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([{ id: 1 }]));

      const response = await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newEmployee);

      expect(response.status).toBe(400);
      expect(response.body.errors[0].field).toBe('email');
    });

    it('should deny EMPLOYEE access to create employee (403)', async () => {
      const response = await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          fullName: 'Test',
          email: 'test@test.com',
          phone: '123',
          department: 'Eng',
          designation: 'Dev',
          dateOfJoining: '2024-01-01',
        });

      expect(response.status).toBe(403);
    });

    it('should deny MANAGER access to create employee (403)', async () => {
      const response = await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          fullName: 'Test',
          email: 'test@test.com',
          phone: '123',
          department: 'Eng',
          designation: 'Dev',
          dateOfJoining: '2024-01-01',
        });

      expect(response.status).toBe(403);
    });
  });

  describe('PUT /api/employees/:id - Update employee', () => {
    it('should update an employee as ADMIN', async () => {
      const updateData = {
        fullName: 'Updated Manager',
        designation: 'Senior Engineering Lead',
      };

      // Check employee exists
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([{ id: 2 }]));
      // No email conflict
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([]));
      // Manager validation (not applicable here)
      // Update and return
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([{
        id: 2,
        full_name: 'Updated Manager',
        email: 'manager1@company.com',
        phone: '+1-555-0101',
        department: 'Engineering',
        designation: 'Senior Engineering Lead',
        date_of_joining: '2021-01-15',
        manager_id: 1,
        status: 'ACTIVE',
        created_at: '2021-01-15T00:00:00Z',
        updated_at: '2021-01-15T00:00:00Z',
      }]));

      const response = await request(app)
        .put('/api/employees/2')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.employee.designation).toBe('Senior Engineering Lead');
    });

    it('should return 404 for non-existent employee', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([]));

      const response = await request(app)
        .put('/api/employees/999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ fullName: 'Updated' });

      expect(response.status).toBe(404);
    });

    it('should deny EMPLOYEE access to update employee (403)', async () => {
      const response = await request(app)
        .put('/api/employees/2')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ fullName: 'Hacked' });

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/employees/:id - Deactivate employee', () => {
    it('should deactivate an employee as ADMIN', async () => {
      // Check employee exists and is active
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([{
        id: 3,
        status: 'ACTIVE',
      }]));
      // Deactivate and return
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([{
        id: 3,
        full_name: 'Employee One',
        email: 'employee1@company.com',
        phone: '+1-555-0110',
        department: 'Engineering',
        designation: 'Software Engineer',
        date_of_joining: '2022-01-10',
        manager_id: 2,
        status: 'INACTIVE',
        created_at: '2022-01-10T00:00:00Z',
        updated_at: '2022-01-10T00:00:00Z',
      }]));

      const response = await request(app)
        .delete('/api/employees/3')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('deactivated');
      expect(response.body.employee.status).toBe('INACTIVE');
    });

    it('should return 404 for non-existent employee', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([]));

      const response = await request(app)
        .delete('/api/employees/999')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
    });

    it('should return 400 for already inactive employee', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([{
        id: 3,
        status: 'INACTIVE',
      }]));

      const response = await request(app)
        .delete('/api/employees/3')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
    });

    it('should deny EMPLOYEE access to deactivate employee (403)', async () => {
      const response = await request(app)
        .delete('/api/employees/3')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(403);
    });

    it('should deny MANAGER access to deactivate employee (403)', async () => {
      const response = await request(app)
        .delete('/api/employees/3')
        .set('Authorization', `Bearer ${managerToken}`);

      expect(response.status).toBe(403);
    });
  });
});
