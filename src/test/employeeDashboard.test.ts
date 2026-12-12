import request from 'supertest';
import { app } from '../server';
import { hashPassword, setPool } from '../auth';
import { Pool } from 'pg';

// Mock database pool for testing without a real PostgreSQL instance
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
  jest.resetAllMocks();
});

function mockQuery(rows: any, rowCount?: number) {
  return {
    rows,
    rowCount: rowCount ?? rows.length,
  };
}

describe('Employee Leave Cancellation and Dashboard', () => {
  let adminToken: string;
  let managerToken: string;
  let employeeToken: string;

  const mockLeaveRequests: Record<number, any> = {
    1: {
      id: 1,
      employee_id: 4,
      manager_id: 2,
      type: 'CASUAL',
      start_date: '2025-02-10',
      end_date: '2025-02-12',
      reason: 'Personal work',
      status: 'PENDING',
      comment: null,
      created_at: '2025-02-01T00:00:00Z',
      updated_at: '2025-02-01T00:00:00Z',
    },
    2: {
      id: 2,
      employee_id: 4,
      manager_id: 2,
      type: 'SICK',
      start_date: '2025-03-01',
      end_date: '2025-03-03',
      reason: 'Fever',
      status: 'APPROVED',
      comment: 'Approved',
      created_at: '2025-02-15T00:00:00Z',
      updated_at: '2025-02-15T00:00:00Z',
    },
    3: {
      id: 3,
      employee_id: 4,
      manager_id: 2,
      type: 'EARNED',
      start_date: '2025-04-01',
      end_date: '2025-04-05',
      reason: 'Vacation',
      status: 'CANCELLED',
      comment: null,
      created_at: '2025-02-20T00:00:00Z',
      updated_at: '2025-02-20T00:00:00Z',
    },
  };

  const mockBalances: Record<string, any> = {
    '4-CASUAL': { id: 1, employee_id: 4, type: 'CASUAL', total: 12, used: 0, remaining: 12 },
    '4-SICK': { id: 2, employee_id: 4, type: 'SICK', total: 10, used: 0, remaining: 10 },
    '4-EARNED': { id: 3, employee_id: 4, type: 'EARNED', total: 15, used: 0, remaining: 15 },
  };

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
      id: 4,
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

  describe('POST /api/leave/:id/cancel - Cancel leave request', () => {
    it('should cancel a PENDING leave request owned by the employee', async () => {
      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([mockLeaveRequests[1]]))
        .mockResolvedValueOnce(mockQuery([{
          ...mockLeaveRequests[1],
          status: 'CANCELLED',
          updated_at: '2025-02-05T00:00:00Z',
        }]));

      const response = await request(app)
        .post('/api/leave/1/cancel')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(200);
      expect(response.body.leaveRequest).toBeDefined();
      expect(response.body.leaveRequest.id).toBe(1);
      expect(response.body.leaveRequest.status).toBe('CANCELLED');
    });

    it('should return 404 if leave request not found', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([]));

      const response = await request(app)
        .post('/api/leave/999/cancel')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(404);
      expect(response.body.errors).toBeDefined();
    });

    it('should return 403 if employee tries to cancel another employee\'s leave', async () => {
      const otherEmployeesLeave = {
        ...mockLeaveRequests[1],
        id: 50,
        employee_id: 99,
      };

      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([otherEmployeesLeave]));

      const response = await request(app)
        .post('/api/leave/50/cancel')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(403);
      expect(response.body.errors).toBeDefined();
    });

    it('should return 400 if leave request is not PENDING', async () => {
      const approvedLeave = {
        ...mockLeaveRequests[2],
        id: 2,
        status: 'APPROVED',
      };

      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([approvedLeave]));

      const response = await request(app)
        .post('/api/leave/2/cancel')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(400);
      expect(response.body.errors).toBeDefined();
      expect(response.body.errors[0].field).toBe('status');
    });

    it('should return 401 for unauthenticated cancel request', async () => {
      const response = await request(app)
        .post('/api/leave/1/cancel');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/employee/dashboard - Employee dashboard', () => {
    it('should return leave balances and recent leave requests for employee', async () => {
      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([
          mockBalances['4-CASUAL'],
          mockBalances['4-SICK'],
          mockBalances['4-EARNED'],
        ]))
        .mockResolvedValueOnce(mockQuery([
          mockLeaveRequests[1],
          mockLeaveRequests[2],
          mockLeaveRequests[3],
        ]));

      const response = await request(app)
        .get('/api/employee/dashboard')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(200);
      expect(response.body.leaveBalances).toBeDefined();
      expect(response.body.leaveBalances).toHaveLength(3);
      expect(response.body.recentLeaveRequests).toBeDefined();
      expect(response.body.recentLeaveRequests).toHaveLength(3);
    });

    it('should return 401 for unauthenticated dashboard request', async () => {
      const response = await request(app)
        .get('/api/employee/dashboard');

      expect(response.status).toBe(401);
    });

    it('should allow manager to access their own dashboard', async () => {
      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([
          { id: 1, employee_id: 2, type: 'CASUAL', total: 12, used: 0, remaining: 12 },
          { id: 2, employee_id: 2, type: 'SICK', total: 10, used: 0, remaining: 10 },
          { id: 3, employee_id: 2, type: 'EARNED', total: 15, used: 0, remaining: 15 },
        ]))
        .mockResolvedValueOnce(mockQuery([]));

      const response = await request(app)
        .get('/api/employee/dashboard')
        .set('Authorization', `Bearer ${managerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.leaveBalances).toBeDefined();
    });
  });
});
