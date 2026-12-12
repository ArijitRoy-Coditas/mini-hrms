// Employee management UI component - Employee list with search/filter, add/edit/deactivate
// This module defines the employee management form structure, validation rules, and state management.

import { Employee, EmployeeStatus, CreateEmployeeRequest, UpdateEmployeeRequest } from '../types';

export type EmployeeFormData = {
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  dateOfJoining: string;
  managerId: number | null;
  status: EmployeeStatus;
};

export type EmployeeFieldError = {
  field: string;
  message: string;
};

export type EmployeeListState = {
  employees: Employee[];
  filteredEmployees: Employee[];
  searchTerm: string;
  departmentFilter: string;
  selectedEmployee: Employee | null;
  isLoading: boolean;
  errors: EmployeeFieldError[];
  showAddForm: boolean;
  showEditForm: boolean;
  formMode: 'add' | 'edit';
  formData: EmployeeFormData;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

// Available departments for filter dropdown
export const DEPARTMENTS = ['HR', 'Engineering', 'Sales', 'Marketing', 'Finance', 'Operations'];

// Initial employee list state
export const initialEmployeeListState: EmployeeListState = {
  employees: [],
  filteredEmployees: [],
  searchTerm: '',
  departmentFilter: '',
  selectedEmployee: null,
  isLoading: false,
  errors: [],
  showAddForm: false,
  showEditForm: false,
  formMode: 'add',
  formData: {
    fullName: '',
    email: '',
    phone: '',
    department: '',
    designation: '',
    dateOfJoining: '',
    managerId: null,
    status: 'ACTIVE',
  },
  pagination: {
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 0,
  },
};

// Validate employee creation input
// Returns array of field-specific error objects
export function validateEmployeeForm(
  formData: EmployeeFormData,
  _mode: 'add' | 'edit' = 'add'
): EmployeeFieldError[] {
  const errors: EmployeeFieldError[] = [];

  if (!formData.fullName || typeof formData.fullName !== 'string' || formData.fullName.trim() === '') {
    errors.push({ field: 'fullName', message: 'Full name is required' });
  }

  if (!formData.email || typeof formData.email !== 'string' || formData.email.trim() === '') {
    errors.push({ field: 'email', message: 'Email is required' });
  }

  if (!formData.phone || typeof formData.phone !== 'string' || formData.phone.trim() === '') {
    errors.push({ field: 'phone', message: 'Phone is required' });
  }

  if (!formData.department || typeof formData.department !== 'string' || formData.department.trim() === '') {
    errors.push({ field: 'department', message: 'Department is required' });
  }

  if (!formData.designation || typeof formData.designation !== 'string' || formData.designation.trim() === '') {
    errors.push({ field: 'designation', message: 'Designation is required' });
  }

  if (!formData.dateOfJoining || typeof formData.dateOfJoining !== 'string') {
    errors.push({ field: 'dateOfJoining', message: 'Date of joining is required (YYYY-MM-DD)' });
  } else {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(formData.dateOfJoining)) {
      errors.push({ field: 'dateOfJoining', message: 'Date of joining must be in YYYY-MM-DD format' });
    }
  }

  return errors;
}

// Filter employees by search term and department
export function filterEmployees(
  employees: Employee[],
  searchTerm: string,
  departmentFilter: string
): Employee[] {
  return employees.filter((emp) => {
    const matchesSearch =
      searchTerm === '' ||
      emp.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDepartment =
      departmentFilter === '' || emp.department === departmentFilter;

    return matchesSearch && matchesDepartment;
  });
}

// Update search term
export function setSearchTerm(state: EmployeeListState, searchTerm: string): EmployeeListState {
  return {
    ...state,
    searchTerm,
    filteredEmployees: filterEmployees(state.employees, searchTerm, state.departmentFilter),
  };
}

// Update department filter
export function setDepartmentFilter(
  state: EmployeeListState,
  departmentFilter: string
): EmployeeListState {
  return {
    ...state,
    departmentFilter,
    filteredEmployees: filterEmployees(state.employees, state.searchTerm, departmentFilter),
  };
}

// Update a single field in the employee form
export function updateEmployeeField(
  state: EmployeeListState,
  field: keyof EmployeeFormData,
  value: string | number | null
): EmployeeListState {
  return {
    ...state,
    formData: {
      ...state.formData,
      [field]: value,
    },
    // Clear errors for this field when user starts typing
    errors: state.errors.filter((e) => e.field !== field),
  };
}

