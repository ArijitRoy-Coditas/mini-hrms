// Leave management UI component - Leave application, approval/rejection forms
// This module defines the leave form structure, validation rules, and state management.

import { LeaveType, LeaveStatus, LeaveBalance, LeaveRequest } from '../types';

export type LeaveApplicationFormData = {
  type: LeaveType | '';
  startDate: string;
  endDate: string;
  reason: string;
};

export type LeaveActionFormData = {
  comment: string;
};

export type LeaveFieldError = {
  field: string;
  message: string;
};

export type LeaveState = {
  // Application state
  applicationForm: LeaveApplicationFormData;
  applicationErrors: LeaveFieldError[];
  isApplying: boolean;
  // Action (approve/reject) state
  actionForm: LeaveActionFormData;
  actionErrors: LeaveFieldError[];
  isActing: boolean;
  // Leave balances
  balances: LeaveBalance[];
  isLoadingBalances: boolean;
  // Leave requests
  requests: LeaveRequest[];
  pendingRequests: LeaveRequest[];
  isLoadingRequests: boolean;
  // Selected request for action
  selectedRequest: LeaveRequest | null;
  showActionModal: boolean;
  actionMode: 'approve' | 'reject' | null;
};

// Initial leave state
export const initialLeaveState: LeaveState = {
  applicationForm: {
    type: '',
    startDate: '',
    endDate: '',
    reason: '',
  },
  applicationErrors: [],
  isApplying: false,
  actionForm: {
    comment: '',
  },
  actionErrors: [],
  isActing: false,
  balances: [],
  isLoadingBalances: false,
  requests: [],
  pendingRequests: [],
  isLoadingRequests: false,
  selectedRequest: null,
  showActionModal: false,
  actionMode: null,
};

// Leave types with display labels and annual totals
export const LEAVE_TYPES: Array<{
  value: LeaveType;
  label: string;
  annualTotal: number;
}> = [
  { value: 'CASUAL', label: 'Casual Leave', annualTotal: 12 },
  { value: 'SICK', label: 'Sick Leave', annualTotal: 10 },
  { value: 'EARNED', label: 'Earned Leave', annualTotal: 15 },
];

// Validate leave application input
// Returns array of field-specific error objects
export function validateLeaveApplicationForm(
  formData: LeaveApplicationFormData
): LeaveFieldError[] {
  const errors: LeaveFieldError[] = [];

  // Validate type
  if (!formData.type || !['CASUAL', 'SICK', 'EARNED'].includes(formData.type)) {
    errors.push({
      field: 'type',
      message: 'Leave type is required and must be CASUAL, SICK, or EARNED',
    });
  }

  // Validate start date
  if (!formData.startDate || typeof formData.startDate !== 'string') {
    errors.push({ field: 'startDate', message: 'Start date is required (YYYY-MM-DD)' });
  } else {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(formData.startDate)) {
      errors.push({ field: 'startDate', message: 'Start date must be in YYYY-MM-DD format' });
    }
  }

  // Validate end date
  if (!formData.endDate || typeof formData.endDate !== 'string') {
    errors.push({ field: 'endDate', message: 'End date is required (YYYY-MM-DD)' });
  } else {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(formData.endDate)) {
      errors.push({ field: 'endDate', message: 'End date must be in YYYY-MM-DD format' });
    }
  }

  // Validate reason
  if (!formData.reason || typeof formData.reason !== 'string' || formData.reason.trim() === '') {
    errors.push({ field: 'reason', message: 'Reason is required' });
  }

  // If we have valid dates, check date order and future dates
  if (
    formData.startDate &&
    typeof formData.startDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(formData.startDate) &&
    formData.endDate &&
    typeof formData.endDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(formData.endDate)
  ) {
    const start = new Date(formData.startDate + 'T00:00:00');
    const end = new Date(formData.endDate + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Date order: end date must not be before start date
    if (end < start) {
      errors.push({
        field: 'endDate',
        message: 'End date must be on or after start date',
      });
    }

    // Future dates: start date must not be in the past
    if (start < today) {
      errors.push({
        field: 'startDate',
        message: 'Start date must be today or a future date',
      });
    }
  }

  return errors;
}

// Validate leave action (approve/reject) form
export function validateLeaveActionForm(
  formData: LeaveActionFormData,
  mode: 'approve' | 'reject'
): LeaveFieldError[] {
  const errors: LeaveFieldError[] = [];

  // Comment is required for rejection
  if (mode === 'reject') {
    if (!formData.comment || typeof formData.comment !== 'string' || formData.comment.trim() === '') {
      errors.push({ field: 'comment', message: 'Comment is required for rejection' });
    }
  }

  return errors;
}

// Calculate calendar days inclusive between two dates (YYYY-MM-DD)
export function calculateLeaveDays(startDate: string, endDate: string): number {
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays + 1; // inclusive count
}

// Check if leave dates overlap with existing requests
export function hasOverlap(
  startDate: string,
  endDate: string,
  existingRequests: LeaveRequest[]
): boolean {
  const requestedStart = new Date(startDate + 'T00:00:00');
  const requestedEnd = new Date(endDate + 'T00:00:00');

  return existingRequests.some((req) => {
    const existingStart = new Date(req.startDate + 'T00:00:00');
    const existingEnd = new Date(req.endDate + 'T00:00:00');
    // Interval overlap: requested start <= existing end AND requested end >= existing start
    return requestedStart <= existingEnd && requestedEnd >= existingStart;
  });
}

