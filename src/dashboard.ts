import { Response } from 'express';
import { AuthRequest, getPool } from './auth';
import { TABLES } from './schema';
import { LeaveBalance, LeaveRequest, EmployeeDashboardData } from './types';

// Map a database row to a LeaveRequest object
function mapRowToLeaveRequest(row: any): LeaveRequest {
  return {
    id: row.id,
    employeeId: row.employee_id,
    managerId: row.manager_id,
    type: row.type as 'CASUAL' | 'SICK' | 'EARNED',
    startDate: row.start_date ? new Date(row.start_date).toISOString().split('T')[0] : '',
    endDate: row.end_date ? new Date(row.end_date).toISOString().split('T')[0] : '',
    reason: row.reason,
    status: row.status as 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED',
    comment: row.comment ?? undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : '',
  };
}

// Map a database row to a LeaveBalance object
function mapRowToLeaveBalance(row: any): LeaveBalance {
  return {
    type: row.type as 'CASUAL' | 'SICK' | 'EARNED',
    total: row.total,
    used: row.used,
    remaining: row.remaining,
  };
}

// GET /api/employee/dashboard - Employee dashboard: balances + recent leave history
export async function getEmployeeDashboard(req: AuthRequest, res: Response): Promise<void> {
  const pool = getPool();
  const employeeId = req.user?.id;

  if (!employeeId) {
    res.status(401).json({
      errors: [{ field: 'authorization', message: 'Authentication required' }],
    });
    return;
  }

  try {
    // Fetch leave balances for this employee
    const balanceResult = await pool.query(
      `SELECT type, total, used, remaining FROM ${TABLES.LEAVE_BALANCES}
       WHERE employee_id = $1
       ORDER BY type`,
      [employeeId]
    );

    const leaveBalances: LeaveBalance[] = balanceResult.rows.map(mapRowToLeaveBalance);

    // Fetch recent leave requests (last 10)
    const requestsResult = await pool.query(
      `SELECT id, employee_id, manager_id, type, start_date, end_date, reason, status, comment, created_at, updated_at
       FROM ${TABLES.LEAVE_REQUESTS}
       WHERE employee_id = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [employeeId]
    );

    const recentLeaveRequests: LeaveRequest[] = requestsResult.rows.map(mapRowToLeaveRequest);

    const dashboardData: EmployeeDashboardData = {
      leaveBalances,
      recentLeaveRequests,
    };

    res.status(200).json(dashboardData);
  } catch (error) {
    console.error('Get employee dashboard error:', error);
    res.status(500).json({
      errors: [{ field: 'server', message: 'Internal server error' }],
    });
  }
}
