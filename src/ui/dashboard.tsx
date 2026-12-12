// Dashboard UI components for all roles - Employee, Manager, Admin
// This module defines the dashboard state structures, validation rules, and state management.

import {
  Employee,
  LeaveBalance,
  LeaveRequest,
  AdminDashboardData,
  ManagerDashboardData,
  EmployeeDashboardData,
} from '../types';

// ============================================================================
// Employee Dashboard: Leave Balance + History
// ============================================================================

export type EmployeeDashboardFormData = {
  // No form data needed for viewing dashboard
};

export type EmployeeDashboardFieldError = {
  field: string;
  message: string;
};

export type EmployeeDashboardState = {
  balances: LeaveBalance[];
  recentRequests: LeaveRequest[];
  isLoading: boolean;
  errors: EmployeeDashboardFieldError[];
};

// Initial employee dashboard state
export const initialEmployeeDashboardState: EmployeeDashboardState = {
  balances: [],
  recentRequests: [],
  isLoading: false,
  errors: [],
};

// Set employee dashboard balances
export function setEmployeeDashboardBalances(
  state: EmployeeDashboardState,
  balances: LeaveBalance[]
): EmployeeDashboardState {
  return {
    ...state,
    balances,
    isLoading: false,
    errors: [],
  };
}

// Set employee dashboard recent requests
export function setEmployeeDashboardRequests(
  state: EmployeeDashboardState,
  requests: LeaveRequest[]
): EmployeeDashboardState {
  return {
    ...state,
    recentRequests: requests,
    isLoading: false,
    errors: [],
  };
}

// Set employee dashboard loading state
export function setEmployeeDashboardLoading(
  state: EmployeeDashboardState,
  isLoading: boolean
): EmployeeDashboardState {
  return {
    ...state,
    isLoading,
  };
}

// Set employee dashboard error
export function setEmployeeDashboardError(
  state: EmployeeDashboardState,
  errors: EmployeeDashboardFieldError[]
): EmployeeDashboardState {
  return {
    ...state,
    errors,
    isLoading: false,
  };
}

// Get total remaining leave days across all types
export function getTotalRemainingLeave(balances: LeaveBalance[]): number {
  return balances.reduce((total, b) => total + b.remaining, 0);
}

// Get total used leave days across all types
export function getTotalUsedLeave(balances: LeaveBalance[]): number {
  return balances.reduce((total, b) => total + b.used, 0);
}

// Get total annual leave days across all types
export function getTotalAnnualLeave(balances: LeaveBalance[]): number {
  return balances.reduce((total, b) => total + b.total, 0);
}

// Filter recent requests (limit to most recent N)
export function getRecentRequests(
  requests: LeaveRequest[],
  limit: number = 5
): LeaveRequest[] {
  return [...requests].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  ).slice(0, limit);
}

// Employee dashboard balance display configuration
export const employeeBalanceColumns = [
  { key: 'type', label: 'Leave Type' },
  { key: 'total', label: 'Total' },
  { key: 'used', label: 'Used' },
  { key: 'remaining', label: 'Remaining' },
];

// Employee dashboard request history column configuration
export const employeeHistoryColumns = [
  { key: 'type', label: 'Leave Type' },
  { key: 'startDate', label: 'Start Date' },
  { key: 'endDate', label: 'End Date' },
  { key: 'status', label: 'Status' },
  { key: 'reason', label: 'Reason' },
];

// Leave type display labels
export const LEAVE_TYPE_LABELS: Record<string, string> = {
  CASUAL: 'Casual Leave',
  SICK: 'Sick Leave',
  EARNED: 'Earned Leave',
};

// ============================================================================
// Manager Dashboard: Pending Requests from Direct Reports
// ============================================================================

export type ManagerDashboardState = {
  pendingRequests: LeaveRequest[];
  totalDirectReports: number;
  isLoading: boolean;
  errors: EmployeeDashboardFieldError[];
};

// Initial manager dashboard state
export const initialManagerDashboardState: ManagerDashboardState = {
  pendingRequests: [],
  totalDirectReports: 0,
  isLoading: false,
  errors: [],
};

// Set manager dashboard pending requests
export function setManagerDashboardPendingRequests(
  state: ManagerDashboardState,
  requests: LeaveRequest[]
): ManagerDashboardState {
  return {
    ...state,
    pendingRequests: requests,
    isLoading: false,
    errors: [],
  };
}

// Set manager dashboard direct reports count
export function setManagerDashboardDirectReports(
  state: ManagerDashboardState,
  count: number
): ManagerDashboardState {
  return {
    ...state,
    totalDirectReports: count,
    isLoading: false,
    errors: [],
  };
}

