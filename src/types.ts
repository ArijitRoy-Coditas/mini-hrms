// Shared TypeScript types for Mini HRMS API

// User roles
export type UserRole = 'ADMIN' | 'MANAGER' | 'EMPLOYEE';

// Base user interface
export interface User {
  id: number;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

// Employee profile
export interface Employee {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  dateOfJoining: string;
  managerId: number | null;
  status: EmployeeStatus;
  createdAt: string;
  updatedAt: string;
}

// Employee status
export type EmployeeStatus = 'ACTIVE' | 'INACTIVE';

// Leave types
export type LeaveType = 'CASUAL' | 'SICK' | 'EARNED';

// Leave balance per type
export interface LeaveBalance {
  type: LeaveType;
  total: number;
  used: number;
  remaining: number;
}

// Leave request status
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

// Leave request
export interface LeaveRequest {
  id: number;
  employeeId: number;
  managerId: number;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  comment?: string;
  createdAt: string;
  updatedAt: string;
}

// Dashboard data for Admin
export interface AdminDashboardData {
  totalActiveEmployees: number;
  employeesOnLeaveToday: number;
}

// Dashboard data for Manager
export interface ManagerDashboardData {
  pendingLeaveRequests: LeaveRequest[];
  totalDirectReports: number;
}

// Dashboard data for Employee
export interface EmployeeDashboardData {
  leaveBalances: LeaveBalance[];
  recentLeaveRequests: LeaveRequest[];
}

// API request/response types

// Login request
export interface LoginRequest {
  email: string;
  password: string;
}

// Login response
export interface LoginResponse {
  user: User;
  employee?: Employee;
  token: string;
}

// Create employee request
export interface CreateEmployeeRequest {
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  dateOfJoining: string;
  managerId?: number | null;
  status?: EmployeeStatus;
}

// Update employee request
export interface UpdateEmployeeRequest {
  fullName?: string;
  email?: string;
  phone?: string;
  department?: string;
  designation?: string;
  dateOfJoining?: string;
  managerId?: number | null;
  status?: EmployeeStatus;
}

// Leave application request
export interface LeaveApplicationRequest {
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
}

// Leave approval/rejection request
export interface LeaveActionRequest {
  comment: string;
}

// Error response
export interface ErrorResponse {
  errors: Array<{
    field: string;
    message: string;
  }>;
}

// Pagination
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

// Search and filter params
export interface EmployeeListParams {
  search?: string;
  department?: string;
  page?: number;
  pageSize?: number;
}

// Database schema types
export interface SchemaTable {
  name: string;
  columns: SchemaColumn[];
}

export interface SchemaColumn {
  name: string;
  type: string;
  constraints: {
    primaryKey?: boolean;
    unique?: boolean;
    notNull?: boolean;
    defaultValue?: string;
    references?: {
      table: string;
      column: string;
    };
  };
}
