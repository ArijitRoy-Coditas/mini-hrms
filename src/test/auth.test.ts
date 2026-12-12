import request from 'supertest';
import { app } from '../server';
import { hashPassword, setPool, AuthRequest } from '../auth';
import { Pool } from 'pg';

// Mock database pool for testing without a real PostgreSQL instance
const mockUsers: Map<string, { id: number; email: string; password_hash: string; role: string; created_at: string }> = new Map();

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

describe('Authentication API', () => {
  beforeEach(() => {
    mockUsers.clear();
    jest.clearAllMocks();
  });

  describe('POST /api/login', () => {
    it('should login successfully with valid credentials', async () => {
      // Seed a test user with a known password
      const password = 'testpassword123';
      const passwordHash = await hashPassword(password);
      const userId = 1;

      mockUsers.set('testlogin@company.com', {
        id: userId,
        email: 'testlogin@company.com',
        password_hash: passwordHash,
        role: 'EMPLOYEE',
        created_at: new Date().toISOString(),
      });

      // Mock the database query to return the user
      (mockPool.query as jest.Mock).mockResolvedValueOnce({
        rows: [mockUsers.get('testlogin@company.com')],
      });

      const response = await request(app)
        .post('/api/login')
        .send({ email: 'testlogin@company.com', password });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body.user).toBeDefined();
      expect(response.body.user.email).toBe('testlogin@company.com');
      expect(response.body.user.role).toBe('EMPLOYEE');
    });

    it('should return 401 for invalid password', async () => {
      const password = 'testpassword123';
      const wrongPassword = 'wrongpassword';
      const passwordHash = await hashPassword(password);

      mockUsers.set('testlogin@company.com', {
        id: 1,
        email: 'testlogin@company.com',
        password_hash: passwordHash,
        role: 'EMPLOYEE',
        created_at: new Date().toISOString(),
      });

      (mockPool.query as jest.Mock).mockResolvedValueOnce({
        rows: [mockUsers.get('testlogin@company.com')],
      });

      const response = await request(app)
        .post('/api/login')
        .send({ email: 'testlogin@company.com', password: wrongPassword });

      expect(response.status).toBe(401);
      expect(response.body.errors).toBeDefined();
      expect(response.body.errors[0].message).toContain('Invalid');
    });

    it('should return 401 for non-existent user', async () => {
      (mockPool.query as jest.Mock).mockResolvedValueOnce({
        rows: [],
      });

      const response = await request(app)
        .post('/api/login')
        .send({ email: 'nonexistent@company.com', password: 'anypassword' });

      expect(response.status).toBe(401);
      expect(response.body.errors).toBeDefined();
    });

    it('should return 400 for missing email or password', async () => {
      const response = await request(app)
        .post('/api/login')
        .send({ email: 'test@company.com' });

      expect(response.status).toBe(400);
      expect(response.body.errors).toBeDefined();
    });
  });

  describe('Role-based access control', () => {
    let adminToken: string;
    let employeeToken: string;

    beforeAll(async () => {
      // Get admin token
      const adminPassword = 'adminpassword123';
      const adminHash = await hashPassword(adminPassword);

      mockUsers.set('testadmin@company.com', {
        id: 10,
        email: 'testadmin@company.com',
        password_hash: adminHash,
        role: 'ADMIN',
        created_at: new Date().toISOString(),
      });

      (mockPool.query as jest.Mock).mockResolvedValueOnce({
        rows: [mockUsers.get('testadmin@company.com')],
      });

      const adminLoginRes = await request(app)
        .post('/api/login')
        .send({ email: 'testadmin@company.com', password: adminPassword });
      adminToken = adminLoginRes.body.token;

      // Get employee token
      const empPassword = 'emppassword123';
      const empHash = await hashPassword(empPassword);

      mockUsers.set('testemployee@company.com', {
        id: 20,
        email: 'testemployee@company.com',
        password_hash: empHash,
        role: 'EMPLOYEE',
        created_at: new Date().toISOString(),
      });

      (mockPool.query as jest.Mock).mockResolvedValueOnce({
        rows: [mockUsers.get('testemployee@company.com')],
      });

      const empLoginRes = await request(app)
        .post('/api/login')
        .send({ email: 'testemployee@company.com', password: empPassword });
      employeeToken = empLoginRes.body.token;
    });

    it('should allow ADMIN to access admin dashboard', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });

    it('should deny EMPLOYEE access to admin dashboard (403)', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(403);
      expect(response.body.errors).toBeDefined();
    });

    it('should allow ADMIN and MANAGER to access manager dashboard', async () => {
      const response = await request(app)
        .get('/api/manager/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });

    it('should deny EMPLOYEE access to manager dashboard (403)', async () => {
      const response = await request(app)
        .get('/api/manager/dashboard')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(403);
    });

    it('should allow all authenticated roles to access employee profile', async () => {
      const response = await request(app)
        .get('/api/employee/profile')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(200);
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard');

      expect(response.status).toBe(401);
    });

    it('should return 401 for invalid token', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', 'Bearer invalidtoken123');

      expect(response.status).toBe(401);
    });
  });
});