// Set employee list loading state
export function setEmployeeLoading(state: EmployeeListState, isLoading: boolean): EmployeeListState {
  return {
    ...state,
    isLoading,
  };
}

// Set employee list error
export function setEmployeeError(
  state: EmployeeListState,
  errors: EmployeeFieldError[]
): EmployeeListState {
  return {
    ...state,
    errors,
    isLoading: false,
  };
}

// Set employees list
export function setEmployees(
  state: EmployeeListState,
  employees: Employee[],
  pagination: { page: number; pageSize: number; total: number; totalPages: number }
): EmployeeListState {
  return {
    ...state,
    employees,
    filteredEmployees: filterEmployees(employees, state.searchTerm, state.departmentFilter),
    pagination,
    isLoading: false,
    errors: [],
  };
}

// Select an employee for viewing/editing
export function selectEmployee(
  state: EmployeeListState,
  employee: Employee | null
): EmployeeListState {
  return {
    ...state,
    selectedEmployee: employee,
    errors: [],
  };
}

// Open add employee form
export function openAddForm(state: EmployeeListState): EmployeeListState {
  return {
    ...state,
    showAddForm: true,
    showEditForm: false,
    formMode: 'add',
    formData: {
      fullName: '',
      email: '',
      phone: '',
      department: '',
      designation: '',
      dateOfJoining: '',
      managerId: null,
      status: 'ACTIVE',
    },
    errors: [],
  };
}

// Open edit employee form
export function openEditForm(
  state: EmployeeListState,
  employee: Employee
): EmployeeListState {
  return {
    ...state,
    showEditForm: true,
    showAddForm: false,
    formMode: 'edit',
    formData: {
      fullName: employee.fullName,
      email: employee.email,
      phone: employee.phone,
      department: employee.department,
      designation: employee.designation,
      dateOfJoining: employee.dateOfJoining,
      managerId: employee.managerId,
      status: employee.status,
    },
    selectedEmployee: employee,
    errors: [],
  };
}

// Close forms
export function closeForms(state: EmployeeListState): EmployeeListState {
  return {
    ...state,
    showAddForm: false,
    showEditForm: false,
    formMode: 'add',
    errors: [],
  };
}

// Convert form data to create employee request
export function toCreateEmployeeRequest(formData: EmployeeFormData): CreateEmployeeRequest {
  return {
    fullName: formData.fullName.trim(),
    email: formData.email.trim(),
    phone: formData.phone.trim(),
    department: formData.department.trim(),
    designation: formData.designation.trim(),
    dateOfJoining: formData.dateOfJoining,
    managerId: formData.managerId,
    status: formData.status,
  };
}

// Convert form data to update employee request
export function toUpdateEmployeeRequest(formData: EmployeeFormData): UpdateEmployeeRequest {
  const request: UpdateEmployeeRequest = {};

  if (formData.fullName) request.fullName = formData.fullName.trim();
  if (formData.email) request.email = formData.email.trim();
  if (formData.phone) request.phone = formData.phone.trim();
  if (formData.department) request.department = formData.department.trim();
  if (formData.designation) request.designation = formData.designation.trim();
  if (formData.dateOfJoining) request.dateOfJoining = formData.dateOfJoining;
  if (formData.managerId !== undefined) request.managerId = formData.managerId;
  if (formData.status) request.status = formData.status;

  return request;
}

// Employee form field configuration for rendering
export const employeeFields = [
  { name: 'fullName', label: 'Full Name', type: 'text', placeholder: 'Enter full name', required: true },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'Enter email', required: true },
  { name: 'phone', label: 'Phone', type: 'tel', placeholder: 'Enter phone number', required: true },
  { name: 'department', label: 'Department', type: 'text', placeholder: 'Enter department', required: true },
  { name: 'designation', label: 'Designation', type: 'text', placeholder: 'Enter designation', required: true },
  { name: 'dateOfJoining', label: 'Date of Joining', type: 'date', placeholder: 'YYYY-MM-DD', required: true },
  { name: 'managerId', label: 'Manager ID', type: 'number', placeholder: 'Optional manager ID', required: false },
  { name: 'status', label: 'Status', type: 'select', placeholder: 'Select status', required: true, options: ['ACTIVE', 'INACTIVE'] },
];

// Employee list column configuration
export const employeeColumns = [
  { key: 'fullName', label: 'Full Name' },
  { key: 'email', label: 'Email' },
  { key: 'department', label: 'Department' },
  { key: 'designation', label: 'Designation' },
  { key: 'status', label: 'Status' },
];
