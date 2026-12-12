import express, { Response } from 'express';
import { Pool } from 'pg';
import { MIGRATIONS, SEED_DATA, TABLES } from './schema';
import { login, authenticate, authorize, AuthRequest, getPool } from './auth';
import {
  listEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
  requireAdmin,
} from './employees';
import {
  applyForLeave,
  getLeaveBalances,
  getLeaveRequests,
  approveLeave,
  rejectLeave,
  cancelLeave,
  getPendingLeaveRequests,
} from './leave';
import { getEmployeeDashboard } from './dashboard';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Use the same pool from auth module
const pool: Pool = getPool();

// Initialize database: create tables and seed data
async function initializeDatabase(): Promise<void> {
  try {
    // Run migrations
    await pool.query(MIGRATIONS.up);

    // Seed users (only if empty)
    const userCount = await pool.query(`SELECT COUNT(*) FROM ${TABLES.USERS}`);
    if (parseInt(userCount.rows[0].count, 10) === 0) {
      for (const user of SEED_DATA.users) {
        await pool.query(
          `INSERT INTO ${TABLES.USERS} (id, email, password_hash, role) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING`,
          [user.id, user.email, user.passwordHash, user.role]
        );
      }
    }

    // Seed employees (only if empty)
    const employeeCount = await pool.query(`SELECT COUNT(*) FROM ${TABLES.EMPLOYEES}`);
    if (parseInt(employeeCount.rows[0].count, 10) === 0) {
      for (const emp of SEED_DATA.employees) {
        await pool.query(
          `INSERT INTO ${TABLES.EMPLOYEES} (id, full_name, email, phone, department, designation, date_of_joining, manager_id, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (id) DO NOTHING`,
          [emp.id, emp.fullName, emp.email, emp.phone, emp.department, emp.designation, emp.dateOfJoining, emp.managerId, emp.status]
        );
      }
    }

    // Seed leave balances (only if empty)
    const balanceCount = await pool.query(`SELECT COUNT(*) FROM ${TABLES.LEAVE_BALANCES}`);
    if (parseInt(balanceCount.rows[0].count, 10) === 0) {
      for (const bal of SEED_DATA.leaveBalances) {
        await pool.query(
          `INSERT INTO ${TABLES.LEAVE_BALANCES} (employee_id, type, total, used, remaining) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
          [bal.employeeId, bal.type, bal.total, bal.used, bal.remaining]
        );
      }
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
  }
}

// Public login route
app.post('/api/login', login);

// Employee management routes (ADMIN only)
app.get('/api/employees', authenticate, authorize('ADMIN', 'MANAGER', 'EMPLOYEE'), listEmployees);
app.get('/api/employees/:id', authenticate, authorize('ADMIN', 'MANAGER', 'EMPLOYEE'), getEmployee);
app.post('/api/employees', authenticate, requireAdmin, createEmployee);
app.put('/api/employees/:id', authenticate, requireAdmin, updateEmployee);
app.delete('/api/employees/:id', authenticate, requireAdmin, deactivateEmployee);

// Leave management routes
app.post('/api/leave/apply', authenticate, authorize('ADMIN', 'MANAGER', 'EMPLOYEE'), applyForLeave);
app.get('/api/leave/balances', authenticate, authorize('ADMIN', 'MANAGER', 'EMPLOYEE'), getLeaveBalances);
app.get('/api/leave/requests', authenticate, authorize('ADMIN', 'MANAGER', 'EMPLOYEE'), getLeaveRequests);
app.post('/api/leave/:id/approve', authenticate, authorize('ADMIN', 'MANAGER'), approveLeave);
app.post('/api/leave/:id/reject', authenticate, authorize('ADMIN', 'MANAGER'), rejectLeave);
app.post('/api/leave/:id/cancel', authenticate, authorize('ADMIN', 'MANAGER', 'EMPLOYEE'), cancelLeave);
app.get('/api/leave/pending', authenticate, authorize('ADMIN', 'MANAGER'), getPendingLeaveRequests);

// Employee dashboard
app.get('/api/employee/dashboard', authenticate, authorize('ADMIN', 'MANAGER', 'EMPLOYEE'), getEmployeeDashboard);

// Protected routes - example: admin-only route
app.get('/api/admin/dashboard', authenticate, authorize('ADMIN'), (req: AuthRequest, res: Response) => {
  res.json({ message: 'Admin dashboard data', user: req.user });
});

// Protected routes - manager and admin
app.get('/api/manager/dashboard', authenticate, authorize('ADMIN', 'MANAGER'), (req: AuthRequest, res: Response) => {
  res.json({ message: 'Manager dashboard data', user: req.user });
});

// Protected routes - all authenticated users
app.get('/api/employee/profile', authenticate, authorize('ADMIN', 'MANAGER', 'EMPLOYEE'), (req: AuthRequest, res: Response) => {
  res.json({ message: 'Employee profile data', user: req.user });
});

// Start server only when run directly (not when imported for testing)
async function start(): Promise<void> {
  await initializeDatabase();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

if (require.main === module) {
  start();
}

export { app };