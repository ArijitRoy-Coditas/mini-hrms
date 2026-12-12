# Summary — 20261212-123251-mini-hrms-em-9335

## Outcome
Ended as failed; see Open issues.

## What was built
- ❌ AC-1: An admin can create a new employee with valid details, and the employee can log in with their email and password
- ❌ AC-2: An employee can apply for 3 days of Casual leave, and the manager sees it as pending in their dashboard
- ❌ AC-3: When a manager approves a leave request, the employee's Casual leave balance decreases from 12 to 9
- ❌ AC-4: Applying for leave beyond the remaining balance fails with a clear error message
- ❌ AC-5: Applying for leave with dates that overlap an approved leave fails with a clear error
- ❌ AC-6: An employee calling another employee's profile API receives a 403 Forbidden response
- ❌ AC-7: A rejected leave shows the manager's comment to the employee in the leave details
- ❌ AC-8: An employee can cancel a pending leave request, and the request status updates to CANCELLED
- ❌ AC-9: An admin can deactivate an employee, and the employee's status changes to INACTIVE without hard deletion
- ❌ AC-10: The leave application API rejects requests where the end date is before the start date
- ❌ AC-11: The leave application API rejects requests with dates in the past
- ❌ AC-12: The leave application API rejects requests that overlap with an existing pending or approved leave
- ❌ AC-13: The employee dashboard shows remaining balance per leave type
- ❌ AC-14: The manager dashboard shows pending leave requests from their direct reports
- ❌ AC-15: The admin dashboard shows total active employees and employees on leave today
- ❌ AC-16: The employee list API supports search by name and filter by department
- ❌ AC-17: The leave application API requires a reason field and rejects empty or blank reasons
- ❌ AC-18: The manager rejection API requires a comment and rejects rejections without a comment

## Tests
- baseline: 0 passing; final: 0 of 0 passing
- hidden tests: 0 of 0 (M5 adds hidden tests)

## QA verification (black-box, pass 1)
- QA did not finish: repeated the same tool call or result 4 times; stopped the job
- evidence: qa/qa-1.json (1 recorded actions)

## Commits and PR link
- commits on the run branch: 0
- one commit per completed task: none
- PR: none (local run)

## Tokens, cost, minutes (per role)
- analyst: 11758 in / 2978 out, $0.00
- builder: 1639239 in / 15587 out, $0.00
- planner: 9439 in / 1624 out, $0.00
- qa: 31702 in / 397 out, $0.00
- reviewer: 114455 in / 1210 out, $0.00
- total: 1520808 in / 15737 out, $0.00, 56.4 min

## Decisions and assumptions
- [12:32] mapper: wrote the empty-project repo map without calling the model — because the repo tracks no files except README.md
- [12:36] analyst: The app uses standard HTTP status codes (e.g., 400 for validation errors, 403 for forbidden access). — because the ticket left it open (assumption)
- [12:36] analyst: Leave duration is calculated inclusively (e.g., 3 days from Monday to Wednesday = 3 days). — because the ticket left it open (assumption)
- [12:36] analyst: Employees can only see their own profile and leave data; managers can see their direct reports' data. — because the ticket left it open (assumption)
- [12:36] analyst: The database is relational (e.g., PostgreSQL, MySQL, SQLite) and seeded with initial roles and users. — because the ticket left it open (assumption)
- [12:36] analyst: The app supports role-based access control at the API level, preventing unauthorized data access. — because the ticket left it open (assumption)
- [12:36] analyst: answered 'What is the exact structure of the employee creation request body (e.g., required vs optional fields, field names, date format)?' with 'All fields except manager are required; date format is YYYY-MM-DD' (operator) — because a human was asked
- [12:36] analyst: answered 'What HTTP status code should be returned for a successful leave approval or rejection (200, 204, or 201)?' with '200 OK with updated leave object in body' (operator) — because a human was asked
- [12:36] analyst: answered 'How should overlapping leave be detected: by checking if any date in the requested range matches any date in existing leave ranges, or by interval overlap logic?' with 'Interval overlap: requested start <= existing end AND requested end >= existing start' (operator) — because a human was asked
- [12:36] analyst: answered 'What is the exact error message format for validation failures (e.g., single message vs array of errors, field-specific keys)?' with 'Array of field-specific error objects with field and message keys' (operator) — because a human was asked
- [12:36] tester: no up-front hidden tests — because qa.hidden_tests is off; the QA agent checks the finished app
- [13:29] build/T1: task failed after 4 builder run(s); its work is kept on branch factory/20261212-123251-mini-hrms-em-9335-T1 in /home/coditas/Documents/Token_Burner_Software_Factory/.factory/contest/workspace/20261212-123251-mini-hrms-em-9335/repo — because last problem after 4 builder run(s): Your previous run did not finish. Make the change and call finish.
- [13:29] qa: QA pass 1: None of None criteria passed — because repeated the same tool call or result 4 times; stopped the job
- [13:29] orchestrator: run failed — because final gate failed (qa): QA found criteria not met by the running app:
QA did not finish: repeated the same tool call or result 4 times; stopped the job [no bug left for the developer: QA did not give verdicts]

## Open issues
- final gate failed (qa): QA found criteria not met by the running app:
QA did not finish: repeated the same tool call or result 4 times; stopped the job [no bug left for the developer: QA did not give verdicts]
- task T1 failed: Set up project skeleton, shared types, and database schema
- task T2 skipped (a dependency failed): Implement authentication and role-based access control
- task T3 skipped (a dependency failed): Implement employee CRUD with deactivate functionality
- task T4 skipped (a dependency failed): Implement leave balance and validation logic
- task T5 skipped (a dependency failed): Implement leave approval/rejection workflow
- task T6 skipped (a dependency failed): Implement leave cancellation and employee dashboard
- task T7 skipped (a dependency failed): Implement manager dashboard and leave request list
- task T8 skipped (a dependency failed): Implement admin dashboard and employee on leave tracking
- task T9 skipped (a dependency failed): Seed database with initial users and test data
- task T10 skipped (a dependency failed): Create UI components for login, employee management, and leave workflows
- task T11 skipped (a dependency failed): Implement dashboard UI components for all roles
- task T12 skipped (a dependency failed): Run full test suite and verify all acceptance criteria
