using Microsoft.AspNetCore.Identity;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext context)
    {
        await context.Database.EnsureCreatedAsync();

        if (context.Users.Any())
        {
            return; // DB has already been seeded
        }

        var passwordHasher = new PasswordHasher<User>();

        // 1. Seed Departments
        var departments = new List<Department>
        {
            new Department { Name = "IT" },
            new Department { Name = "HR" },
            new Department { Name = "Finance" },
            new Department { Name = "Operations" }
        };
        await context.Departments.AddRangeAsync(departments);
        await context.SaveChangesAsync();

        // 2. Seed Employees
        var employees = new List<Employee>
        {
            new Employee
            {
                Name = "Rahul Sharma",
                Email = "rahul.sharma@taskflow.com",
                Phone = "+91 9876543210",
                DepartmentId = departments[0].Id, // IT
                Designation = "Senior Software Engineer",
                JoiningDate = DateTime.UtcNow.AddMonths(-18),
                IsActive = true
            },
            new Employee
            {
                Name = "Priya Verma",
                Email = "priya.verma@taskflow.com",
                Phone = "+91 9876543211",
                DepartmentId = departments[1].Id, // HR
                Designation = "HR Manager",
                JoiningDate = DateTime.UtcNow.AddMonths(-12),
                IsActive = true
            },
            new Employee
            {
                Name = "Amit Patel",
                Email = "amit.patel@taskflow.com",
                Phone = "+91 9876543212",
                DepartmentId = departments[0].Id, // IT
                Designation = "DevOps Engineer",
                JoiningDate = DateTime.UtcNow.AddMonths(-8),
                IsActive = true
            },
            new Employee
            {
                Name = "Sneha Gupta",
                Email = "sneha.gupta@taskflow.com",
                Phone = "+91 9876543213",
                DepartmentId = departments[2].Id, // Finance
                Designation = "Financial Analyst",
                JoiningDate = DateTime.UtcNow.AddMonths(-24),
                IsActive = true
            },
            new Employee
            {
                Name = "Vikas Kumar",
                Email = "vikas.kumar@taskflow.com",
                Phone = "+91 9876543214",
                DepartmentId = departments[3].Id, // Operations
                Designation = "Operations Specialist",
                JoiningDate = DateTime.UtcNow.AddMonths(-6),
                IsActive = true
            }
        };
        await context.Employees.AddRangeAsync(employees);
        await context.SaveChangesAsync();

        // 3. Seed Users (Development-only credentials)
        var adminUser = new User
        {
            Username = "admin",
            Role = UserRole.ADMIN,
            EmployeeId = null,
            CreatedAt = DateTime.UtcNow
        };
        adminUser.PasswordHash = passwordHasher.HashPassword(adminUser, "Admin@123");

        var employeeUser = new User
        {
            Username = "employee",
            Role = UserRole.EMPLOYEE,
            EmployeeId = employees[0].Id, // Rahul Sharma
            CreatedAt = DateTime.UtcNow
        };
        employeeUser.PasswordHash = passwordHasher.HashPassword(employeeUser, "Employee@123");

        await context.Users.AddRangeAsync(adminUser, employeeUser);
        await context.SaveChangesAsync();

        // 4. Seed Tasks
        var tasks = new List<TaskItem>
        {
            new TaskItem
            {
                Title = "Implement JWT Refresh Tokens",
                Description = "Extend authentication service to support sliding session refresh tokens.",
                Priority = TaskPriority.HIGH,
                Status = TaskItemStatus.IN_PROGRESS,
                DueDate = DateTime.UtcNow.AddDays(5),
                AssignedTo = employees[0].Id, // Rahul
                CreatedBy = adminUser.Id,
                CreatedAt = DateTime.UtcNow.AddDays(-2),
                UpdatedAt = DateTime.UtcNow.AddDays(-1)
            },
            new TaskItem
            {
                Title = "Setup CI/CD Pipeline on GitHub Actions",
                Description = "Automate build, test, and release deployment steps.",
                Priority = TaskPriority.CRITICAL,
                Status = TaskItemStatus.PENDING,
                DueDate = DateTime.UtcNow.AddDays(3),
                AssignedTo = employees[2].Id, // Amit
                CreatedBy = adminUser.Id,
                CreatedAt = DateTime.UtcNow.AddDays(-1),
                UpdatedAt = DateTime.UtcNow.AddDays(-1)
            },
            new TaskItem
            {
                Title = "Q3 Performance Review Preparation",
                Description = "Draft review rubrics and evaluation templates for all engineering staff.",
                Priority = TaskPriority.MEDIUM,
                Status = TaskItemStatus.COMPLETED,
                DueDate = DateTime.UtcNow.AddDays(-5), // Past due date (completed)
                AssignedTo = employees[1].Id, // Priya
                CreatedBy = adminUser.Id,
                CreatedAt = DateTime.UtcNow.AddDays(-10),
                UpdatedAt = DateTime.UtcNow.AddDays(-4)
            },
            new TaskItem
            {
                Title = "Legacy Database Migration Script",
                Description = "Write EF Core migration script to backfill historical employee audit records.",
                Priority = TaskPriority.CRITICAL,
                Status = TaskItemStatus.PENDING,
                DueDate = DateTime.UtcNow.AddDays(-2), // OVERDUE Task!
                AssignedTo = employees[0].Id, // Rahul
                CreatedBy = adminUser.Id,
                CreatedAt = DateTime.UtcNow.AddDays(-7),
                UpdatedAt = DateTime.UtcNow.AddDays(-7)
            },
            new TaskItem
            {
                Title = "Quarterly Budget Allocation Audit",
                Description = "Verify hardware and cloud server spending against Q3 budget cap.",
                Priority = TaskPriority.HIGH,
                Status = TaskItemStatus.IN_PROGRESS,
                DueDate = DateTime.UtcNow.AddDays(7),
                AssignedTo = employees[3].Id, // Sneha
                CreatedBy = adminUser.Id,
                CreatedAt = DateTime.UtcNow.AddDays(-3),
                UpdatedAt = DateTime.UtcNow.AddDays(-1)
            },
            new TaskItem
            {
                Title = "Office Supply Logistics Assessment",
                Description = "Review operational vendor costs and optimize courier routes.",
                Priority = TaskPriority.LOW,
                Status = TaskItemStatus.PENDING,
                DueDate = DateTime.UtcNow.AddDays(10),
                AssignedTo = employees[4].Id, // Vikas
                CreatedBy = adminUser.Id,
                CreatedAt = DateTime.UtcNow.AddDays(-1),
                UpdatedAt = DateTime.UtcNow.AddDays(-1)
            }
        };
        await context.Tasks.AddRangeAsync(tasks);
        await context.SaveChangesAsync();

        // 5. Seed Task Activities
        var activities = new List<TaskActivity>
        {
            new TaskActivity
            {
                TaskId = tasks[0].Id,
                Action = "Created task",
                PerformedBy = adminUser.Id,
                Timestamp = DateTime.UtcNow.AddDays(-2)
            },
            new TaskActivity
            {
                TaskId = tasks[0].Id,
                Action = $"Reassigned to {employees[0].Name}",
                PerformedBy = adminUser.Id,
                Timestamp = DateTime.UtcNow.AddDays(-2)
            },
            new TaskActivity
            {
                TaskId = tasks[0].Id,
                Action = "Changed status to IN_PROGRESS",
                PerformedBy = employeeUser.Id,
                Timestamp = DateTime.UtcNow.AddDays(-1)
            },
            new TaskActivity
            {
                TaskId = tasks[3].Id,
                Action = "Created task",
                PerformedBy = adminUser.Id,
                Timestamp = DateTime.UtcNow.AddDays(-7)
            }
        };
        await context.TaskActivities.AddRangeAsync(activities);
        await context.SaveChangesAsync();
    }
}
