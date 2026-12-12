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
    employee_id: 5,
    manager_id: 2,
    type: 'SICK',
    start_date: '2025-03-01',
    end_date: '2025-03-03',
    reason: 'Fever',
    status: 'PENDING',
    comment: null,
    created_at: '2025-02-15T00:00:00Z',
    updated_at: '2025-02-15T00:00:00Z',
  },
};

const mockBalances: Record<string, any> = {
  '4-CASUAL': { id: 1, employee_id: 4, type: 'CASUAL', total: 12, used: 0, remaining: 12 },
  '4-SICK': { id: 2, employee_id: 4, type: 'SICK', total: 10, used: 0, remaining: 10 },
  '4-EARNED': { id: 3, employee_id: 4, type: 'EARNED', total: 15, used: 0, remaining: 15 },
  '5-CASUAL': { id: 4, employee_id: 5, type: 'CASUAL', total: 12, used: 0, remaining: 12 },
  '5-SICK': { id: 5, employee_id: 5, type: 'SICK', total: 10, used: 0, remaining: 10 },
  '5-EARNED': { id: 6, employee_id: 5, type: 'EARNED', total: 15, used: 0, remaining: 15 },
};

describe('Leave Approval/Rejection Workflow', () => {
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

  describe('POST /api/leave/:id/approve - Approve leave request', () => {
    it('should approve a PENDING leave request and deduct balance', async () => {
      // Query 1: Get leave request
      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([mockLeaveRequests[1]]))
        // Query 2: Get employee (for manager check in apply flow - not needed here)
        // Query 3: Get balance
        .mockResolvedValueOnce(mockQuery([mockBalances['4-CASUAL']]))
        // Query 4: Update balance
        .mockResolvedValueOnce(mockQuery([]))
        // Query 5: Update leave request to APPROVED
        .mockResolvedValueOnce(mockQuery([{
          ...mockLeaveRequests[1],
          status: 'APPROVED',
          comment: null,
          updated_at: '2025-02-05T00:00:00Z',
        }]));

      const response = await request(app)
        .post('/api/leave/1/approve')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({});

      expect(response.status).toBe(200);
      expect(response.body.leaveRequest).toBeDefined();
      expect(response.body.leaveRequest.id).toBe(1);
      expect(response.body.leaveRequest.status).toBe('APPROVED');
    });

    it('should return 403 if manager is not the employee\'s manager', async () => {
      // Leave request 1 has manager_id=2, but we'll use a different manager (id=3)
      // First, get a token for manager 2 (manager1) - already have it
      // The leave request 1 has manager_id=2, so manager 2 should be able to approve
      // To test 403, we need a leave request where manager_id != current user id
      // Let's use leave request 2 which also has manager_id=2
      // We need to mock a scenario where the manager is not the leave's manager
      // Since we only have manager token for id=2, and both leave requests have manager_id=2,
      // we'll mock the DB to return a leave request with manager_id=3 (different manager)
      const leaveWithDifferentManager = {
        ...mockLeaveRequests[1],
        id: 99,
        manager_id: 3,
      };

      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([leaveWithDifferentManager]));

      const response = await request(app)
        .post('/api/leave/99/approve')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({});

      expect(response.status).toBe(403);
      expect(response.body.errors).toBeDefined();
    });

    it('should return 404 if leave request not found', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([]));

      const response = await request(app)
        .post('/api/leave/999/approve')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({});

      expect(response.status).toBe(404);
    });

    it('should return 400 if leave request is not PENDING', async () => {
      const approvedLeave = {
        ...mockLeaveRequests[1],
        status: 'APPROVED',
      };

      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([approvedLeave]));

      const response = await request(app)
        .post('/api/leave/1/approve')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({});

      expect(response.status).toBe(400);
    });

    it('should allow ADMIN to approve any leave request', async () => {
      const leaveWithDifferentManager = {
        ...mockLeaveRequests[1],
        id: 88,
        manager_id: 3, // Different manager, but ADMIN should still be able to approve
      };

      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([leaveWithDifferentManager]))
        .mockResolvedValueOnce(mockQuery([mockBalances['4-CASUAL']]))
        .mockResolvedValueOnce(mockQuery([]))
        .mockResolvedValueOnce(mockQuery([{
          ...leaveWithDifferentManager,
          status: 'APPROVED',
          updated_at: '2025-02-05T00:00:00Z',
        }]));

      const response = await request(app)
        .post('/api/leave/88/approve')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});

      expect(response.status).toBe(200);
      expect(response.body.leaveRequest.status).toBe('APPROVED');
    });
  });

  describe('POST /api/leave/:id/reject - Reject leave request', () => {
    it('should reject a PENDING leave request with a comment', async () => {
      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([mockLeaveRequests[2]]))
        // Query 5: Update leave request to REJECTED
        .mockResolvedValueOnce(mockQuery([{
          ...mockLeaveRequests[2],
          status: 'REJECTED',
          comment: 'Insufficient justification',
          updated_at: '2025-02-20T00:00:00Z',
        }]));

      const response = await request(app)
        .post('/api/leave/2/reject')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ comment: 'Insufficient justification' });

      expect(response.status).toBe(200);
      expect(response.body.leaveRequest).toBeDefined();
      expect(response.body.leaveRequest.id).toBe(2);
      expect(response.body.leaveRequest.status).toBe('REJECTED');
      expect(response.body.leaveRequest.comment).toBe('Insufficient justification');
    });

    it('should return 400 if comment is missing for rejection', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([mockLeaveRequests[2]]));

      const response = await request(app)
        .post('/api/leave/2/reject')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.errors).toBeDefined();
      expect(response.body.errors[0].field).toBe('comment');
    });

    it('should return 400 if comment is empty string for rejection', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([mockLeaveRequests[2]]));

      const response = await request(app)
        .post('/api/leave/2/reject')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ comment: '' });

      expect(response.status).toBe(400);
      expect(response.body.errors[0].field).toBe('comment');
    });

    it('should return 404 if leave request not found for rejection', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([]));

      const response = await request(app)
        .post('/api/leave/999/reject')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ comment: 'Not found' });

      expect(response.status).toBe(404);
    });

    it('should not deduct balance on rejection', async () => {
      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([mockLeaveRequests[2]]))
        .mockResolvedValueOnce(mockQuery([{
          ...mockLeaveRequests[2],
          status: 'REJECTED',
          comment: 'Not enough balance context',
          updated_at: '2025-02-20T00:00:00Z',
        }]));

      const response = await request(app)
        .post('/api/leave/2/reject')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ comment: 'Not enough balance context' });

      expect(response.status).toBe(200);
      expect(response.body.leaveRequest.status).toBe('REJECTED');
      // Balance should not be touched - no UPDATE to leave_balances should be called
      // The mock only has 2 queries: SELECT leave request, UPDATE leave request
      // If balance was deducted, there would be a 3rd query
    });
  });

  describe('Comment visibility', () => {
    it('should include comment in approved leave request response', async () => {
      const approvedLeaveWithComment = {
        ...mockLeaveRequests[1],
        status: 'APPROVED',
        comment: 'Looks good, approved',
        updated_at: '2025-02-05T00:00:00Z',
      };

      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([mockLeaveRequests[1]]))
        .mockResolvedValueOnce(mockQuery([mockBalances['4-CASUAL']]))
        .mockResolvedValueOnce(mockQuery([]))
        .mockResolvedValueOnce(mockQuery([approvedLeaveWithComment]));

      const response = await request(app)
        .post('/api/leave/1/approve')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ comment: 'Looks good, approved' });

      expect(response.status).toBe(200);
      expect(response.body.leaveRequest.comment).toBe('Looks good, approved');
    });

    it('should include comment in rejected leave request response', async () => {
      const rejectedLeaveWithComment = {
        ...mockLeaveRequests[2],
        status: 'REJECTED',
        comment: 'Reason not acceptable',
        updated_at: '2025-02-20T00:00:00Z',
      };

      (mockPool.query as jest.Mock)
        .mockResolvedValueOnce(mockQuery([mockLeaveRequests[2]]))
        .mockResolvedValueOnce(mockQuery([rejectedLeaveWithComment]));

      const response = await request(app)
        .post('/api/leave/2/reject')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ comment: 'Reason not acceptable' });

      expect(response.status).toBe(200);
      expect(response.body.leaveRequest.comment).toBe('Reason not acceptable');
    });

    it('should return comment when fetching leave requests', async () => {
      const leaveWithComment = {
        ...mockLeaveRequests[1],
        status: 'APPROVED',
        comment: 'Approved by manager',
      };

      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([leaveWithComment]));

      const response = await request(app)
        .get('/api/leave/requests')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(200);
      expect(response.body.leaveRequests).toBeDefined();
      expect(response.body.leaveRequests[0].comment).toBe('Approved by manager');
    });
  });

  describe('Access control', () => {
    it('should return 401 for unauthenticated approval request', async () => {
      const response = await request(app)
        .post('/api/leave/1/approve')
        .send({});

      expect(response.status).toBe(401);
    });

    it('should return 401 for unauthenticated rejection request', async () => {
      const response = await request(app)
        .post('/api/leave/1/reject')
        .send({ comment: 'test' });

      expect(response.status).toBe(401);
    });

    it('should return 403 for EMPLOYEE trying to approve leave', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([mockLeaveRequests[1]]));

      const response = await request(app)
        .post('/api/leave/1/approve')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({});

      expect(response.status).toBe(403);
    });

    it('should return 403 for EMPLOYEE trying to reject leave', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce(mockQuery([mockLeaveRequests[1]]));

      const response = await request(app)
        .post('/api/leave/1/reject')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ comment: 'test' });

      expect(response.status).toBe(403);
    });
  });
});
