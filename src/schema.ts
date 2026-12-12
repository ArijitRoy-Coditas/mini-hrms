// Database schema for Mini HRMS

export const SCHEMA_VERSION = '1.0.0';

export const TABLES = {
  USERS: 'users',
  EMPLOYEES: 'employees',
  LEAVE_REQUESTS: 'leave_requests',
  LEAVE_BALANCES: 'leave_balances',
};

// Users table: stores authentication credentials and roles
export const USERS_TABLE = {
  name: TABLES.USERS,
  columns: [
    {
      name: 'id',
      type: 'SERIAL',
      constraints: { primaryKey: true, notNull: true },
    },
    {
      name: 'email',
      type: 'VARCHAR(255)',
      constraints: { unique: true, notNull: true },
    },
    {
      name: 'password_hash',
      type: 'VARCHAR(255)',
      constraints: { notNull: true },
    },
    {
      name: 'role',
      type: 'VARCHAR(50)',
      constraints: { notNull: true, defaultValue: "'EMPLOYEE'" },
    },
    {
      name: 'created_at',
      type: 'TIMESTAMP WITH TIME ZONE',
      constraints: { notNull: true, defaultValue: 'CURRENT_TIMESTAMP' },
    },
  ],
};

// Employees table: stores employee profile information
export const EMPLOYEES_TABLE = {
  name: TABLES.EMPLOYEES,
  columns: [
    {
      name: 'id',
      type: 'INTEGER',
      constraints: { primaryKey: true, notNull: true, references: { table: TABLES.USERS, column: 'id' } },
    },
    {
      name: 'full_name',
      type: 'VARCHAR(255)',
      constraints: { notNull: true },
    },
    {
      name: 'email',
      type: 'VARCHAR(255)',
      constraints: { unique: true, notNull: true },
    },
    {
      name: 'phone',
      type: 'VARCHAR(50)',
      constraints: { notNull: true },
    },
    {
      name: 'department',
      type: 'VARCHAR(255)',
      constraints: { notNull: true },
    },
    {
      name: 'designation',
      type: 'VARCHAR(255)',
      constraints: { notNull: true },
    },
    {
      name: 'date_of_joining',
      type: 'DATE',
      constraints: { notNull: true },
    },
    {
      name: 'manager_id',
      type: 'INTEGER',
      constraints: { references: { table: TABLES.EMPLOYEES, column: 'id' } },
    },
    {
      name: 'status',
      type: 'VARCHAR(50)',
      constraints: { notNull: true, defaultValue: "'ACTIVE'" },
    },
    {
      name: 'created_at',
      type: 'TIMESTAMP WITH TIME ZONE',
      constraints: { notNull: true, defaultValue: 'CURRENT_TIMESTAMP' },
    },
    {
      name: 'updated_at',
      type: 'TIMESTAMP WITH TIME ZONE',
      constraints: { notNull: true, defaultValue: 'CURRENT_TIMESTAMP' },
    },
  ],
};

// Leave requests table: stores leave applications and approvals
export const LEAVE_REQUESTS_TABLE = {
  name: TABLES.LEAVE_REQUESTS,
  columns: [
    {
      name: 'id',
      type: 'SERIAL',
      constraints: { primaryKey: true, notNull: true },
    },
    {
      name: 'employee_id',
      type: 'INTEGER',
      constraints: { notNull: true, references: { table: TABLES.EMPLOYEES, column: 'id' } },
    },
    {
      name: 'manager_id',
      type: 'INTEGER',
      constraints: { notNull: true, references: { table: TABLES.EMPLOYEES, column: 'id' } },
    },
    {
      name: 'type',
      type: 'VARCHAR(50)',
      constraints: { notNull: true },
    },
    {
      name: 'start_date',
      type: 'DATE',
      constraints: { notNull: true },
    },
    {
      name: 'end_date',
      type: 'DATE',
      constraints: { notNull: true },
    },
    {
      name: 'reason',
      type: 'TEXT',
      constraints: { notNull: true },
    },
    {
      name: 'status',
      type: 'VARCHAR(50)',
      constraints: { notNull: true, defaultValue: "'PENDING'" },
    },
    {
      name: 'comment',
      type: 'TEXT',
      constraints: { notNull: false },
    },
    {
      name: 'created_at',
      type: 'TIMESTAMP WITH TIME ZONE',
      constraints: { notNull: true, defaultValue: 'CURRENT_TIMESTAMP' },
    },
    {
      name: 'updated_at',
      type: 'TIMESTAMP WITH TIME ZONE',
      constraints: { notNull: true, defaultValue: 'CURRENT_TIMESTAMP' },
    },
  ],
};

