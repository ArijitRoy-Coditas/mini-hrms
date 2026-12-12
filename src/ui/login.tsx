// Login UI component - Login form with email/password fields and validation
// This module defines the login form structure, validation rules, and state management.

export type LoginFormData = {
  email: string;
  password: string;
};

export type LoginFieldError = {
  field: 'email' | 'password' | 'server';
  message: string;
};

export type LoginState = {
  formData: LoginFormData;
  errors: LoginFieldError[];
  isLoading: boolean;
  isAuthenticated: boolean;
  token: string | null;
  user: { id: number; email: string; role: string } | null;
};

// Initial login state
export const initialLoginState: LoginState = {
  formData: { email: '', password: '' },
  errors: [],
  isLoading: false,
  isAuthenticated: false,
  token: null,
  user: null,
};

// Validate login form input
// Returns array of field-specific error objects
export function validateLoginForm(formData: LoginFormData): LoginFieldError[] {
  const errors: LoginFieldError[] = [];

  if (!formData.email || typeof formData.email !== 'string' || formData.email.trim() === '') {
    errors.push({ field: 'email', message: 'Email is required' });
  }

  if (!formData.password || typeof formData.password !== 'string' || formData.password.trim() === '') {
    errors.push({ field: 'password', message: 'Password is required' });
  }

  return errors;
}

// Update a single field in the login form
export function updateLoginField(
  state: LoginState,
  field: 'email' | 'password',
  value: string
): LoginState {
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

// Set login loading state
export function setLoginLoading(state: LoginState, isLoading: boolean): LoginState {
  return {
    ...state,
    isLoading,
  };
}

// Set login error
export function setLoginError(state: LoginState, errors: LoginFieldError[]): LoginState {
  return {
    ...state,
    errors,
    isLoading: false,
  };
}

// Set login success
export function setLoginSuccess(
  state: LoginState,
  token: string,
  user: { id: number; email: string; role: string }
): LoginState {
  return {
    ...state,
    isLoading: false,
    isAuthenticated: true,
    token,
    user,
    errors: [],
  };
}

// Logout - reset to initial state
export function logout(): LoginState {
  return { ...initialLoginState };
}

// Login form field configuration for rendering
export const loginFields = [
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    placeholder: 'Enter your email',
    required: true,
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    placeholder: 'Enter your password',
    required: true,
  },
];

// Login form submit handler type
export type LoginSubmitHandler = (data: LoginFormData) => Promise<void>;

// Login component props
export interface LoginComponentProps {
  onSubmit: LoginSubmitHandler;
  onLoginSuccess?: (user: { id: number; email: string; role: string }) => void;
  initialState?: Partial<LoginState>;
}
