import { Response } from 'express';
import { AuthRequest, getPool } from './auth';
import { TABLES } from './schema';
import { LeaveBalance, LeaveRequest, EmployeeDashboardData } from './types';
import { mapRowToLeaveBalance, mapRowToLeaveRequest } from './leave';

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
