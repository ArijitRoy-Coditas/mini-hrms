// UI component tests for login, employee management, and leave workflows
// These tests validate the UI component logic (validation, state transitions, filtering, etc.)

import {
  initialLoginState,
  validateLoginForm,
  updateLoginField,
  setLoginLoading,
  setLoginError,
  setLoginSuccess,
  logout,
  loginFields,
} from '../ui/login';

import {
  initialEmployeeListState,
  validateEmployeeForm,
  filterEmployees,
  setSearchTerm,
  setDepartmentFilter,
  updateEmployeeField,
  setEmployees,
  selectEmployee,
  openAddForm,
  openEditForm,
  closeForms,
  toCreateEmployeeRequest,
  toUpdateEmployeeRequest,
  employeeFields,
  employeeColumns,
  DEPARTMENTS,
} from '../ui/employees';

import {
  initialLeaveState,
  validateLeaveApplicationForm,
  validateLeaveActionForm,
  calculateLeaveDays,
  hasOverlap,
  getBalanceError,
  updateLeaveApplicationField,
  updateLeaveActionField,
  setLeaveBalances,
  setLeaveRequests,
  selectLeaveRequest,
  closeActionModal,
  leaveApplicationFields,
  leaveActionFields,
  LEAVE_STATUS_CONFIG,
  leaveRequestColumns,
  leaveBalanceColumns,
  LEAVE_TYPES,
} from '../ui/leave';

import { LeaveStatus, LeaveBalance, LeaveRequest } from '../types';

// ---------------------------------------------------------------------------
// Login UI tests
// ---------------------------------------------------------------------------