// Leave balances table: tracks leave balances per employee per leave type
export const LEAVE_BALANCES_TABLE = {
  name: TABLES.LEAVE_BALANCES,
  columns: [
    {
      name: 'id',
      type: 'SERIAL',
      constraints: { primaryKey: true, notNull: true },
    },
    {
      name: 'employee_id',
      type: 'INTEGER',
      constraints: { notNull: true, references: { table: TABLES.EMPLOYEES, column: 'id' } },
    },
    {
      name: 'type',
      type: 'VARCHAR(50)',
      constraints: { notNull: true },
    },
    {
      name: 'total',
      type: 'INTEGER',
      constraints: { notNull: true },
    },
    {
      name: 'used',
      type: 'INTEGER',
      constraints: { notNull: true, defaultValue: '0' },
    },
    {
      name: 'remaining',
      type: 'INTEGER',
      constraints: { notNull: true, defaultValue: '0' },
    },
    {
      name: 'created_at',
      type: 'TIMESTAMP WITH TIME ZONE',
      constraints: { notNull: true, defaultValue: 'CURRENT_TIMESTAMP' },
    },
    {
      name: 'updated_at',
      type: 'TIMESTAMP WITH TIME ZONE',
      constraints: { notNull: true, defaultValue: 'CURRENT_TIMESTAMP' },
    },
  ],
};

// Initial seed data
export const SEED_DATA = {
  users: [
    {
      id: 1,
      email: 'admin@company.com',
      passwordHash: '$2b$10$exampleHashForAdmin', // In production, generate real hash
      role: 'ADMIN',
    },
    {
      id: 2,
      email: 'manager1@company.com',
      passwordHash: '$2b$10$exampleHashForManager1',
      role: 'MANAGER',
    },
    {
      id: 3,
      email: 'manager2@company.com',
      passwordHash: '$2b$10$exampleHashForManager2',
      role: 'MANAGER',
    },
    {
      id: 4,
      email: 'employee1@company.com',
      passwordHash: '$2b$10$exampleHashForEmployee1',
      role: 'EMPLOYEE',
    },
    {
      id: 5,
      email: 'employee2@company.com',
      passwordHash: '$2b$10$exampleHashForEmployee2',
      role: 'EMPLOYEE',
    },
    {
      id: 6,
      email: 'employee3@company.com',
      passwordHash: '$2b$10$exampleHashForEmployee3',
      role: 'EMPLOYEE',
    },
    {
      id: 7,
      email: 'employee4@company.com',
      passwordHash: '$2b$10$exampleHashForEmployee4',
      role: 'EMPLOYEE',
    },
    {
      id: 8,
      email: 'employee5@company.com',
      passwordHash: '$2b$10$exampleHashForEmployee5',
      role: 'EMPLOYEE',
    },
  ],
  employees: [
    {
      id: 1,
      fullName: 'Admin User',
      email: 'admin@company.com',
      phone: '+1-555-0100',
      department: 'HR',
      designation: 'HR Manager',
      dateOfJoining: '2020-01-01',
      managerId: null,
      status: 'ACTIVE',
    },
    {
      id: 2,
      fullName: 'Manager One',
      email: 'manager1@company.com',
      phone: '+1-555-0101',
      department: 'Engineering',
      designation: 'Engineering Lead',
      dateOfJoining: '2021-01-15',
      managerId: 1,
      status: 'ACTIVE',
    },
    {
      id: 3,
      fullName: 'Manager Two',
      email: 'manager2@company.com',
      phone: '+1-555-0102',
      department: 'Sales',
      designation: 'Sales Manager',
      dateOfJoining: '2021-03-01',
      managerId: 1,
      status: 'ACTIVE',
    },
    {
      id: 4,
      fullName: 'Employee One',
      email: 'employee1@company.com',
      phone: '+1-555-0110',
      department: 'Engineering',
      designation: 'Software Engineer',
      dateOfJoining: '2022-01-10',
      managerId: 2,
      status: 'ACTIVE',
    },
    {
      id: 5,
      fullName: 'Employee Two',
      email: 'employee2@company.com',
      phone: '+1-555-0111',
      department: 'Engineering',
      designation: 'Software Engineer',
      dateOfJoining: '2022-02-15',
      managerId: 2,
      status: 'ACTIVE',
    },
    {
      id: 6,
      fullName: 'Employee Three',
      email: 'employee3@company.com',
      phone: '+1-555-0112',
      department: 'Sales',
      designation: 'Sales Executive',
      dateOfJoining: '2022-03-20',
      managerId: 3,
      status: 'ACTIVE',
    },
    {
      id: 7,
      fullName: 'Employee Four',
      email: 'employee4@company.com',
      phone: '+1-555-0113',
      department: 'Sales',
      designation: 'Sales Executive',
      dateOfJoining: '2022-04-10',
      managerId: 3,
      status: 'ACTIVE',
    },
    {
      id: 8,
      fullName: 'Employee Five',
      email: 'employee5@company.com',
      phone: '+1-555-0114',
      department: 'Engineering',
      designation: 'QA Engineer',
      dateOfJoining: '2022-05-05',
      managerId: 2,
      status: 'ACTIVE',
    },
  ],
  leaveBalances: [
    // Employee 1 (Admin) - no leave balances needed (manager)
    // Employee 2 (Manager One) - leave balances
    { employeeId: 2, type: 'CASUAL', total: 12, used: 0, remaining: 12 },
    { employeeId: 2, type: 'SICK', total: 10, used: 0, remaining: 10 },
    { employeeId: 2, type: 'EARNED', total: 15, used: 0, remaining: 15 },
    // Employee 3 (Manager Two) - leave balances
    { employeeId: 3, type: 'CASUAL', total: 12, used: 0, remaining: 12 },
    { employeeId: 3, type: 'SICK', total: 10, used: 0, remaining: 10 },
    { employeeId: 3, type: 'EARNED', total: 15, used: 0, remaining: 15 },
    // Employee 4 (Employee One) - leave balances
    { employeeId: 4, type: 'CASUAL', total: 12, used: 0, remaining: 12 },
    { employeeId: 4, type: 'SICK', total: 10, used: 0, remaining: 10 },
    { employeeId: 4, type: 'EARNED', total: 15, used: 0, remaining: 15 },
    // Employee 5 (Employee Two) - leave balances
    { employeeId: 5, type: 'CASUAL', total: 12, used: 0, remaining: 12 },
    { employeeId: 5, type: 'SICK', total: 10, used: 0, remaining: 10 },
    { employeeId: 5, type: 'EARNED', total: 15, used: 0, remaining: 15 },
    // Employee 6 (Employee Three) - leave balances
    { employeeId: 6, type: 'CASUAL', total: 12, used: 0, remaining: 12 },
    { employeeId: 6, type: 'SICK', total: 10, used: 0, remaining: 10 },
    { employeeId: 6, type: 'EARNED', total: 15, used: 0, remaining: 15 },
    // Employee 7 (Employee Four) - leave balances
    { employeeId: 7, type: 'CASUAL', total: 12, used: 0, remaining: 12 },
    { employeeId: 7, type: 'SICK', total: 10, used: 0, remaining: 10 },
    { employeeId: 7, type: 'EARNED', total: 15, used: 0, remaining: 15 },
    // Employee 8 (Employee Five) - leave balances
    { employeeId: 8, type: 'CASUAL', total: 12, used: 0, remaining: 12 },
    { employeeId: 8, type: 'SICK', total: 10, used: 0, remaining: 10 },
    { employeeId: 8, type: 'EARNED', total: 15, used: 0, remaining: 15 },
  ],
};

