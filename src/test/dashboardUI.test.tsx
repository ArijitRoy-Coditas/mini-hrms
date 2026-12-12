// Dashboard UI component tests for all roles
// These tests validate the dashboard UI component logic (state transitions, filtering, metrics, etc.)

import {
  initialEmployeeDashboardState,
  setEmployeeDashboardBalances,
  setEmployeeDashboardRequests,
  setEmployeeDashboardLoading,
  setEmployeeDashboardError,
  getTotalRemainingLeave,
  getTotalUsedLeave,
  getTotalAnnualLeave,
  getRecentRequests,
  employeeBalanceColumns,
  employeeHistoryColumns,
  LEAVE_TYPE_LABELS,
} from '../ui/dashboard';

import {
  initialManagerDashboardState,
  setManagerDashboardPendingRequests,
  setManagerDashboardDirectReports,
  setManagerDashboardLoading,
  setManagerDashboardError,
  groupPendingRequestsByEmployee,
  managerPendingColumns,
} from '../ui/dashboard';

import {
  initialAdminDashboardState,
  setAdminDashboardData,
  setAdminDashboardLoading,
  setAdminDashboardError,
  isLeaveOnLeaveToday,
  getEmployeesOnLeaveToday,
  adminDashboardMetrics,
  isAdminDashboardData,
  isManagerDashboardData,
  isEmployeeDashboardData,
} from '../ui/dashboard';

import {
  LeaveBalance,
  LeaveRequest,
  LeaveStatus,
  Employee,
} from '../types';

// ---------------------------------------------------------------------------
// Employee Dashboard UI tests
// ---------------------------------------------------------------------------