describe('Login UI Component', () => {
  describe('initialLoginState', () => {
    it('should have empty form data', () => {
      expect(initialLoginState.formData).toEqual({ email: '', password: '' });
    });

    it('should have no errors', () => {
      expect(initialLoginState.errors).toEqual([]);
    });

    it('should not be loading', () => {
      expect(initialLoginState.isLoading).toBe(false);
    });

    it('should not be authenticated', () => {
      expect(initialLoginState.isAuthenticated).toBe(false);
    });

    it('should have no token', () => {
      expect(initialLoginState.token).toBeNull();
    });

    it('should have no user', () => {
      expect(initialLoginState.user).toBeNull();
    });
  });

  describe('validateLoginForm', () => {
    it('should return no errors for valid login form', () => {
      const errors = validateLoginForm({ email: 'test@company.com', password: 'password123' });
      expect(errors).toHaveLength(0);
    });

    it('should return error for missing email', () => {
      const errors = validateLoginForm({ email: '', password: 'password123' });
      expect(errors).toContainEqual({ field: 'email', message: 'Email is required' });
    });

    it('should return error for missing password', () => {
      const errors = validateLoginForm({ email: 'test@company.com', password: '' });
      expect(errors).toContainEqual({ field: 'password', message: 'Password is required' });
    });

    it('should return errors for both missing fields', () => {
      const errors = validateLoginForm({ email: '', password: '' });
      expect(errors.length).toBeGreaterThanOrEqual(2);
      expect(errors).toContainEqual({ field: 'email', message: 'Email is required' });
      expect(errors).toContainEqual({ field: 'password', message: 'Password is required' });
    });
  });

  describe('updateLoginField', () => {
    it('should update email field', () => {
      const state = updateLoginField(initialLoginState, 'email', 'test@company.com');
      expect(state.formData.email).toBe('test@company.com');
      expect(state.formData.password).toBe('');
    });

    it('should update password field', () => {
      const state = updateLoginField(initialLoginState, 'password', 'password123');
      expect(state.formData.password).toBe('password123');
      expect(state.formData.email).toBe('');
    });

    it('should clear errors for the updated field', () => {
      const stateWithErrors: typeof initialLoginState = {
        ...initialLoginState,
        errors: [{ field: 'email' as const, message: 'Email is required' }],
      };
      const state = updateLoginField(stateWithErrors, 'email', 'test@company.com');
      expect(state.errors).toHaveLength(0);
    });
  });

  describe('setLoginLoading', () => {
    it('should set loading state', () => {
      const state = setLoginLoading(initialLoginState, true);
      expect(state.isLoading).toBe(true);
    });

    it('should unset loading state', () => {
      const state = setLoginLoading(setLoginLoading(initialLoginState, true), false);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('setLoginError', () => {
    it('should set errors and stop loading', () => {
      const errors: { field: 'email' | 'password' | 'server'; message: string }[] = [
        { field: 'email', message: 'Invalid email' },
      ];
      const state = setLoginError(setLoginLoading(initialLoginState, true), errors);
      expect(state.errors).toEqual(errors);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('setLoginSuccess', () => {
    it('should set authentication success state', () => {
      const user = { id: 1, email: 'test@company.com', role: 'EMPLOYEE' };
      const state = setLoginSuccess(initialLoginState, 'token123', user);
      expect(state.isAuthenticated).toBe(true);
      expect(state.token).toBe('token123');
      expect(state.user).toEqual(user);
      expect(state.isLoading).toBe(false);
      expect(state.errors).toEqual([]);
    });
  });

  describe('logout', () => {
    it('should reset to initial state', () => {
      const state = logout();
      expect(state).toEqual(initialLoginState);
      expect(state.isAuthenticated).toBe(false);
      expect(state.token).toBeNull();
      expect(state.user).toBeNull();
    });
  });

  describe('loginFields', () => {
    it('should define email and password fields', () => {
      expect(loginFields).toHaveLength(2);
      expect(loginFields[0].name).toBe('email');
      expect(loginFields[1].name).toBe('password');
    });

    it('should mark both fields as required', () => {
      expect(loginFields.every((f) => f.required)).toBe(true);
    });
  });
});

// ---------------------------------------------------------------------------
// Employee Management UI tests
// ---------------------------------------------------------------------------

describe('Employee Management UI Component', () => {
  const mockEmployee: any = {
    id: 1,
    fullName: 'John Doe',
    email: 'john@company.com',
    phone: '+1-555-0100',
    department: 'Engineering',
    designation: 'Software Engineer',
    dateOfJoining: '2022-01-01',
    managerId: null,
    status: 'ACTIVE',
    createdAt: '2022-01-01T00:00:00Z',
    updatedAt: '2022-01-01T00:00:00Z',
  };

  describe('initialEmployeeListState', () => {
    it('should have empty employees list', () => {
      expect(initialEmployeeListState.employees).toEqual([]);
    });

    it('should have empty filtered employees', () => {
      expect(initialEmployeeListState.filteredEmployees).toEqual([]);
    });

    it('should have empty search term', () => {
      expect(initialEmployeeListState.searchTerm).toBe('');
    });

    it('should have empty department filter', () => {
      expect(initialEmployeeListState.departmentFilter).toBe('');
    });

    it('should not show add or edit forms', () => {
      expect(initialEmployeeListState.showAddForm).toBe(false);
      expect(initialEmployeeListState.showEditForm).toBe(false);
    });
  });

  describe('validateEmployeeForm', () => {
    it('should return no errors for valid employee form', () => {
      const errors = validateEmployeeForm({
        fullName: 'John Doe',
        email: 'john@company.com',
        phone: '+1-555-0100',
        department: 'Engineering',
        designation: 'Software Engineer',
        dateOfJoining: '2022-01-01',
        managerId: null,
        status: 'ACTIVE',
      });
      expect(errors).toHaveLength(0);
    });

    it('should return error for missing full name', () => {
      const errors = validateEmployeeForm({
        fullName: '',
        email: 'john@company.com',
        phone: '+1-555-0100',
        department: 'Engineering',
        designation: 'Software Engineer',
        dateOfJoining: '2022-01-01',
        managerId: null,
        status: 'ACTIVE',
      });
      expect(errors).toContainEqual({ field: 'fullName', message: 'Full name is required' });
    });

    it('should return error for invalid date format', () => {
      const errors = validateEmployeeForm({
        fullName: 'John Doe',
        email: 'john@company.com',
        phone: '+1-555-0100',
        department: 'Engineering',
        designation: 'Software Engineer',
        dateOfJoining: '01-01-2022',
        managerId: null,
        status: 'ACTIVE',
      });
      expect(errors).toContainEqual({
        field: 'dateOfJoining',
        message: 'Date of joining must be in YYYY-MM-DD format',
      });
    });

    it('should return errors for all missing fields', () => {
      const errors = validateEmployeeForm({
        fullName: '',
        email: '',
        phone: '',
        department: '',
        designation: '',
        dateOfJoining: '',
        managerId: null,
        status: 'ACTIVE',
      });
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('filterEmployees', () => {
    const employees = [
      { ...mockEmployee, id: 1, fullName: 'John Doe', email: 'john.doe@company.com', department: 'Engineering' },
      { ...mockEmployee, id: 2, fullName: 'Jane Smith', email: 'jane.smith@company.com', department: 'Sales' },
      { ...mockEmployee, id: 3, fullName: 'Bob Wilson', email: 'bob.wilson@company.com', department: 'Engineering' },
    ];

    it('should return all employees when no filters applied', () => {
      const result = filterEmployees(employees, '', '');
      expect(result).toHaveLength(3);
    });

    it('should filter by search term', () => {
      const result = filterEmployees(employees, 'John', '');
      expect(result).toHaveLength(1);
      expect(result[0].fullName).toBe('John Doe');
    });

    it('should filter by department', () => {
      const result = filterEmployees(employees, '', 'Engineering');
      expect(result).toHaveLength(2);
    });

    it('should filter by both search and department', () => {
      const result = filterEmployees(employees, 'John', 'Engineering');
      expect(result).toHaveLength(1);
      expect(result[0].fullName).toBe('John Doe');
    });

    it('should be case-insensitive for search', () => {
      const result = filterEmployees(employees, 'john', '');
      expect(result).toHaveLength(1);
    });
  });

  describe('setSearchTerm', () => {
    it('should update search term and filter employees', () => {
      const state = {
        ...initialEmployeeListState,
        employees: [
          { ...mockEmployee, id: 1, fullName: 'John Doe', email: 'john.doe@company.com', department: 'Engineering' },
          { ...mockEmployee, id: 2, fullName: 'Jane Smith', email: 'jane.smith@company.com', department: 'Sales' },
        ],
      };
      const result = setSearchTerm(state, 'John');
      expect(result.searchTerm).toBe('John');
      expect(result.filteredEmployees).toHaveLength(1);
      expect(result.filteredEmployees[0].fullName).toBe('John Doe');
    });
  });

  describe('setDepartmentFilter', () => {
    it('should update department filter and filter employees', () => {
      const state = {
        ...initialEmployeeListState,
        employees: [
          { ...mockEmployee, id: 1, fullName: 'John Doe', department: 'Engineering' },
          { ...mockEmployee, id: 2, fullName: 'Jane Smith', department: 'Sales' },
        ],
      };
      const result = setDepartmentFilter(state, 'Engineering');
      expect(result.departmentFilter).toBe('Engineering');
      expect(result.filteredEmployees).toHaveLength(1);
      expect(result.filteredEmployees[0].department).toBe('Engineering');
    });
  });

  describe('updateEmployeeField', () => {
    it('should update a form field', () => {
      const state = updateEmployeeField(initialEmployeeListState, 'fullName', 'John Doe');
      expect(state.formData.fullName).toBe('John Doe');
    });

    it('should clear errors for the updated field', () => {
      const stateWithErrors = {
        ...initialEmployeeListState,
        errors: [{ field: 'fullName', message: 'Full name is required' }],
      };
      const state = updateEmployeeField(stateWithErrors, 'fullName', 'John Doe');
      expect(state.errors).toHaveLength(0);
    });
  });

  describe('setEmployees', () => {
    it('should set employees and pagination', () => {
      const employees = [mockEmployee];
      const pagination = { page: 1, pageSize: 10, total: 1, totalPages: 1 };
      const state = setEmployees(initialEmployeeListState, employees, pagination);
      expect(state.employees).toEqual(employees);
      expect(state.pagination).toEqual(pagination);
      expect(state.isLoading).toBe(false);
      expect(state.errors).toEqual([]);
    });
  });

  describe('selectEmployee', () => {
    it('should select an employee', () => {
      const state = selectEmployee(initialEmployeeListState, mockEmployee);
      expect(state.selectedEmployee).toEqual(mockEmployee);
    });

    it('should clear selected employee when null', () => {
      const state = selectEmployee(initialEmployeeListState, null);
      expect(state.selectedEmployee).toBeNull();
    });
  });

  describe('openAddForm', () => {
    it('should open add form with empty data', () => {
      const state = openAddForm(initialEmployeeListState);
      expect(state.showAddForm).toBe(true);
      expect(state.showEditForm).toBe(false);
      expect(state.formMode).toBe('add');
      expect(state.formData.fullName).toBe('');
    });
  });

  describe('openEditForm', () => {
    it('should open edit form with employee data', () => {
      const state = openEditForm(initialEmployeeListState, mockEmployee);
      expect(state.showEditForm).toBe(true);
      expect(state.showAddForm).toBe(false);
      expect(state.formMode).toBe('edit');
      expect(state.formData.fullName).toBe('John Doe');
      expect(state.selectedEmployee).toEqual(mockEmployee);
    });
  });

  describe('closeForms', () => {
    it('should close add and edit forms', () => {
      const state = {
        ...initialEmployeeListState,
        showAddForm: true,
        showEditForm: true,
      };
      const result = closeForms(state);
      expect(result.showAddForm).toBe(false);
      expect(result.showEditForm).toBe(false);
    });
  });

  describe('toCreateEmployeeRequest', () => {
    it('should convert form data to create request', () => {
      const formData: { fullName: string; email: string; phone: string; department: string; designation: string; dateOfJoining: string; managerId: number | null; status: 'ACTIVE' | 'INACTIVE' } = {
        fullName: 'John Doe ',
        email: 'john@company.com ',
        phone: '+1-555-0100',
        department: 'Engineering',
        designation: 'Software Engineer',
        dateOfJoining: '2022-01-01',
        managerId: null,
        status: 'ACTIVE',
      };
      const request = toCreateEmployeeRequest(formData);
      expect(request.fullName).toBe('John Doe');
      expect(request.email).toBe('john@company.com');
      expect(request.managerId).toBeNull();
    });
  });

  describe('toUpdateEmployeeRequest', () => {
    it('should convert form data to update request with only non-empty fields', () => {
      const formData: { fullName: string; email: string; phone: string; department: string; designation: string; dateOfJoining: string; managerId: number | null; status: 'ACTIVE' | 'INACTIVE' } = {
        fullName: 'John Doe',
        email: '',
        phone: '+1-555-0100',
        department: 'Engineering',
        designation: '',
        dateOfJoining: '2022-01-01',
        managerId: null,
        status: 'ACTIVE',
      };
      const request = toUpdateEmployeeRequest(formData);
      expect(request.fullName).toBe('John Doe');
      expect(request.email).toBeUndefined();
      expect(request.phone).toBe('+1-555-0100');
    });
  });

  describe('employeeFields', () => {
    it('should define all required fields', () => {
      expect(employeeFields.length).toBeGreaterThan(0);
      const requiredFields = employeeFields.filter((f) => f.required);
      expect(requiredFields.length).toBeGreaterThan(0);
    });

    it('should include fullName, email, and department fields', () => {
      const fieldNames = employeeFields.map((f) => f.name);
      expect(fieldNames).toContain('fullName');
      expect(fieldNames).toContain('email');
      expect(fieldNames).toContain('department');
    });
  });

  describe('employeeColumns', () => {
    it('should define table columns', () => {
      expect(employeeColumns.length).toBeGreaterThan(0);
      expect(employeeColumns[0].key).toBe('fullName');
    });
  });

  describe('DEPARTMENTS', () => {
    it('should include common departments', () => {
      expect(DEPARTMENTS).toContain('Engineering');
      expect(DEPARTMENTS).toContain('HR');
      expect(DEPARTMENTS).toContain('Sales');
    });
  });
});

// ---------------------------------------------------------------------------
// Leave Management UI tests
// ---------------------------------------------------------------------------

describe('Leave Management UI Component', () => {
  const mockBalance: LeaveBalance = {
    type: 'CASUAL',
    total: 12,
    used: 0,
    remaining: 12,
  };

  const mockRequest: LeaveRequest = {
    id: 1,
    employeeId: 4,
    managerId: 2,
    type: 'CASUAL',
    startDate: '2025-02-10',
    endDate: '2025-02-12',
    reason: 'Personal work',
    status: 'PENDING' as LeaveStatus,
    createdAt: '2025-02-01T00:00:00Z',
    updatedAt: '2025-02-01T00:00:00Z',
  };

  describe('initialLeaveState', () => {
    it('should have empty application form', () => {
      expect(initialLeaveState.applicationForm).toEqual({
        type: '',
        startDate: '',
        endDate: '',
        reason: '',
      });
    });

    it('should have no application errors', () => {
      expect(initialLeaveState.applicationErrors).toEqual([]);
    });

    it('should have empty balances', () => {
      expect(initialLeaveState.balances).toEqual([]);
    });

    it('should have no selected request', () => {
      expect(initialLeaveState.selectedRequest).toBeNull();
    });

    it('should not show action modal', () => {
      expect(initialLeaveState.showActionModal).toBe(false);
    });
  });

  describe('validateLeaveApplicationForm', () => {
    it('should return no errors for valid leave application', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dayAfter = new Date();
      dayAfter.setDate(dayAfter.getDate() + 2);
      const format = (d: Date) => d.toISOString().split('T')[0];
      const errors = validateLeaveApplicationForm({
        type: 'CASUAL',
        startDate: format(tomorrow),
        endDate: format(dayAfter),
        reason: 'Personal work',
      });
      expect(errors).toHaveLength(0);
    });

    it('should return error for missing type', () => {
      const errors = validateLeaveApplicationForm({
        type: '',
        startDate: '2025-02-10',
        endDate: '2025-02-12',
        reason: 'Personal work',
      });
      expect(errors).toContainEqual({
        field: 'type',
        message: 'Leave type is required and must be CASUAL, SICK, or EARNED',
      });
    });

    it('should return error for missing start date', () => {
      const errors = validateLeaveApplicationForm({
        type: 'CASUAL',
        startDate: '',
        endDate: '2025-02-12',
        reason: 'Personal work',
      });
      expect(errors).toContainEqual({
        field: 'startDate',
        message: 'Start date is required (YYYY-MM-DD)',
      });
    });

    it('should return error for end date before start date', () => {
      const errors = validateLeaveApplicationForm({
        type: 'CASUAL',
        startDate: '2025-02-15',
        endDate: '2025-02-10',
        reason: 'Personal work',
      });
      expect(errors).toContainEqual({
        field: 'endDate',
        message: 'End date must be on or after start date',
      });
    });

    it('should return error for missing reason', () => {
      const errors = validateLeaveApplicationForm({
        type: 'CASUAL',
        startDate: '2025-02-10',
        endDate: '2025-02-12',
        reason: '',
      });
      expect(errors).toContainEqual({ field: 'reason', message: 'Reason is required' });
    });
  });

  describe('validateLeaveActionForm', () => {
    it('should return no errors for approve action without comment', () => {
      const errors = validateLeaveActionForm({ comment: '' }, 'approve');
      expect(errors).toHaveLength(0);
    });

    it('should return error for reject action without comment', () => {
      const errors = validateLeaveActionForm({ comment: '' }, 'reject');
      expect(errors).toContainEqual({
        field: 'comment',
        message: 'Comment is required for rejection',
      });
    });
  });

  describe('calculateLeaveDays', () => {
    it('should return 1 for same-day leave', () => {
      expect(calculateLeaveDays('2025-01-10', '2025-01-10')).toBe(1);
    });

    it('should return 2 for two consecutive days', () => {
      expect(calculateLeaveDays('2025-01-10', '2025-01-11')).toBe(2);
    });

    it('should return 5 for Monday to Friday', () => {
      expect(calculateLeaveDays('2025-01-06', '2025-01-10')).toBe(5);
    });
  });

  describe('hasOverlap', () => {
    const existingRequests: LeaveRequest[] = [
      { ...mockRequest, id: 1, startDate: '2025-02-10', endDate: '2025-02-12', status: 'APPROVED' },
      { ...mockRequest, id: 2, startDate: '2025-02-20', endDate: '2025-02-25', status: 'PENDING' },
    ];

    it('should detect overlap with existing request', () => {
      expect(hasOverlap('2025-02-11', '2025-02-13', existingRequests)).toBe(true);
    });

    it('should not detect overlap for non-overlapping dates', () => {
      expect(hasOverlap('2025-02-13', '2025-02-15', existingRequests)).toBe(false);
    });

    it('should detect overlap at boundary (start date equals existing end)', () => {
      expect(hasOverlap('2025-02-12', '2025-02-14', existingRequests)).toBe(true);
    });

    it('should detect overlap at boundary (end date equals existing start)', () => {
      expect(hasOverlap('2025-02-08', '2025-02-10', existingRequests)).toBe(true);
    });
  });

  describe('getBalanceError', () => {
    it('should return null when balance is sufficient', () => {
      const error = getBalanceError('CASUAL', 3, [mockBalance]);
      expect(error).toBeNull();
    });

    it('should return error when balance is insufficient', () => {
      const error = getBalanceError('CASUAL', 15, [mockBalance]);
      expect(error).toBeDefined();
      expect(error?.field).toBe('balance');
      expect(error?.message).toContain('Insufficient');
    });

    it('should return error when no balance found for type', () => {
      const error = getBalanceError('SICK', 3, [mockBalance]);
      expect(error).toBeDefined();
      expect(error?.field).toBe('type');
    });
  });

  describe('updateLeaveApplicationField', () => {
    it('should update a form field', () => {
      const state = updateLeaveApplicationField(initialLeaveState, 'type', 'CASUAL');
      expect(state.applicationForm.type).toBe('CASUAL');
    });

    it('should clear errors for the updated field', () => {
      const stateWithErrors = {
        ...initialLeaveState,
        applicationErrors: [{ field: 'type', message: 'Type is required' }],
      };
      const state = updateLeaveApplicationField(stateWithErrors, 'type', 'CASUAL');
      expect(state.applicationErrors).toHaveLength(0);
    });
  });

  describe('updateLeaveActionField', () => {
    it('should update action form field', () => {
      const state = updateLeaveActionField(initialLeaveState, 'comment', 'Looks good');
      expect(state.actionForm.comment).toBe('Looks good');
    });
  });

  describe('setLeaveBalances', () => {
    it('should set balances and stop loading', () => {
      const state = setLeaveBalances(initialLeaveState, [mockBalance]);
      expect(state.balances).toEqual([mockBalance]);
      expect(state.isLoadingBalances).toBe(false);
    });
  });

  describe('setLeaveRequests', () => {
    it('should set requests and filter pending', () => {
      const approvedRequest = { ...mockRequest, id: 2, status: 'APPROVED' as LeaveStatus };
      const state = setLeaveRequests(initialLeaveState, [mockRequest, approvedRequest]);
      expect(state.requests).toHaveLength(2);
      expect(state.pendingRequests).toHaveLength(1);
      expect(state.pendingRequests[0].id).toBe(1);
    });
  });

  describe('selectLeaveRequest', () => {
    it('should select a request and show action modal', () => {
      const state = selectLeaveRequest(initialLeaveState, mockRequest, 'approve');
      expect(state.selectedRequest).toEqual(mockRequest);
      expect(state.showActionModal).toBe(true);
      expect(state.actionMode).toBe('approve');
    });

    it('should close modal when null is passed', () => {
      const state = selectLeaveRequest(initialLeaveState, null);
      expect(state.selectedRequest).toBeNull();
      expect(state.showActionModal).toBe(false);
    });
  });

  describe('closeActionModal', () => {
    it('should close action modal and reset state', () => {
      const state = {
        ...initialLeaveState,
        showActionModal: true,
        selectedRequest: mockRequest,
        actionMode: 'approve' as 'approve' | 'reject' | null,
      };
      const result = closeActionModal(state);
      expect(result.showActionModal).toBe(false);
      expect(result.selectedRequest).toBeNull();
      expect(result.actionMode).toBeNull();
    });
  });

  describe('LEAVE_TYPES', () => {
    it('should define all three leave types', () => {
      expect(LEAVE_TYPES).toHaveLength(3);
      expect(LEAVE_TYPES.map((t) => t.value)).toContain('CASUAL');
      expect(LEAVE_TYPES.map((t) => t.value)).toContain('SICK');
      expect(LEAVE_TYPES.map((t) => t.value)).toContain('EARNED');
    });

    it('should have correct annual totals', () => {
      const casual = LEAVE_TYPES.find((t) => t.value === 'CASUAL');
      const sick = LEAVE_TYPES.find((t) => t.value === 'SICK');
      const earned = LEAVE_TYPES.find((t) => t.value === 'EARNED');
      expect(casual?.annualTotal).toBe(12);
      expect(sick?.annualTotal).toBe(10);
      expect(earned?.annualTotal).toBe(15);
    });
  });

  describe('LEAVE_STATUS_CONFIG', () => {
    it('should define config for all leave statuses', () => {
      expect(LEAVE_STATUS_CONFIG.PENDING).toBeDefined();
      expect(LEAVE_STATUS_CONFIG.APPROVED).toBeDefined();
      expect(LEAVE_STATUS_CONFIG.REJECTED).toBeDefined();
      expect(LEAVE_STATUS_CONFIG.CANCELLED).toBeDefined();
    });

    it('should have label and color for each status', () => {
      expect(LEAVE_STATUS_CONFIG.PENDING.label).toBe('Pending');
      expect(LEAVE_STATUS_CONFIG.APPROVED.label).toBe('Approved');
      expect(LEAVE_STATUS_CONFIG.REJECTED.label).toBe('Rejected');
    });
  });

  describe('leaveApplicationFields', () => {
    it('should define all application fields', () => {
      expect(leaveApplicationFields.length).toBeGreaterThan(0);
      const fieldNames = leaveApplicationFields.map((f) => f.name);
      expect(fieldNames).toContain('type');
      expect(fieldNames).toContain('startDate');
      expect(fieldNames).toContain('endDate');
      expect(fieldNames).toContain('reason');
    });
  });

  describe('leaveActionFields', () => {
    it('should define comment field', () => {
      expect(leaveActionFields.length).toBeGreaterThan(0);
      expect(leaveActionFields[0].name).toBe('comment');
    });
  });

  describe('leaveRequestColumns', () => {
    it('should define table columns', () => {
      expect(leaveRequestColumns.length).toBeGreaterThan(0);
    });
  });

  describe('leaveBalanceColumns', () => {
    it('should define balance table columns', () => {
      expect(leaveBalanceColumns.length).toBeGreaterThan(0);
    });
  });
});
