# TaskFlow — Phase-Wise Build Prompts

Use these prompts **one at a time**, in order. Each phase assumes the previous ones are done and working. After each phase: build → run → verify → then move to next prompt.

**Baked-in decisions** (so you don't have to repeat them every time):
- Angular: standalone components, functional guards/interceptors (no NgModules)
- JWT storage: `localStorage` + HTTP interceptor attaches token
- Password hashing: `Microsoft.AspNetCore.Identity.PasswordHasher<T>` (not custom crypto)
- DB: SQL Server LocalDB for dev (mention SQLite as fallback if LocalDB unavailable)
- Enums stored as strings in DB via `HasConversion<string>()`
- Dashboard chart: plain CSS bar breakdown, no charting library
- Pagination default: 10 records/page
- Global exception middleware returns RFC7807 `ProblemDetails`
- CORS: allow `http://localhost:4200` only, in dev

---

## PHASE 1 — Project Structure & Backend Setup

Create the root folder structure for "TaskFlow":
```
TaskFlow/
├── frontend/
├── backend/
├── database/
└── README.md
```
Inside `backend/`, scaffold a new ASP.NET Core Web API project (`TaskFlow.Api`) targeting the latest stable .NET LTS. Set up the folder structure: `Controllers/, Services/, Interfaces/, DTOs/, Models/, Data/, Middleware/, Migrations/`. Configure `Program.cs` with: Swagger/OpenAPI (with JWT auth button enabled), CORS policy allowing `http://localhost:4200`, controllers, and a placeholder `WeatherForecast`-free clean starting point. Add `appsettings.Development.json` with placeholders for `ConnectionStrings:DefaultConnection` and `Jwt:Secret/Issuer/Audience/ExpiryMinutes` (do not commit real secrets — use user-secrets or clearly marked dev placeholders). Confirm the project builds and runs, and Swagger UI loads at `/swagger`.

---

## PHASE 2 — Database Entities & EF Core Configuration

Install `Microsoft.EntityFrameworkCore.SqlServer` and `Microsoft.EntityFrameworkCore.Design`. Create entity classes in `Models/`: `User, Employee, Department, TaskItem, TaskActivity`, matching this schema:
- **Users**: Id, Username, PasswordHash, Role (enum: ADMIN/EMPLOYEE, stored as string), EmployeeId (nullable FK), CreatedAt
- **Departments**: Id, Name
- **Employees**: Id, Name, Email, Phone, DepartmentId (FK), Designation, JoiningDate, IsActive, CreatedAt
- **Tasks**: Id, Title, Description, Priority (enum: LOW/MEDIUM/HIGH/CRITICAL, string), Status (enum: PENDING/IN_PROGRESS/COMPLETED, string), DueDate, AssignedTo (FK→Employee), CreatedBy (FK→User), CreatedAt, UpdatedAt
- **TaskActivities**: Id, TaskId (FK), Action (string), PerformedBy (FK→User), Timestamp

Create `AppDbContext` in `Data/` with `DbSet<T>` for each entity, and configure relationships in `OnModelCreating`: Department 1→Many Employees, Employee 1→Many Tasks, User 1→1 Employee (optional), Task 1→Many TaskActivities. Use `HasConversion<string>()` for all enum properties. Add indexes on `Tasks.Status`, `Tasks.DueDate`, and `Employees.Email` (unique). Register `AppDbContext` in `Program.cs` with the connection string from config.

---

## PHASE 3 — Migrations & Seed Data

Add the initial EF Core migration (`dotnet ef migrations add InitialCreate`) and apply it (`dotnet ef database update`) to create `TaskFlowDb`. Then create a `DbSeeder` class that runs on startup (only if DB is empty) and inserts:
- 4 departments: IT, HR, Finance, Operations
- 5 employees spread across departments, realistic names/emails, `IsActive = true`
- 1 admin user: username `admin`, password `Admin@123`, hashed via `PasswordHasher<User>` — Role = ADMIN, no linked Employee
- 1 employee-role user linked to one of the seeded employees (for testing employee login), password `Employee@123`
- 8–10 tasks with a realistic mix of priorities/statuses, some with due dates in the past (to test overdue logic) and assigned across the 5 employees
- A few `TaskActivity` rows for the seeded tasks ("Admin created this task", etc.)

Clearly comment in the seeder that these are **development-only credentials**. Verify by inspecting the DB (SSMS or `dotnet ef` query) that all tables are populated correctly.

---

## PHASE 4 — Employee CRUD APIs

Create DTOs: `EmployeeDto, CreateEmployeeDto, UpdateEmployeeDto`. Create `IEmployeeService` / `EmployeeService` in `Services/` with methods: `GetAllAsync(search?, department?, status?)`, `GetByIdAsync(id)`, `CreateAsync(dto)`, `UpdateAsync(id, dto)`, `DeleteAsync(id)`. Use LINQ for filtering/searching (name/email contains, department equals, active/inactive). Create `EmployeesController` with the 5 REST endpoints (`GET /api/employees`, `GET /api/employees/{id}`, `POST`, `PUT /api/employees/{id}`, `DELETE /api/employees/{id}`), returning correct status codes (200/201/204/404/409 for duplicate email). Add server-side validation via `[Required]`/`FluentValidation`-style attributes or manual checks in the service. Test all 5 endpoints via Swagger with real data before moving on.

---

## PHASE 5 — Task CRUD APIs

Create DTOs: `TaskDto, CreateTaskDto, UpdateTaskDto`. Create `ITaskService` / `TaskService` with: `GetAllAsync(search?, status?, priority?, assignedTo?, dueDate?)`, `GetByIdAsync(id)`, `CreateAsync(dto, createdByUserId)`, `UpdateAsync(id, dto)`, `DeleteAsync(id)`, `UpdateStatusAsync(id, newStatus, performedByUserId)`. Compute `IsOverdue` in the DTO mapping (`DueDate < DateTime.UtcNow.Date && Status != COMPLETED`). Create `TasksController` with all 6 endpoints including `PATCH /api/tasks/{id}/status`. On create, update, and status-change, write a `TaskActivity` row (this wires into Phase 7 fully, but stub the activity insert now). Test all endpoints via Swagger, including overdue tasks showing correctly.

---

## PHASE 6 — Dashboard API

Create `DashboardSummaryDto` with fields: TotalEmployees, TotalTasks, PendingTasks, InProgressTasks, CompletedTasks, OverdueTasks, RecentTasks (list, top 5 by CreatedAt desc), RecentActivity (list, top 5 by Timestamp desc). Create `IDashboardService`/`DashboardService` with a method that accepts the current user's role + employeeId, and returns **global** stats for ADMIN or **personal** stats (filtered by `AssignedTo == employeeId`) for EMPLOYEE. Create `DashboardController` with `GET /api/dashboard/summary`, protected by `[Authorize]` (role check happens inside the service based on claims). Test with both an admin-shaped and employee-shaped request payload (auth comes in Phase 8, so temporarily test by hardcoding a user context or stubbing auth).

---

## PHASE 7 — Task Activity API

Create `TaskActivityDto`. Create `ITaskActivityService`/`TaskActivityService` with `GetByTaskIdAsync(taskId)` returning activities ordered by Timestamp ascending (oldest first, for timeline display), each populated with the performing user's username. Create the endpoint `GET /api/tasks/{taskId}/activities` inside `TasksController`. Go back to `TaskService` from Phase 5 and make sure activity records are actually being written for: task creation, assignment change, and status change (three distinct action strings, e.g. `"Created task"`, `"Reassigned to {employee}"`, `"Changed status to {status}"`). Verify via Swagger that creating and updating a task produces the correct activity trail.

---

## PHASE 8 — JWT Authentication

Install `Microsoft.AspNetCore.Authentication.JwtBearer`. Create `LoginRequestDto`, `LoginResponseDto` (token, expiresAt, user info). Create `IAuthService`/`AuthService` with `LoginAsync(username, password)`: look up user, verify password via `PasswordHasher<User>.VerifyHashedPassword`, generate a JWT containing claims `UserId, Username, Role`, signed with the secret from config, expiring per `Jwt:ExpiryMinutes`. Add `GET /api/auth/me` returning the current user's info from claims. Configure JWT Bearer authentication in `Program.cs` (issuer/audience/key validation). Create `AuthController` with `POST /api/auth/login` and `GET /api/auth/me`. Test login with seeded admin and employee credentials via Swagger, confirm token is returned and `/me` works when the token is pasted into Swagger's Authorize button.

---

## PHASE 9 — Role-Based Authorization

Add `[Authorize]` to all controllers by default. Add `[Authorize(Roles = "ADMIN")]` specifically to: Employee create/update/delete endpoints, Task create/delete endpoints (Task update — decide: admin can edit anything, employee can only update status of their own tasks). In `TaskService.UpdateStatusAsync`, add a server-side check: if caller role is EMPLOYEE, verify `task.AssignedTo == callerEmployeeId`, else return 403. Add global exception-handling middleware (`Middleware/ExceptionMiddleware.cs`) that catches unhandled exceptions and returns a `ProblemDetails` JSON body with a generic message (never leak stack traces), logging the real exception server-side. Test with Postman/Swagger: confirm employee token gets 403 on admin-only routes, and can only touch their own tasks.

---

## PHASE 10 — Angular Project Structure

Scaffold a new Angular project (`frontend/`) using standalone components (`ng new taskflow --standalone --routing --style=scss`). Install Bootstrap 5 and Bootstrap Icons, wire them into `angular.json`/`styles.scss`. Create the folder structure:
```
src/app/
  core/ (guards/, interceptors/, services/)
  auth/login/
  dashboard/
  employees/ (employee-list/, employee-form/, employee-details/)
  tasks/ (task-list/, task-form/, task-details/)
  shared/ (components/, models/)
```
Create shared TypeScript interfaces in `shared/models/` matching the backend DTOs (`Employee, TaskItem, TaskActivity, DashboardSummary, LoginRequest, LoginResponse, User`). Set up `app.config.ts` with `provideHttpClient()` and `provideRouter()`. Confirm `ng serve` runs with a blank page and no console errors.

---

## PHASE 11 — Login Page

Build the standalone `LoginComponent` with a professional split-screen or centered card layout: TaskFlow branding + short description on one side, login form on the other. Use Reactive Forms (`FormGroup` with `username`/`email` and `password` controls, `Validators.required`, `Validators.minLength(6)` on password). Add show/hide password toggle, a loading spinner on the submit button while the request is in flight, and inline validation messages. Create `AuthService` (`core/services/`) with `login(username, password): Observable<LoginResponse>`, storing the token + user info in `localStorage` on success and redirecting to `/dashboard`. On 401/400, show a friendly toast/inline error ("Invalid username or password") — never show raw backend error text. Wire `/login` into the router. Test login with both seeded accounts.

---

## PHASE 12 — Dashboard UI

Build `DashboardComponent`. Create `DashboardService` with `getSummary(): Observable<DashboardSummary>`. Layout: 6 stat cards at top (Total Employees, Total Tasks, Pending, In Progress, Completed, Overdue) with distinct Bootstrap Icons and color-coded left borders/accents. Below: a "Task Status Overview" section rendered as a simple horizontal CSS bar breakdown (no chart library — divs with `width: %` styled per status color) . Then a "Recent Tasks" table (Task, Assigned To, Priority badge, Status badge, Due Date) and a "Recent Activity" list (who / what / when, relative time like "2 hours ago"). Conditionally render admin-global vs employee-personal labels/data based on the logged-in user's role (from `AuthService`). Add a loading skeleton while the summary request is pending.

---

## PHASE 13 — Employee Management UI

Build `EmployeeListComponent` (admin-only route): header "Employees" + "+ Add Employee" button, search input (debounced, 300ms, searches name/email), Department and Status filter dropdowns, a professional table with columns Employee/Email/Department/Designation/Joining Date/Status/Actions (View/Edit/Delete icon buttons), client-driven pagination (10/page) against server-filtered results, and an empty state ("No employees found."). Build `EmployeeFormComponent` (used for both Add and Edit, as a Bootstrap modal or dedicated route) with Reactive Form fields (Full Name, Email, Phone, Department dropdown, Designation, Joining Date, Active/Inactive toggle) and full validation matching the backend rules. Build `EmployeeDetailsComponent` for the View action. Create `EmployeeService` wrapping all 5 API calls. Add delete confirmation modal ("Are you sure you want to delete this employee?"). Wire toast notifications for create/update/delete success and failure.

---

## PHASE 14 — Task Management UI

Build `TaskListComponent`: header "Tasks" + "+ Create Task" button, search (title/description), filters for Status/Priority/Assigned Employee/Due Date, a table with Task/Assigned To/Priority badge/Status badge/Due Date/Created Date/Actions, a clear "OVERDUE" badge for overdue tasks, pagination, and empty state ("No tasks found. Create your first task."). Build `TaskFormComponent` (Create/Edit, modal or route) with Reactive Form fields (Title, Description, Assigned Employee dropdown, Priority dropdown, Status dropdown, Due Date) and validation, disabling past due dates on create. Build `TaskDetailsComponent`: shows all task fields plus an "Activity History" timeline (vertical timeline UI, oldest at top, each entry showing actor/action/timestamp) fetched from the activity endpoint, and — for employees viewing their own task — an inline status-change control. Create `TaskService` wrapping all 6 task endpoints + the activity endpoint. Wire delete confirmation and toasts.

---

## PHASE 15 — Connect Angular Services to APIs

Go through every service (`AuthService, EmployeeService, TaskService, DashboardService`) and confirm base URLs point to the backend (use an `environment.ts` file for `apiUrl`, not hardcoded strings). Confirm every component only talks to services, never `HttpClient` directly. Do an end-to-end pass: log in as admin, create a department-linked employee, create a task assigned to them, log out, log in as that employee, see the task on their dashboard, change its status, log back in as admin and confirm the activity trail updated. Fix any broken bindings or mismatched DTO shapes found during this pass.

---

## PHASE 16 — AuthGuard & HTTP Interceptor

Create a functional `authGuard` (`CanActivateFn`) that checks for a valid token in `localStorage` (and optionally decodes/checks expiry) — redirect to `/login` if missing/expired. Create a functional `roleGuard` factory that takes allowed roles and blocks navigation (redirect to `/dashboard` with a toast "You don't have access to this page") for mismatched roles — apply it to `/employees*` routes (ADMIN only). Create an `authInterceptor` (functional `HttpInterceptorFn`) that attaches `Authorization: Bearer <token>` to every outgoing request, and a response-side handler that on `401` clears localStorage and redirects to `/login` with a toast ("Your session has expired. Please login again."). Register both guard and interceptor in `app.config.ts`/route definitions. Test: try navigating to `/employees` as an employee (should redirect), try an expired/tampered token (should redirect to login).

---

## PHASE 17 — Search & Filtering

Confirm employee search (name/email) and task search (title/description) are wired to the backend query params with debounce, and that filters (department/status for employees; status/priority/assigned employee/due date for tasks) combine correctly with search (AND logic, not OR). Confirm clearing a filter resets the list properly and pagination resets to page 1 whenever search/filter changes. Add a "Clear filters" button if more than one filter is active.

---

## PHASE 18 — Loading States, Toasts, Error Handling

Add loading spinners/skeletons to: login button, employee list (table skeleton), employee save (modal submit button), task list (table skeleton), task save, dashboard summary. Build a small shared `ToastService` + toast container component; wire success/error toasts everywhere per the spec's message list (login success, employee created/updated/deleted, task created/updated/deleted, status changed, API failures). Add a shared HTTP error handler (in the interceptor or a shared service) that maps backend error responses to short, friendly toast messages, distinguishing 400 (validation), 403 (permission), 404 (not found), 409 (conflict), 500 (generic "Something went wrong, please try again.").

---

## PHASE 19 — Responsive UI Polishing

Test and fix layout at desktop, tablet (768px), and mobile (375px) breakpoints: sidebar collapses into a toggleable off-canvas menu on mobile/tablet, top navbar stacks page title above search/user menu on small screens, tables become horizontally scrollable (or switch to stacked card rows) on mobile, all forms stack to single-column below `md`, dashboard stat cards reflow to 2-column then 1-column grid. Verify touch targets (buttons, dropdowns) are large enough on mobile. Check color contrast on badges (status/priority) meets WCAG AA, and that status isn't communicated by color alone (add icons/text labels alongside badge colors).

---

## PHASE 20 — Testing & Bug Fixing

Do a full manual pass through the Phase 43 "Final Quality Check" list from the spec (login/logout, JWT, admin/employee authorization, dashboard data accuracy for both roles, employee CRUD, task CRUD, assignment, status update, activity history, search, filters, overdue calculation, form validation, route guard, interceptor, API error handling, loading states, toasts, delete confirmations, Swagger, migrations, seed data, responsive layout). Check browser console and backend logs for warnings/errors during the pass and fix each one found. Confirm no `TODO` placeholders or stubbed functionality remain anywhere in the codebase.

---

## PHASE 21 — README & Final Cleanup

Write the root `README.md` covering: Project Overview, Features (admin vs employee), Tech Stack, Architecture (Angular → HTTP → ASP.NET Core → Service Layer → EF Core → SQL Server, as a Markdown diagram), Folder Structure, Database Schema (tables + relationships), API Endpoints table, Authentication Flow (with the login sequence diagram), Authorization rules, Setup Instructions (backend: connection string + `dotnet ef database update` + `dotnet run`; frontend: `npm install` + `ng serve`), Environment Variables needed, Demo Credentials (clearly labeled DEVELOPMENT ONLY), and Future Improvements (e.g., refresh tokens, pagination on server for activity feed, unit tests, Docker). Do a final repo cleanup: remove unused imports/files, confirm `.gitignore` excludes `appsettings.Development.json` secrets and `node_modules`/`bin`/`obj`.