describe('Employee Dashboard UI Component', () => {
  const mockBalances: LeaveBalance[] = [
    { type: 'CASUAL', total: 12, used: 3, remaining: 9 },
    { type: 'SICK', total: 10, used: 2, remaining: 8 },
    { type: 'EARNED', total: 15, used: 5, remaining: 10 },
  ];

  const mockRequests: LeaveRequest[] = [
    {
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
    },
    {
      id: 2,
      employeeId: 4,
      managerId: 2,
      type: 'SICK',
      startDate: '2025-01-15',
      endDate: '2025-01-16',
      reason: 'Fever',
      status: 'APPROVED' as LeaveStatus,
      createdAt: '2025-01-10T00:00:00Z',
      updatedAt: '2025-01-12T00:00:00Z',
    },
    {
      id: 3,
      employeeId: 4,
      managerId: 2,
      type: 'EARNED',
      startDate: '2024-12-20',
      endDate: '2024-12-22',
      reason: 'Vacation',
      status: 'REJECTED' as LeaveStatus,
      createdAt: '2024-12-15T00:00:00Z',
      updatedAt: '2024-12-18T00:00:00Z',
    },
  ];

  describe('initialEmployeeDashboardState', () => {
    it('should have empty balances', () => {
      expect(initialEmployeeDashboardState.balances).toEqual([]);
    });

    it('should have empty recent requests', () => {
      expect(initialEmployeeDashboardState.recentRequests).toEqual([]);
    });

    it('should not be loading', () => {
      expect(initialEmployeeDashboardState.isLoading).toBe(false);
    });

    it('should have no errors', () => {
      expect(initialEmployeeDashboardState.errors).toEqual([]);
    });
  });

  describe('setEmployeeDashboardBalances', () => {
    it('should set balances and stop loading', () => {
      const state = setEmployeeDashboardBalances(
        initialEmployeeDashboardState,
        mockBalances
      );
      expect(state.balances).toEqual(mockBalances);
      expect(state.isLoading).toBe(false);
      expect(state.errors).toEqual([]);
    });
  });

  describe('setEmployeeDashboardRequests', () => {
    it('should set requests and stop loading', () => {
      const state = setEmployeeDashboardRequests(
        initialEmployeeDashboardState,
        mockRequests
      );
      expect(state.recentRequests).toEqual(mockRequests);
      expect(state.isLoading).toBe(false);
      expect(state.errors).toEqual([]);
    });
  });

  describe('setEmployeeDashboardLoading', () => {
    it('should set loading state', () => {
      const state = setEmployeeDashboardLoading(initialEmployeeDashboardState, true);
      expect(state.isLoading).toBe(true);
    });

    it('should unset loading state', () => {
      const state = setEmployeeDashboardLoading(
        setEmployeeDashboardLoading(initialEmployeeDashboardState, true),
        false
      );
      expect(state.isLoading).toBe(false);
    });
  });

  describe('setEmployeeDashboardError', () => {
    it('should set errors and stop loading', () => {
      const errors = [{ field: 'server', message: 'Failed to load dashboard' }];
      const state = setEmployeeDashboardError(
        setEmployeeDashboardLoading(initialEmployeeDashboardState, true),
        errors
      );
      expect(state.errors).toEqual(errors);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('getTotalRemainingLeave', () => {
    it('should return total remaining leave across all types', () => {
      expect(getTotalRemainingLeave(mockBalances)).toBe(27); // 9 + 8 + 10
    });

    it('should return 0 for empty balances', () => {
      expect(getTotalRemainingLeave([])).toBe(0);
    });
  });

  describe('getTotalUsedLeave', () => {
    it('should return total used leave across all types', () => {
      expect(getTotalUsedLeave(mockBalances)).toBe(10); // 3 + 2 + 5
    });

    it('should return 0 for empty balances', () => {
      expect(getTotalUsedLeave([])).toBe(0);
    });
  });

  describe('getTotalAnnualLeave', () => {
    it('should return total annual leave across all types', () => {
      expect(getTotalAnnualLeave(mockBalances)).toBe(37); // 12 + 10 + 15
    });

    it('should return 0 for empty balances', () => {
      expect(getTotalAnnualLeave([])).toBe(0);
    });
  });

  describe('getRecentRequests', () => {
    it('should return requests sorted by most recent first', () => {
      const recent = getRecentRequests(mockRequests, 2);
      expect(recent).toHaveLength(2);
      expect(recent[0].id).toBe(1); // most recent (Feb 1)
      expect(recent[1].id).toBe(2); // second most recent (Jan 10)
    });

    it('should respect the limit parameter', () => {
      const recent = getRecentRequests(mockRequests, 1);
      expect(recent).toHaveLength(1);
    });

    it('should return all requests when limit exceeds count', () => {
      const recent = getRecentRequests(mockRequests, 10);
      expect(recent).toHaveLength(3);
    });

    it('should return empty array for empty requests', () => {
      expect(getRecentRequests([], 5)).toEqual([]);
    });
  });

  describe('employeeBalanceColumns', () => {
    it('should define all balance columns', () => {
      expect(employeeBalanceColumns.length).toBe(4);
      expect(employeeBalanceColumns.map((c) => c.key)).toEqual([
        'type',
        'total',
        'used',
        'remaining',
      ]);
    });
  });

  describe('employeeHistoryColumns', () => {
    it('should define all history columns', () => {
      expect(employeeHistoryColumns.length).toBe(5);
      expect(employeeHistoryColumns.map((c) => c.key)).toEqual([
        'type',
        'startDate',
        'endDate',
        'status',
        'reason',
      ]);
    });
  });

  describe('LEAVE_TYPE_LABELS', () => {
    it('should define labels for all leave types', () => {
      expect(LEAVE_TYPE_LABELS.CASUAL).toBe('Casual Leave');
      expect(LEAVE_TYPE_LABELS.SICK).toBe('Sick Leave');
      expect(LEAVE_TYPE_LABELS.EARNED).toBe('Earned Leave');
    });
  });
});

// ---------------------------------------------------------------------------
// Manager Dashboard UI tests
// ---------------------------------------------------------------------------

describe('Manager Dashboard UI Component', () => {
  const mockEmployees: Map<number, Employee> = new Map([
    [
      4,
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
        createdAt: '2022-01-10T00:00:00Z',
        updatedAt: '2022-01-10T00:00:00Z',
      },
    ],
    [
      5,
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
        createdAt: '2022-02-15T00:00:00Z',
        updatedAt: '2022-02-15T00:00:00Z',
      },
    ],
  ]);

  const mockPendingRequests: LeaveRequest[] = [
    {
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
    },
    {
      id: 2,
      employeeId: 5,
      managerId: 2,
      type: 'SICK',
      startDate: '2025-02-15',
      endDate: '2025-02-16',
      reason: 'Fever',
      status: 'PENDING' as LeaveStatus,
      createdAt: '2025-02-05T00:00:00Z',
      updatedAt: '2025-02-05T00:00:00Z',
    },
  ];

  describe('initialManagerDashboardState', () => {
    it('should have empty pending requests', () => {
      expect(initialManagerDashboardState.pendingRequests).toEqual([]);
    });

    it('should have zero direct reports', () => {
      expect(initialManagerDashboardState.totalDirectReports).toBe(0);
    });

    it('should not be loading', () => {
      expect(initialManagerDashboardState.isLoading).toBe(false);
    });

    it('should have no errors', () => {
      expect(initialManagerDashboardState.errors).toEqual([]);
    });
  });

  describe('setManagerDashboardPendingRequests', () => {
    it('should set pending requests and stop loading', () => {
      const state = setManagerDashboardPendingRequests(
        initialManagerDashboardState,
        mockPendingRequests
      );
      expect(state.pendingRequests).toEqual(mockPendingRequests);
      expect(state.isLoading).toBe(false);
      expect(state.errors).toEqual([]);
    });
  });

  describe('setManagerDashboardDirectReports', () => {
    it('should set direct reports count and stop loading', () => {
      const state = setManagerDashboardDirectReports(
        initialManagerDashboardState,
        5
      );
      expect(state.totalDirectReports).toBe(5);
      expect(state.isLoading).toBe(false);
      expect(state.errors).toEqual([]);
    });
  });

  describe('setManagerDashboardLoading', () => {
    it('should set loading state', () => {
      const state = setManagerDashboardLoading(initialManagerDashboardState, true);
      expect(state.isLoading).toBe(true);
    });

    it('should unset loading state', () => {
      const state = setManagerDashboardLoading(
        setManagerDashboardLoading(initialManagerDashboardState, true),
        false
      );
      expect(state.isLoading).toBe(false);
    });
  });

  describe('setManagerDashboardError', () => {
    it('should set errors and stop loading', () => {
      const errors = [{ field: 'server', message: 'Failed to load dashboard' }];
      const state = setManagerDashboardError(
        setManagerDashboardLoading(initialManagerDashboardState, true),
        errors
      );
      expect(state.errors).toEqual(errors);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('groupPendingRequestsByEmployee', () => {
    it('should group requests by employee', () => {
      const grouped = groupPendingRequestsByEmployee(mockPendingRequests, mockEmployees);
      expect(grouped).toHaveLength(2);

      const emp4Group = grouped.find((g) => g.employee?.id === 4);
      expect(emp4Group).toBeDefined();
      expect(emp4Group?.requests).toHaveLength(1);
      expect(emp4Group?.requests[0].id).toBe(1);

      const emp5Group = grouped.find((g) => g.employee?.id === 5);
      expect(emp5Group).toBeDefined();
      expect(emp5Group?.requests).toHaveLength(1);
      expect(emp5Group?.requests[0].id).toBe(2);
    });

    it('should return null employee when not in map', () => {
      const grouped = groupPendingRequestsByEmployee(mockPendingRequests, new Map());
      expect(grouped[0].employee).toBeNull();
    });

    it('should return empty array for no requests', () => {
      expect(groupPendingRequestsByEmployee([], mockEmployees)).toEqual([]);
    });
  });

  describe('managerPendingColumns', () => {
    it('should define all pending request columns', () => {
      expect(managerPendingColumns.length).toBe(6);
      expect(managerPendingColumns.map((c) => c.key)).toEqual([
        'employeeName',
        'type',
        'startDate',
        'endDate',
        'reason',
        'createdAt',
      ]);
    });
  });
});

// ---------------------------------------------------------------------------
// Admin Dashboard UI tests
// ---------------------------------------------------------------------------

describe('Admin Dashboard UI Component', () => {
  const mockAdminData = {
    totalActiveEmployees: 8,
    employeesOnLeaveToday: 2,
  };

  const mockLeaveRequests: LeaveRequest[] = [
    {
      id: 1,
      employeeId: 4,
      managerId: 2,
      type: 'CASUAL',
      startDate: '2025-01-10',
      endDate: '2025-01-15',
      reason: 'Vacation',
      status: 'APPROVED' as LeaveStatus,
      createdAt: '2025-01-05T00:00:00Z',
      updatedAt: '2025-01-08T00:00:00Z',
    },
    {
      id: 2,
      employeeId: 5,
      managerId: 2,
      type: 'SICK',
      startDate: '2025-06-01',
      endDate: '2025-06-02',
      reason: 'Fever',
      status: 'APPROVED' as LeaveStatus,
      createdAt: '2025-05-28T00:00:00Z',
      updatedAt: '2025-05-30T00:00:00Z',
    },
    {
      id: 3,
      employeeId: 6,
      managerId: 3,
      type: 'CASUAL',
      startDate: '2025-03-01',
      endDate: '2025-03-05',
      reason: 'Personal',
      status: 'PENDING' as LeaveStatus,
      createdAt: '2025-02-20T00:00:00Z',
      updatedAt: '2025-02-20T00:00:00Z',
    },
  ];

  describe('initialAdminDashboardState', () => {
    it('should have zero active employees', () => {
      expect(initialAdminDashboardState.totalActiveEmployees).toBe(0);
    });

    it('should have zero employees on leave today', () => {
      expect(initialAdminDashboardState.employeesOnLeaveToday).toBe(0);
    });

    it('should not be loading', () => {
      expect(initialAdminDashboardState.isLoading).toBe(false);
    });

    it('should have no errors', () => {
      expect(initialAdminDashboardState.errors).toEqual([]);
    });
  });

  describe('setAdminDashboardData', () => {
    it('should set dashboard data and stop loading', () => {
      const state = setAdminDashboardData(
        initialAdminDashboardState,
        mockAdminData
      );
      expect(state.totalActiveEmployees).toBe(8);
      expect(state.employeesOnLeaveToday).toBe(2);
      expect(state.isLoading).toBe(false);
      expect(state.errors).toEqual([]);
    });
  });

  describe('setAdminDashboardLoading', () => {
    it('should set loading state', () => {
      const state = setAdminDashboardLoading(initialAdminDashboardState, true);
      expect(state.isLoading).toBe(true);
    });

    it('should unset loading state', () => {
      const state = setAdminDashboardLoading(
        setAdminDashboardLoading(initialAdminDashboardState, true),
        false
      );
      expect(state.isLoading).toBe(false);
    });
  });

  describe('setAdminDashboardError', () => {
    it('should set errors and stop loading', () => {
      const errors = [{ field: 'server', message: 'Failed to load dashboard' }];
      const state = setAdminDashboardError(
        setAdminDashboardLoading(initialAdminDashboardState, true),
        errors
      );
      expect(state.errors).toEqual(errors);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('isLeaveOnLeaveToday', () => {
    it('should return true when today is within leave range', () => {
      const request = mockLeaveRequests[0]; // Jan 10 - Jan 15
      // Use a date within the range
      expect(isLeaveOnLeaveToday(request, '2025-01-12')).toBe(true);
    });

    it('should return true when today equals start date', () => {
      const request = mockLeaveRequests[0]; // Jan 10 - Jan 15
      expect(isLeaveOnLeaveToday(request, '2025-01-10')).toBe(true);
    });

    it('should return true when today equals end date', () => {
      const request = mockLeaveRequests[0]; // Jan 10 - Jan 15
      expect(isLeaveOnLeaveToday(request, '2025-01-15')).toBe(true);
    });

    it('should return false when today is before start date', () => {
      const request = mockLeaveRequests[0]; // Jan 10 - Jan 15
      expect(isLeaveOnLeaveToday(request, '2025-01-09')).toBe(false);
    });

    it('should return false when today is after end date', () => {
      const request = mockLeaveRequests[0]; // Jan 10 - Jan 15
      expect(isLeaveOnLeaveToday(request, '2025-01-16')).toBe(false);
    });
  });

  describe('getEmployeesOnLeaveToday', () => {
    it('should filter approved leave requests covering today', () => {
      const onLeave = getEmployeesOnLeaveToday(mockLeaveRequests, '2025-01-12');
      expect(onLeave).toHaveLength(1);
      expect(onLeave[0].id).toBe(1);
    });

    it('should exclude non-approved requests', () => {
      const onLeave = getEmployeesOnLeaveToday(mockLeaveRequests, '2025-03-03');
      // Request 3 is PENDING, not APPROVED, so should be excluded
      expect(onLeave).toHaveLength(0);
    });

    it('should return empty array for no matching requests', () => {
      const onLeave = getEmployeesOnLeaveToday(mockLeaveRequests, '2025-06-10');
      expect(onLeave).toEqual([]);
    });
  });

  describe('adminDashboardMetrics', () => {
    it('should define all admin dashboard metrics', () => {
      expect(adminDashboardMetrics.length).toBe(2);
      expect(adminDashboardMetrics.map((m) => m.key)).toEqual([
        'totalActiveEmployees',
        'employeesOnLeaveToday',
      ]);
    });
  });

  describe('type guards', () => {
    describe('isAdminDashboardData', () => {
      it('should return true for valid admin dashboard data', () => {
        expect(isAdminDashboardData(mockAdminData)).toBe(true);
      });

      it('should return false for invalid data', () => {
        expect(isAdminDashboardData({ totalActiveEmployees: '8' })).toBe(false);
        expect(isAdminDashboardData(null)).toBe(false);
        expect(isAdminDashboardData(undefined)).toBe(false);
      });
    });

    describe('isManagerDashboardData', () => {
      const mockManagerData = {
        pendingLeaveRequests: [],
        totalDirectReports: 5,
      };

      it('should return true for valid manager dashboard data', () => {
        expect(isManagerDashboardData(mockManagerData)).toBe(true);
      });

      it('should return false for invalid data', () => {
        expect(isManagerDashboardData({ totalDirectReports: 5 })).toBe(false);
        expect(isManagerDashboardData(null)).toBe(false);
      });
    });

    describe('isEmployeeDashboardData', () => {
      const mockEmployeeData = {
        leaveBalances: [],
        recentLeaveRequests: [],
      };

      it('should return true for valid employee dashboard data', () => {
        expect(isEmployeeDashboardData(mockEmployeeData)).toBe(true);
      });

      it('should return false for invalid data', () => {
        expect(isEmployeeDashboardData({ leaveBalances: [] })).toBe(false);
        expect(isEmployeeDashboardData(null)).toBe(false);
      });
    });
  });
});