// Check if requested days exceed available balance
export function getBalanceError(
  type: LeaveType,
  daysRequested: number,
  balances: LeaveBalance[]
): LeaveFieldError | null {
  const balance = balances.find((b) => b.type === type);
  if (!balance) {
    return {
      field: 'type',
      message: `No leave balance found for ${type} leave type`,
    };
  }

  if (daysRequested > balance.remaining) {
    return {
      field: 'balance',
      message: `Insufficient ${type} leave balance. Requested: ${daysRequested} day(s), Available: ${balance.remaining} day(s)`,
    };
  }

  return null;
}

// Update a single field in the leave application form
export function updateLeaveApplicationField(
  state: LeaveState,
  field: keyof LeaveApplicationFormData,
  value: string
): LeaveState {
  return {
    ...state,
    applicationForm: {
      ...state.applicationForm,
      [field]: value,
    },
    // Clear errors for this field when user starts typing
    applicationErrors: state.applicationErrors.filter((e) => e.field !== field),
  };
}

// Update a single field in the leave action form
export function updateLeaveActionField(
  state: LeaveState,
  field: keyof LeaveActionFormData,
  value: string
): LeaveState {
  return {
    ...state,
    actionForm: {
      ...state.actionForm,
      [field]: value,
    },
    // Clear errors for this field when user starts typing
    actionErrors: state.actionErrors.filter((e) => e.field !== field),
  };
}

// Set leave application loading state
export function setLeaveApplying(state: LeaveState, isApplying: boolean): LeaveState {
  return {
    ...state,
    isApplying,
  };
}

// Set leave application error
export function setLeaveApplicationError(
  state: LeaveState,
  errors: LeaveFieldError[]
): LeaveState {
  return {
    ...state,
    applicationErrors: errors,
    isApplying: false,
  };
}

// Set leave balances
export function setLeaveBalances(
  state: LeaveState,
  balances: LeaveBalance[]
): LeaveState {
  return {
    ...state,
    balances,
    isLoadingBalances: false,
  };
}

// Set leave requests
export function setLeaveRequests(
  state: LeaveState,
  requests: LeaveRequest[]
): LeaveState {
  return {
    ...state,
    requests,
    pendingRequests: requests.filter((r) => r.status === 'PENDING'),
    isLoadingRequests: false,
  };
}

// Set leave loading state
export function setLeaveLoading(state: LeaveState, isLoading: boolean): LeaveState {
  return {
    ...state,
    isLoadingBalances: isLoading,
    isLoadingRequests: isLoading,
  };
}

// Select a leave request for action
export function selectLeaveRequest(
  state: LeaveState,
  request: LeaveRequest | null,
  mode: 'approve' | 'reject' | null = null
): LeaveState {
  return {
    ...state,
    selectedRequest: request,
    showActionModal: request !== null,
    actionMode: mode,
    actionErrors: [],
    actionForm: { comment: '' },
  };
}

// Close action modal
export function closeActionModal(state: LeaveState): LeaveState {
  return {
    ...state,
    showActionModal: false,
    selectedRequest: null,
    actionMode: null,
    actionErrors: [],
    actionForm: { comment: '' },
  };
}

// Set leave action loading state
export function setLeaveActing(state: LeaveState, isActing: boolean): LeaveState {
  return {
    ...state,
    isActing,
  };
}

// Set leave action error
export function setLeaveActionError(
  state: LeaveState,
  errors: LeaveFieldError[]
): LeaveState {
  return {
    ...state,
    actionErrors: errors,
    isActing: false,
  };
}

// Leave application form field configuration for rendering
export const leaveApplicationFields = [
  {
    name: 'type',
    label: 'Leave Type',
    type: 'select',
    placeholder: 'Select leave type',
    required: true,
    options: LEAVE_TYPES.map((t) => ({ value: t.value, label: t.label })),
  },
  {
    name: 'startDate',
    label: 'Start Date',
    type: 'date',
    placeholder: 'YYYY-MM-DD',
    required: true,
  },
  {
    name: 'endDate',
    label: 'End Date',
    type: 'date',
    placeholder: 'YYYY-MM-DD',
    required: true,
  },
  {
    name: 'reason',
    label: 'Reason',
    type: 'textarea',
    placeholder: 'Enter reason for leave',
    required: true,
  },
];

// Leave action form field configuration
export const leaveActionFields = [
  {
    name: 'comment',
    label: 'Comment',
    type: 'textarea',
    placeholder: 'Add a comment (required for rejection)',
    required: false,
  },
];

// Leave request status display configuration
export const LEAVE_STATUS_CONFIG: Record<LeaveStatus, { label: string; color: string }> = {
  PENDING: { label: 'Pending', color: '#f59e0b' },
  APPROVED: { label: 'Approved', color: '#10b981' },
  REJECTED: { label: 'Rejected', color: '#ef4444' },
  CANCELLED: { label: 'Cancelled', color: '#6b7280' },
};

// Leave request list column configuration
export const leaveRequestColumns = [
  { key: 'type', label: 'Leave Type' },
  { key: 'startDate', label: 'Start Date' },
  { key: 'endDate', label: 'End Date' },
  { key: 'status', label: 'Status' },
  { key: 'reason', label: 'Reason' },
];

// Leave balance display configuration
export const leaveBalanceColumns = [
  { key: 'type', label: 'Leave Type' },
  { key: 'total', label: 'Total' },
  { key: 'used', label: 'Used' },
  { key: 'remaining', label: 'Remaining' },
];
