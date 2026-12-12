import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Pool } from 'pg';
import { UserRole, LoginResponse, User } from './types';
import { TABLES } from './schema';

// JWT secret - in production this should be an environment variable
const JWT_SECRET = process.env.JWT_SECRET || 'mini-hrms-secret-key-change-in-production';
const JWT_EXPIRES_IN = '24h';

// Database pool - reads DATABASE_URL from environment
// Can be overridden for testing via setPool()
let dbPool: Pool | null = null;

export function getPool(): Pool {
  if (!dbPool) {
    dbPool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }
  return dbPool;
}

export function setPool(pool: Pool): void {
  dbPool = pool;
}

// Authenticated request with user attached
export interface AuthRequest extends Request {
  user?: User;
}

// Hash a password
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

// Compare a plain password with a hash
export async function comparePassword(plainPassword: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainPassword, hash);
}

// Generate a JWT token
export function generateToken(user: User): string {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// Verify a JWT token
export function verifyToken(token: string): { id: number; email: string; role: UserRole } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      id: number;
      email: string;
      role: UserRole;
    };
    return decoded;
  } catch {
    return null;
  }
}

// Login handler: authenticate user with email and password
export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as { email: string; password: string };

  if (!email || !password) {
    res.status(400).json({
      errors: [
        { field: 'email', message: 'Email and password are required' },
      ],
    });
    return;
  }

  try {
    const result = await getPool().query(
      `SELECT id, email, password_hash, role, created_at FROM ${TABLES.USERS} WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      res.status(401).json({
        errors: [
          { field: 'email', message: 'Invalid email or password' },
        ],
      });
      return;
    }

    const user = result.rows[0];
    const isValid = await comparePassword(password, user.password_hash);

    if (!isValid) {
      res.status(401).json({
        errors: [
          { field: 'password', message: 'Invalid email or password' },
        ],
      });
      return;
    }

    const userObj: User = {
      id: user.id,
      email: user.email,
      passwordHash: user.password_hash,
      role: user.role as UserRole,
      createdAt: user.created_at,
    };

    const token = generateToken(userObj);

    const response: LoginResponse = {
      user: userObj,
      token,
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      errors: [
        { field: 'server', message: 'Internal server error' },
      ],
    });
  }
}

// Auth middleware: verify JWT token and attach user to request
export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      errors: [
        { field: 'authorization', message: 'Missing or invalid authorization header' },
      ],
    });
    return;
  }

  const token = authHeader.substring(7);
  const decoded = verifyToken(token);

  if (!decoded) {
    res.status(401).json({
      errors: [
        { field: 'authorization', message: 'Invalid or expired token' },
      ],
    });
    return;
  }

  req.user = {
    id: decoded.id,
    email: decoded.email,
    passwordHash: '',
    role: decoded.role,
    createdAt: '',
  };

  next();
}

// Role-based access control middleware
export function authorize(...allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        errors: [
          { field: 'authorization', message: 'Authentication required' },
        ],
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        errors: [
          { field: 'role', message: 'Insufficient permissions' },
        ],
      });
      return;
    }

    next();
  };
}

export { getPool, setPool };