// Set manager dashboard loading state
export function setManagerDashboardLoading(
  state: ManagerDashboardState,
  isLoading: boolean
): ManagerDashboardState {
  return {
    ...state,
    isLoading,
  };
}

// Set manager dashboard error
export function setManagerDashboardError(
  state: ManagerDashboardState,
  errors: EmployeeDashboardFieldError[]
): ManagerDashboardState {
  return {
    ...state,
    errors,
    isLoading: false,
  };
}

// Group pending requests by employee
export function groupPendingRequestsByEmployee(
  requests: LeaveRequest[],
  employees: Map<number, Employee>
): Array<{ employee: Employee | null; requests: LeaveRequest[] }> {
  const grouped = new Map<number, LeaveRequest[]>();

  for (const req of requests) {
    const existing = grouped.get(req.employeeId) || [];
    grouped.set(req.employeeId, [...existing, req]);
  }

  return Array.from(grouped.entries()).map(([employeeId, reqs]) => ({
    employee: employees.get(employeeId) || null,
    requests: reqs,
  }));
}

// Manager dashboard pending requests column configuration
export const managerPendingColumns = [
  { key: 'employeeName', label: 'Employee' },
  { key: 'type', label: 'Leave Type' },
  { key: 'startDate', label: 'Start Date' },
  { key: 'endDate', label: 'End Date' },
  { key: 'reason', label: 'Reason' },
  { key: 'createdAt', label: 'Applied On' },
];

// ============================================================================
// Admin Dashboard: Total Active Employees + Employees on Leave Today
// ============================================================================

export type AdminDashboardState = {
  totalActiveEmployees: number;
  employeesOnLeaveToday: number;
  isLoading: boolean;
  errors: EmployeeDashboardFieldError[];
};

// Initial admin dashboard state
export const initialAdminDashboardState: AdminDashboardState = {
  totalActiveEmployees: 0,
  employeesOnLeaveToday: 0,
  isLoading: false,
  errors: [],
};

// Set admin dashboard data
export function setAdminDashboardData(
  state: AdminDashboardState,
  data: AdminDashboardData
): AdminDashboardState {
  return {
    ...state,
    totalActiveEmployees: data.totalActiveEmployees,
    employeesOnLeaveToday: data.employeesOnLeaveToday,
    isLoading: false,
    errors: [],
  };
}

// Set admin dashboard loading state
export function setAdminDashboardLoading(
  state: AdminDashboardState,
  isLoading: boolean
): AdminDashboardState {
  return {
    ...state,
    isLoading,
  };
}

// Set admin dashboard error
export function setAdminDashboardError(
  state: AdminDashboardState,
  errors: EmployeeDashboardFieldError[]
): AdminDashboardState {
  return {
    ...state,
    errors,
    isLoading: false,
  };
}

// Admin dashboard metric display configuration
export const adminDashboardMetrics = [
  { key: 'totalActiveEmployees', label: 'Total Active Employees' },
  { key: 'employeesOnLeaveToday', label: 'Employees on Leave Today' },
];

// Check if a leave request covers today's date
export function isLeaveOnLeaveToday(
  request: LeaveRequest,
  today: string = new Date().toISOString().split('T')[0]
): boolean {
  const start = new Date(request.startDate + 'T00:00:00');
  const end = new Date(request.endDate + 'T00:00:00');
  const todayDate = new Date(today + 'T00:00:00');
  return start <= todayDate && end >= todayDate;
}

// Filter approved leave requests that cover today
export function getEmployeesOnLeaveToday(
  requests: LeaveRequest[],
  today: string = new Date().toISOString().split('T')[0]
): LeaveRequest[] {
  return requests.filter(
    (r) => r.status === 'APPROVED' && isLeaveOnLeaveToday(r, today)
  );
}

// ============================================================================
// Dashboard data type guards
// ============================================================================

export function isAdminDashboardData(data: any): data is AdminDashboardData {
  return (
    data !== null &&
    data !== undefined &&
    typeof data.totalActiveEmployees === 'number' &&
    typeof data.employeesOnLeaveToday === 'number'
  );
}

export function isManagerDashboardData(data: any): data is ManagerDashboardData {
  return (
    data !== null &&
    data !== undefined &&
    Array.isArray(data.pendingLeaveRequests) &&
    typeof data.totalDirectReports === 'number'
  );
}

export function isEmployeeDashboardData(data: any): data is EmployeeDashboardData {
  return (
    data !== null &&
    data !== undefined &&
    Array.isArray(data.leaveBalances) &&
    Array.isArray(data.recentLeaveRequests)
  );
}
