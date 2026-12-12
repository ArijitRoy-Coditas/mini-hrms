# Spec: Mini HRMS (Employee & Leave Management)

## Goal
Build a simple web app for a small company (~50 employees) to replace spreadsheets and email for tracking employee records and leave requests. The app must support Admin (HR), Manager, and Employee roles with secure, role-based access to employee management and leave workflows.

## Users and scenarios
- **Admin (HR)**: Creates, edits, views, and deactivates employees; sees all employee data and dashboard metrics.
- **Manager**: An employee who manages direct reports; can approve or reject their leave requests and sees pending requests on their dashboard.
- **Employee**: Views their own profile, applies for leave, cancels pending requests, and sees their leave history and remaining balances.

## Functional behaviour
- Users log in with email and password; each has exactly one role: ADMIN, MANAGER, or EMPLOYEE.
- Admin manages employees: add, edit, view, deactivate (no hard delete), with fields: employee ID (auto-generated), full name, email (unique), phone, department, designation, date of joining, manager (another employee), and status (ACTIVE/INACTIVE). List supports search by name and filter by department.
- Leave management: three types—Casual (12/year), Sick (10/year), Earned (15/year). An employee applies with type, start date, end date, reason. Requests are rejected if: end date < start date, dates are in the past, insufficient balance, or overlap with existing pending/approved leave. Requests go to the employee’s manager as PENDING. Manager can APPROVE or REJECT (with required comment). Employee can CANCEL while PENDING. Balance is deducted only on approval. Leave days count calendar days; weekends/holidays are ignored.
- Dashboards: Employee sees remaining balance per leave type and recent requests; Manager sees pending requests from direct reports; Admin sees total active employees and employees on leave today.

## API / data changes
- REST APIs for login, employee CRUD (including deactivate), leave application, leave approval/rejection/cancellation, and dashboard data.
- Relational database with seeded data: 1 admin, 2 managers, 5 employees.
- Input validation with clear error messages; role-based access control to prevent employees from accessing other employees’ data.

## UI changes
- Login screen with email/password.
- Admin UI for employee management (list, search, filter, add/edit/deactivate).
- Employee UI for leave application, cancellation, and dashboard (balance + history).
- Manager UI for leave approval/rejection (with comment field) and dashboard (pending requests).
- Responsive design for phone and desktop.

## Rules that apply
- Leave validation rules: date order, future dates, balance check, overlap detection.
- Role-based access: employees can only access their own data; managers only their direct reports’ data.
- Leave balance deduction only upon approval.

## Out of scope
Payroll, attendance and punch-in, holiday calendar, half-day leave, email notifications, file uploads, multi-company support, and SSO.

## Assumptions
- The app uses a relational database (e.g., PostgreSQL, MySQL, SQLite).
- Login credentials are stored securely (e.g., hashed passwords).
- “Deactivate” means setting status to INACTIVE; no hard deletes.
- “Employees on leave today” means employees with approved leave covering the current calendar day.
- Leave requests are identified by employee-manager hierarchy (each employee has one manager).
- Calendar days are counted inclusively for leave duration (e.g., 3 days from Monday to Wednesday = 3 days).
- The app uses standard HTTP status codes (e.g., 403 for forbidden access).

## Clarifications
Answers to the factory's questions. They are final and override anything above that disagrees.

- Q1: What is the exact structure of the employee creation request body (e.g., required vs optional fields, field names, date format)? → **All fields except manager are required; date format is YYYY-MM-DD** (answered by a person)
- Q2: What HTTP status code should be returned for a successful leave approval or rejection (200, 204, or 201)? → **200 OK with updated leave object in body** (answered by a person)
- Q3: How should overlapping leave be detected: by checking if any date in the requested range matches any date in existing leave ranges, or by interval overlap logic? → **Interval overlap: requested start <= existing end AND requested end >= existing start** (answered by a person)
- Q4: What is the exact error message format for validation failures (e.g., single message vs array of errors, field-specific keys)? → **Array of field-specific error objects with field and message keys** (answered by a person)