// SQL migration statements
export const MIGRATIONS = {
  up: `
-- Create users table
CREATE TABLE IF NOT EXISTS ${TABLES.USERS} (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'EMPLOYEE',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create employees table
CREATE TABLE IF NOT EXISTS ${TABLES.EMPLOYEES} (
  id INTEGER PRIMARY KEY REFERENCES ${TABLES.USERS}(id) ON DELETE CASCADE,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(50) NOT NULL,
  department VARCHAR(255) NOT NULL,
  designation VARCHAR(255) NOT NULL,
  date_of_joining DATE NOT NULL,
  manager_id INTEGER REFERENCES ${TABLES.EMPLOYEES}(id),
  status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create leave_requests table
CREATE TABLE IF NOT EXISTS ${TABLES.LEAVE_REQUESTS} (
  id SERIAL PRIMARY KEY,
  employee_id INTEGER NOT NULL REFERENCES ${TABLES.EMPLOYEES}(id) ON DELETE CASCADE,
  manager_id INTEGER NOT NULL REFERENCES ${TABLES.EMPLOYEES}(id),
  type VARCHAR(50) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_employees_manager ON ${TABLES.EMPLOYEES}(manager_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_employee ON ${TABLES.LEAVE_REQUESTS}(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_manager ON ${TABLES.LEAVE_REQUESTS}(manager_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON ${TABLES.LEAVE_REQUESTS}(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON ${TABLES.LEAVE_REQUESTS}(start_date, end_date);
`,
  down: `
-- Drop indexes
DROP INDEX IF EXISTS idx_leave_requests_dates;
DROP INDEX IF EXISTS idx_leave_requests_status;
DROP INDEX IF EXISTS idx_leave_requests_manager;
DROP INDEX IF EXISTS idx_leave_requests_employee;
DROP INDEX IF EXISTS idx_employees_manager;

-- Drop tables
DROP TABLE IF EXISTS ${TABLES.LEAVE_REQUESTS};
DROP TABLE IF EXISTS ${TABLES.EMPLOYEES};
DROP TABLE IF EXISTS ${TABLES.USERS};
`,
};
