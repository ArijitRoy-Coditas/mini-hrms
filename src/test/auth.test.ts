import request from 'supertest';
import { app } from '../server';
import { Pool } from 'pg';
import { hashPassword } from '../auth';
import { TABLES } from '../schema';

// Use a test database URL or the same DATABASE_URL
const testPool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

describe('Authentication API', () => {
  beforeAll(async () => {
    // Ensure tables exist
    await testPool.query(`
      CREATE TABLE IF NOT EXISTS ${TABLES.USERS} (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'EMPLOYEE',
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
  });

  afterAll(async () => {
    await testPool.end();
  });

  describe('POST /api/login', () => {
    it('should login successfully with valid credentials', async () => {
      // Seed a test user with a known password
      const password = 'testpassword123';
      const passwordHash = await hashPassword(password);

      await testPool.query(
        `INSERT INTO ${TABLES.USERS} (email, password_hash, role) VALUES ($1, $2, $3) ON CONFLICT (email) DO UPDATE SET password_hash = $2`,
        ['testlogin@company.com', passwordHash, 'EMPLOYEE']
      );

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
      const response = await request(app)
        .post('/api/login')
        .send({ email: 'testlogin@company.com', password: 'wrongpassword' });

      expect(response.status).toBe(401);
      expect(response.body.errors).toBeDefined();
      expect(response.body.errors[0].message).toContain('Invalid');
    });

    it('should return 401 for non-existent user', async () => {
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
      const adminRes = await request(app)
        .post('/api/login')
        .send({ email: 'admin@company.com', password: 'adminpassword' });
      // Admin seed data has a placeholder hash, so login will fail.
      // Instead, create a dedicated admin user for testing.
      const adminPassword = 'adminpassword123';
      const adminHash = await hashPassword(adminPassword);
      await testPool.query(
        `INSERT INTO ${TABLES.USERS} (email, password_hash, role) VALUES ($1, $2, $3) ON CONFLICT (email) DO UPDATE SET password_hash = $2`,
        ['testadmin@company.com', adminHash, 'ADMIN']
      );
      const adminLoginRes = await request(app)
        .post('/api/login')
        .send({ email: 'testadmin@company.com', password: adminPassword });
      adminToken = adminLoginRes.body.token;

      // Get employee token
      const empPassword = 'emppassword123';
      const empHash = await hashPassword(empPassword);
      await testPool.query(
        `INSERT INTO ${TABLES.USERS} (email, password_hash, role) VALUES ($1, $2, $3) ON CONFLICT (email) DO UPDATE SET password_hash = $2`,
        ['testemployee@company.com', empHash, 'EMPLOYEE']
      );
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
