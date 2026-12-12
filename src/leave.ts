import { Response } from 'express';
import { AuthRequest, getPool } from './auth';
import { TABLES } from './schema';
import {
  LeaveType,
  LeaveStatus,
  LeaveApplicationRequest,
  LeaveRequest,
  LeaveBalance,
} from './types';

// Leave balance defaults per type
export const LEAVE_BALANCE_DEFAULTS: Record<LeaveType, { total: number }> = {
  CASUAL: { total: 12 },
  SICK: { total: 10 },
  EARNED: { total: 15 },
};

// Map a database row to a LeaveRequest object
function mapRowToLeaveRequest(row: any): LeaveRequest {
  return {
    id: row.id,
    employeeId: row.employee_id,
    managerId: row.manager_id,
    type: row.type as LeaveType,
    startDate: row.start_date ? new Date(row.start_date).toISOString().split('T')[0] : '',
    endDate: row.end_date ? new Date(row.end_date).toISOString().split('T')[0] : '',
    reason: row.reason,
    status: row.status as LeaveStatus,
    comment: row.comment ?? undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : '',
  };
}

// Map a database row to a LeaveBalance object
function mapRowToLeaveBalance(row: any): LeaveBalance {
  return {
    type: row.type as LeaveType,
    total: row.total,
    used: row.used,
    remaining: row.remaining,
  };
}

// Calculate calendar days inclusive between two dates (YYYY-MM-DD)
export function calculateLeaveDays(startDate: string, endDate: string): number {
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays + 1; // inclusive count
}

// Validate leave application input
export function validateLeaveApplication(
  body: any,
  _employeeId?: number
): Array<{ field: string; message: string }> {
  const errors: Array<{ field: string; message: string }> = [];

  // Validate type
  if (!body.type || !['CASUAL', 'SICK', 'EARNED'].includes(body.type)) {
    errors.push({
      field: 'type',
      message: 'Leave type is required and must be CASUAL, SICK, or EARNED',
    });
  }

  // Validate start date
  if (!body.startDate || typeof body.startDate !== 'string') {
    errors.push({ field: 'startDate', message: 'Start date is required (YYYY-MM-DD)' });
  } else {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(body.startDate)) {
      errors.push({ field: 'startDate', message: 'Start date must be in YYYY-MM-DD format' });
    }
  }

  // Validate end date
  if (!body.endDate || typeof body.endDate !== 'string') {
    errors.push({ field: 'endDate', message: 'End date is required (YYYY-MM-DD)' });
  } else {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(body.endDate)) {
      errors.push({ field: 'endDate', message: 'End date must be in YYYY-MM-DD format' });
    }
  }

  // Validate reason
  if (!body.reason || typeof body.reason !== 'string' || body.reason.trim() === '') {
    errors.push({ field: 'reason', message: 'Reason is required' });
  }

  // If we have valid dates, check date order and future dates
  if (
    body.startDate &&
    typeof body.startDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(body.startDate) &&
    body.endDate &&
    typeof body.endDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(body.endDate)
  ) {
    const start = new Date(body.startDate + 'T00:00:00');
    const end = new Date(body.endDate + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Date order: end date must not be before start date
    if (end < start) {
      errors.push({
        field: 'endDate',
        message: 'End date must be on or after start date',
      });
    }

    // Future dates: start date must not be in the past
    if (start < today) {
      errors.push({
        field: 'startDate',
        message: 'Start date must be today or a future date',
      });
    }
  }

  return errors;
}

