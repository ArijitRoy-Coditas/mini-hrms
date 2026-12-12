# Mini HRMS (Employee & Leave Management)

Background
A small company of about 50 employees tracks employee details and leave requests in spreadsheets and email. They want a simple web app that stores employee records and handles leave requests from start to finish.

Users / Roles

Admin (HR): manages employee records and sees everything.
Employee: views their own profile, applies for leave, and sees their leave history.
Manager: an employee who also approves or rejects leave for their direct reports.

Features

1. Login

Users log in with email and password.
Each user has exactly one role: ADMIN, MANAGER, or EMPLOYEE.

2. Employee Management (Admin only)

Add, edit, view, and deactivate an employee. No hard delete.
Employee fields: employee ID (auto-generated), full name, email (unique), phone, department, designation, date of joining, manager (another employee), and status (ACTIVE/INACTIVE).
List employees with search by name and filter by department.

3. Leave Management

There are three leave types: Casual (12/year), Sick (10/year), Earned (15/year).
An employee applies for leave with type, start date, end date, and reason.
The system rejects the request if:
the end date is before the start date
the dates are in the past
the employee doesn't have enough balance
it overlaps with an existing pending or approved leave
The request goes to the employee's manager with status PENDING.
The manager can APPROVE or REJECT it, and a comment is required when rejecting.
The employee can CANCEL a request while it is still PENDING.
The balance is deducted only on approval.
Leave days count calendar days. Weekends and holidays are ignored to keep it simple.

4. Dashboard

Employee: remaining balance per leave type, plus their recent requests.
Manager: pending requests from their team.
Admin: total active employees, plus employees on leave today.

Non-Functional Requirements

REST APIs with input validation and proper error messages.
Role-based access, so an employee cannot see another employee's data.
A relational database. Seed it with 1 admin, 2 managers, and 5 employees.
Unit tests for the leave rules: balance, overlap, and dates.
A README with setup and run steps.

Out of Scope (for v1)
Payroll, attendance and punch-in, holiday calendar, half-day leave, email notifications, file uploads, multi-company support, and SSO.

Acceptance Criteria

Admin creates an employee, and that employee can log in.
An employee applies for 3 days of Casual leave, and the manager sees it as pending.
The manager approves it, and the employee's Casual balance goes from 12 to 9.
Applying for leave beyond the remaining balance fails with a clear error.
Applying for dates that overlap an approved leave fails.
An employee calling another employee's profile API gets a 403.
A rejected leave shows the manager's comment to the employee.

---
source: file
source_ref: /tmp/claude-1000/s/447017246487/scratchpad/hrms.md
received_at: 2026-12-12T07:02:54.975028+00:00
---
