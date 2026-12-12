// Test file to verify types and schema are correctly defined

import { 
  UserRole, 
  Employee, 
  LeaveRequest, 
  LeaveType, 
  LeaveStatus,
  CreateEmployeeRequest,
  LeaveApplicationRequest,
  ErrorResponse,
  PaginatedResponse
} from '../types';

import { 
  TABLES, 
  USERS_TABLE, 
  EMPLOYEES_TABLE, 
  LEAVE_REQUESTS_TABLE,
  SEED_DATA,
  SCHEMA_VERSION
} from '../schema';

describe('Types', () => {
  describe('User roles', () => {
    it('should define valid user roles', () => {
      const roles: UserRole[] = ['ADMIN', 'MANAGER', 'EMPLOYEE'];
      expect(roles).toHaveLength(3);
      expect(roles).toContain('ADMIN');
      expect(roles).toContain('MANAGER');
      expect(roles).toContain('EMPLOYEE');
    });
  });

  describe('Employee interface', () => {
    it('should have correct structure', () => {
      const employee: Employee = {
        id: 1,
        fullName: 'Test User',
        email: 'test@example.com',
        phone: '+1-555-0100',
        department: 'Engineering',
        designation: 'Software Engineer',
        dateOfJoining: '2022-01-01',
        managerId: 2,
        status: 'ACTIVE',
        createdAt: '2022-01-01T00:00:00Z',
        updatedAt: '2022-01-01T00:00:00Z',
      };
      expect(employee.id).toBe(1);
      expect(employee.fullName).toBe('Test User');
      expect(employee.email).toBe('test@example.com');
    });
  });

  describe('Leave request interface', () => {
    it('should have correct structure', () => {
      const leaveRequest: LeaveRequest = {
        id: 1,
        employeeId: 1,
        managerId: 2,
        type: 'CASUAL',
        startDate: '2024-01-01',
        endDate: '2024-01-03',
        reason: 'Personal leave',
        status: 'PENDING',
        createdAt: '2023-12-30T00:00:00Z',
        updatedAt: '2023-12-30T00:00:00Z',
      };
      expect(leaveRequest.type).toBe('CASUAL');
      expect(leaveRequest.status).toBe('PENDING');
    });
  });

  describe('Leave types', () => {
    it('should define valid leave types', () => {
      const types: LeaveType[] = ['CASUAL', 'SICK', 'EARNED'];
      expect(types).toHaveLength(3);
    });
  });

  describe('Leave status', () => {
    it('should define valid leave statuses', () => {
      const statuses: LeaveStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];
      expect(statuses).toHaveLength(4);
    });
  });

  describe('Create employee request', () => {
    it('should have correct structure', () => {
      const request: CreateEmployeeRequest = {
        fullName: 'Test User',
        email: 'test@example.com',
        phone: '+1-555-0100',
        department: 'Engineering',
        designation: 'Software Engineer',
        dateOfJoining: '2022-01-01',
      };
      expect(request.fullName).toBe('Test User');
      expect(request.email).toBe('test@example.com');
    });
  });

  describe('Leave application request', () => {
    it('should have correct structure', () => {
      const request: LeaveApplicationRequest = {
        type: 'CASUAL',
        startDate: '2024-01-01',
        endDate: '2024-01-03',
        reason: 'Personal leave',
      };
      expect(request.type).toBe('CASUAL');
      expect(request.startDate).toBe('2024-01-01');
    });
  });

  describe('Error response', () => {
    it('should have correct structure', () => {
      const response: ErrorResponse = {
        errors: [
          { field: 'email', message: 'Email is required' },
          { field: 'dateOfJoining', message: 'Date of joining is required' },
        ],
      };
      expect(response.errors).toHaveLength(2);
      expect(response.errors[0].field).toBe('email');
    });
  });

  describe('Paginated response', () => {
    it('should have correct structure', () => {
      const response: PaginatedResponse<Employee> = {
        data: [],
        pagination: {
          page: 1,
          pageSize: 10,
          total: 0,
          totalPages: 0,
        },
      };
      expect(response.pagination.page).toBe(1);
    });
  });
});

describe('Schema', () => {
  describe('Tables', () => {
    it('should define all required tables', () => {
      expect(TABLES.USERS).toBe('users');
      expect(TABLES.EMPLOYEES).toBe('employees');
      expect(TABLES.LEAVE_REQUESTS).toBe('leave_requests');
    });
  });

  describe('Users table', () => {
    it('should have correct columns', () => {
      expect(USERS_TABLE.name).toBe('users');
      expect(USERS_TABLE.columns).toHaveLength(5);
      
      const idColumn = USERS_TABLE.columns.find(c => c.name === 'id');
      expect(idColumn?.constraints.primaryKey).toBe(true);
      expect(idColumn?.constraints.notNull).toBe(true);
    });
  });

  describe('Employees table', () => {
    it('should have correct columns', () => {
      expect(EMPLOYEES_TABLE.name).toBe('employees');
      expect(EMPLOYEES_TABLE.columns).toHaveLength(11);
      
      const emailColumn = EMPLOYEES_TABLE.columns.find(c => c.name === 'email');
      expect(emailColumn?.constraints.unique).toBe(true);
      expect(emailColumn?.constraints.notNull).toBe(true);
    });
  });

  describe('Leave requests table', () => {
    it('should have correct columns', () => {
      expect(LEAVE_REQUESTS_TABLE.name).toBe('leave_requests');
      expect(LEAVE_REQUESTS_TABLE.columns).toHaveLength(11);
      
      const statusColumn = LEAVE_REQUESTS_TABLE.columns.find(c => c.name === 'status');
      expect(statusColumn?.constraints.notNull).toBe(true);
      expect(statusColumn?.constraints.defaultValue).toBe("'PENDING'");
    });
  });

  describe('Seed data', () => {
    it('should have correct number of users', () => {
      expect(SEED_DATA.users).toHaveLength(8);
    });

    it('should have correct number of employees', () => {
      expect(SEED_DATA.employees).toHaveLength(8);
    });

    it('should have admin user', () => {
      const admin = SEED_DATA.users.find(u => u.role === 'ADMIN');
      expect(admin).toBeDefined();
      expect(admin?.email).toBe('admin@company.com');
    });

    it('should have managers', () => {
      const managers = SEED_DATA.users.filter(u => u.role === 'MANAGER');
      expect(managers).toHaveLength(2);
    });

    it('should have employees', () => {
      const employees = SEED_DATA.users.filter(u => u.role === 'EMPLOYEE');
      expect(employees).toHaveLength(5);
    });
  });

  describe('Schema version', () => {
    it('should be defined', () => {
      expect(SCHEMA_VERSION).toBe('1.0.0');
    });
  });
});