// POST /api/leave/apply - Apply for leave (EMPLOYEE, MANAGER, ADMIN)
export async function applyForLeave(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const employeeId = req.user?.id;
  const body = req.body as LeaveApplicationRequest;

  if (!employeeId) {
    res.status(401).json({
      errors: [{ field: 'authorization', message: 'Authentication required' }],
    });
    return;
  }

  // Validate input
  const validationErrors = validateLeaveApplication(body, employeeId);
  if (validationErrors.length > 0) {
    res.status(400).json({ errors: validationErrors });
    return;
  }

  const { type, startDate, endDate, reason } = body;

  try {
    // Get employee's manager
    const employeeResult = await pool.query(
      `SELECT id, manager_id FROM ${TABLES.EMPLOYEES} WHERE id = $1 AND status = 'ACTIVE'`,
      [employeeId]
    );

    if (employeeResult.rows.length === 0) {
      res.status(404).json({
        errors: [{ field: 'employeeId', message: 'Employee not found or inactive' }],
      });
      return;
    }

    const managerId = employeeResult.rows[0].manager_id;

    if (!managerId) {
      res.status(400).json({
        errors: [{ field: 'managerId', message: 'Employee has no manager assigned' }],
      });
      return;
    }

    // Get leave balance for this type
    const balanceResult = await pool.query(
      `SELECT id, total, used, remaining FROM ${TABLES.LEAVE_BALANCES}
       WHERE employee_id = $1 AND type = $2`,
      [employeeId, type]
    );

    if (balanceResult.rows.length === 0) {
      res.status(400).json({
        errors: [{ field: 'type', message: 'No leave balance found for this leave type' }],
      });
      return;
    }

    const balance = balanceResult.rows[0];
    const daysRequested = calculateLeaveDays(startDate, endDate);

    // Balance check: sufficient remaining balance
    if (daysRequested > balance.remaining) {
      res.status(400).json({
        errors: [
          {
            field: 'balance',
            message: `Insufficient ${type} leave balance. Requested: ${daysRequested} day(s), Available: ${balance.remaining} day(s)`,
          },
        ],
      });
      return;
    }

    // Overlap detection: check for existing PENDING or APPROVED leave that overlaps
    const overlapResult = await pool.query(
      `SELECT id FROM ${TABLES.LEAVE_REQUESTS}
       WHERE employee_id = $1
         AND status IN ('PENDING', 'APPROVED')
         AND start_date <= $2
         AND end_date >= $3`,
      [employeeId, endDate, startDate]
    );

    if (overlapResult.rows.length > 0) {
      res.status(400).json({
        errors: [
          {
            field: 'dates',
            message: 'Leave dates overlap with an existing pending or approved leave request',
          },
        ],
      });
      return;
    }

    // Create the leave request (PENDING)
    const result = await pool.query(
      `INSERT INTO ${TABLES.LEAVE_REQUESTS}
       (employee_id, manager_id, type, start_date, end_date, reason, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'PENDING')
       RETURNING id, employee_id, manager_id, type, start_date, end_date, reason, status, comment, created_at, updated_at`,
      [employeeId, managerId, type, startDate, endDate, reason.trim()]
    );

    const leaveRequest = mapRowToLeaveRequest(result.rows[0]);

    res.status(201).json({ leaveRequest });
  } catch (error) {
    console.error('Apply for leave error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}

// GET /api/leave/balances - Get leave balances for the authenticated employee
export async function getLeaveBalances(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const employeeId = req.user?.id;

  if (!employeeId) {
    res.status(401).json({
      errors: [{ field: 'authorization', message: 'Authentication required' }],
    });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT type, total, used, remaining FROM ${TABLES.LEAVE_BALANCES}
       WHERE employee_id = $1
       ORDER BY type`,
      [employeeId]
    );

    const balances = result.rows.map(mapRowToLeaveBalance);

    res.status(200).json({ balances });
  } catch (error) {
    console.error('Get leave balances error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}

// GET /api/leave/requests - Get leave requests for the authenticated employee
export async function getLeaveRequests(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const employeeId = req.user?.id;

  if (!employeeId) {
    res.status(401).json({
      errors: [{ field: 'authorization', message: 'Authentication required' }],
    });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT id, employee_id, manager_id, type, start_date, end_date, reason, status, comment, created_at, updated_at
       FROM ${TABLES.LEAVE_REQUESTS}
       WHERE employee_id = $1
       ORDER BY created_at DESC`,
      [employeeId]
    );

    const leaveRequests = result.rows.map(mapRowToLeaveRequest);

    res.status(200).json({ leaveRequests });
  } catch (error) {
    console.error('Get leave requests error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}

// POST /api/leave/:id/approve - Approve a leave request (MANAGER or ADMIN)
export async function approveLeave(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const leaveId = parseInt(req.params.id, 10);
  const managerId = req.user?.id;
  const body = req.body as { comment?: string };

  if (!managerId) {
    res.status(401).json({
      errors: [{ field: 'authorization', message: 'Authentication required' }],
    });
    return;
  }

  if (isNaN(leaveId)) {
    res.status(400).json({
      errors: [{ field: 'id', message: 'Invalid leave request ID' }],
    });
    return;
  }

  try {
    // Check if leave request exists and is PENDING
    const leaveResult = await pool.query(
      `SELECT id, employee_id, manager_id, type, start_date, end_date, status FROM ${TABLES.LEAVE_REQUESTS}
       WHERE id = $1`,
      [leaveId]
    );

    if (leaveResult.rows.length === 0) {
      res.status(404).json({
        errors: [{ field: 'id', message: 'Leave request not found' }],
      });
      return;
    }

    const leave = leaveResult.rows[0];

    // Role-based access: manager must be the employee's manager, or ADMIN
    if (req.user?.role !== 'ADMIN' && leave.manager_id !== managerId) {
      res.status(403).json({
        errors: [{ field: 'role', message: 'Insufficient permissions to approve this leave request' }],
      });
      return;
    }

    if (leave.status !== 'PENDING') {
      res.status(400).json({
        errors: [{ field: 'status', message: 'Leave request is not in PENDING status' }],
      });
      return;
    }

    // Deduct balance on approval
    const daysApproved = calculateLeaveDays(leave.start_date, leave.end_date);

    // Verify leave balance exists
    const balanceResult = await pool.query(
      `SELECT id, total, used, remaining FROM ${TABLES.LEAVE_BALANCES}
       WHERE employee_id = $1 AND type = $2`,
      [leave.employee_id, leave.type]
    );

    if (balanceResult.rows.length === 0) {
      res.status(400).json({
        errors: [{ field: 'balance', message: 'No leave balance found for this leave type' }],
      });
      return;
    }

    // Update leave balance
    await pool.query(
      `UPDATE ${TABLES.LEAVE_BALANCES}
       SET used = used + $1, remaining = remaining - $1, updated_at = CURRENT_TIMESTAMP
       WHERE employee_id = $2 AND type = $3`,
      [daysApproved, leave.employee_id, leave.type]
    );

    // Approve the leave request
    const result = await pool.query(
      `UPDATE ${TABLES.LEAVE_REQUESTS}
       SET status = 'APPROVED', comment = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, employee_id, manager_id, type, start_date, end_date, reason, status, comment, created_at, updated_at`,
      [body.comment ?? null, leaveId]
    );

    const leaveRequest = mapRowToLeaveRequest(result.rows[0]);

    res.status(200).json({ leaveRequest });
  } catch (error) {
    console.error('Approve leave error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}

// POST /api/leave/:id/reject - Reject a leave request (MANAGER or ADMIN)
export async function rejectLeave(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const leaveId = parseInt(req.params.id, 10);
  const managerId = req.user?.id;
  const body = req.body as { comment?: string };

  if (!managerId) {
    res.status(401).json({
      errors: [{ field: 'authorization', message: 'Authentication required' }],
    });
    return;
  }

  if (isNaN(leaveId)) {
    res.status(400).json({
      errors: [{ field: 'id', message: 'Invalid leave request ID' }],
    });
    return;
  }

  try {
    // Check if leave request exists and is PENDING
    const leaveResult = await pool.query(
      `SELECT id, employee_id, manager_id, status FROM ${TABLES.LEAVE_REQUESTS}
       WHERE id = $1`,
      [leaveId]
    );

    if (leaveResult.rows.length === 0) {
      res.status(404).json({
        errors: [{ field: 'id', message: 'Leave request not found' }],
      });
      return;
    }

    const leave = leaveResult.rows[0];

    // Role-based access: manager must be the employee's manager, or ADMIN
    if (req.user?.role !== 'ADMIN' && leave.manager_id !== managerId) {
      res.status(403).json({
        errors: [{ field: 'role', message: 'Insufficient permissions to reject this leave request' }],
      });
      return;
    }

    if (leave.status !== 'PENDING') {
      res.status(400).json({
        errors: [{ field: 'status', message: 'Leave request is not in PENDING status' }],
      });
      return;
    }

    // Comment is required for rejection
    if (!body.comment || typeof body.comment !== 'string' || body.comment.trim() === '') {
      res.status(400).json({
        errors: [{ field: 'comment', message: 'Comment is required for rejection' }],
      });
      return;
    }

    // Reject the leave request (no balance deduction)
    const result = await pool.query(
      `UPDATE ${TABLES.LEAVE_REQUESTS}
       SET status = 'REJECTED', comment = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, employee_id, manager_id, type, start_date, end_date, reason, status, comment, created_at, updated_at`,
      [body.comment ?? null, leaveId]
    );

    const leaveRequest = mapRowToLeaveRequest(result.rows[0]);

    res.status(200).json({ leaveRequest });
  } catch (error) {
    console.error('Reject leave error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}

// POST /api/leave/:id/cancel - Cancel a leave request (EMPLOYEE, only while PENDING)
export async function cancelLeave(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const leaveId = parseInt(req.params.id, 10);
  const employeeId = req.user?.id;

  if (!employeeId) {
    res.status(401).json({
      errors: [{ field: 'authorization', message: 'Authentication required' }],
    });
    return;
  }

  if (isNaN(leaveId)) {
    res.status(400).json({
      errors: [{ field: 'id', message: 'Invalid leave request ID' }],
    });
    return;
  }

  try {
    // Check if leave request exists and belongs to this employee
    const leaveResult = await pool.query(
      `SELECT id, employee_id, status FROM ${TABLES.LEAVE_REQUESTS}
       WHERE id = $1`,
      [leaveId]
    );

    if (leaveResult.rows.length === 0) {
      res.status(404).json({
        errors: [{ field: 'id', message: 'Leave request not found' }],
      });
      return;
    }

    const leave = leaveResult.rows[0];

    // Employee can only cancel their own leave requests
    if (leave.employee_id !== employeeId) {
      res.status(403).json({
        errors: [{ field: 'role', message: 'Insufficient permissions to cancel this leave request' }],
      });
      return;
    }

    if (leave.status !== 'PENDING') {
      res.status(400).json({
        errors: [{ field: 'status', message: 'Only PENDING leave requests can be cancelled' }],
      });
      return;
    }

    // Cancel the leave request
    const result = await pool.query(
      `UPDATE ${TABLES.LEAVE_REQUESTS}
       SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, employee_id, manager_id, type, start_date, end_date, reason, status, comment, created_at, updated_at`,
      [leaveId]
    );

    const leaveRequest = mapRowToLeaveRequest(result.rows[0]);

    res.status(200).json({ leaveRequest });
  } catch (error) {
    console.error('Cancel leave error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}

// GET /api/leave/pending - Get pending leave requests for a manager's direct reports
export async function getPendingLeaveRequests(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const managerId = req.user?.id;

  if (!managerId) {
    res.status(401).json({
      errors: [{ field: 'authorization', message: 'Authentication required' }],
    });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT lr.id, lr.employee_id, lr.manager_id, lr.type, lr.start_date, lr.end_date,
              lr.reason, lr.status, lr.comment, lr.created_at, lr.updated_at
       FROM ${TABLES.LEAVE_REQUESTS} lr
       WHERE lr.manager_id = $1 AND lr.status = 'PENDING'
       ORDER BY lr.created_at ASC`,
      [managerId]
    );

    const leaveRequests = result.rows.map(mapRowToLeaveRequest);

    res.status(200).json({ leaveRequests });
  } catch (error) {
    console.error('Get pending leave requests error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}
