using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services;

public class DashboardService : IDashboardService
{
    private readonly AppDbContext _context;

    public DashboardService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<DashboardSummaryDto> GetSummaryAsync(UserRole role, int? employeeId)
    {
        var today = DateTime.UtcNow.Date;

        var totalEmployees = await _context.Employees.CountAsync(e => e.IsActive);

        var taskQuery = _context.Tasks
            .Include(t => t.AssignedEmployee)
            .Include(t => t.Creator)
            .AsNoTracking()
            .AsQueryable();

        if (role == UserRole.EMPLOYEE && employeeId.HasValue)
        {
            taskQuery = taskQuery.Where(t => t.AssignedTo == employeeId.Value);
        }

        var allTasks = await taskQuery.ToListAsync();

        var totalTasks = allTasks.Count;
        var pendingTasks = allTasks.Count(t => t.Status == TaskItemStatus.PENDING);
        var inProgressTasks = allTasks.Count(t => t.Status == TaskItemStatus.IN_PROGRESS);
        var completedTasks = allTasks.Count(t => t.Status == TaskItemStatus.COMPLETED);
        var overdueTasks = allTasks.Count(t => t.DueDate.Date < today && t.Status != TaskItemStatus.COMPLETED);

        var recentTasks = allTasks
            .OrderByDescending(t => t.CreatedAt)
            .Take(5)
            .Select(t => new TaskDto
            {
                Id = t.Id,
                Title = t.Title,
                Description = t.Description,
                Priority = t.Priority,
                Status = t.Status,
                DueDate = t.DueDate,
                IsOverdue = t.DueDate.Date < today && t.Status != TaskItemStatus.COMPLETED,
                AssignedTo = t.AssignedTo,
                AssignedEmployeeName = t.AssignedEmployee?.Name ?? string.Empty,
                CreatedBy = t.CreatedBy,
                CreatorUsername = t.Creator?.Username ?? string.Empty,
                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt
            })
            .ToList();

        var activityQuery = _context.TaskActivities
            .Include(a => a.PerformedByUser)
            .AsNoTracking()
            .AsQueryable();

        if (role == UserRole.EMPLOYEE && employeeId.HasValue)
        {
            activityQuery = activityQuery.Where(a => _context.Tasks.Any(t => t.Id == a.TaskId && t.AssignedTo == employeeId.Value));
        }

        var recentActivities = await activityQuery
            .OrderByDescending(a => a.Timestamp)
            .Take(5)
            .Select(a => new TaskActivityDto
            {
                Id = a.Id,
                TaskId = a.TaskId,
                Action = a.Action,
                PerformedBy = a.PerformedBy,
                PerformedByUsername = a.PerformedByUser != null ? a.PerformedByUser.Username : "System",
                Timestamp = a.Timestamp
            })
            .ToListAsync();

        return new DashboardSummaryDto
        {
            TotalEmployees = totalEmployees,
            TotalTasks = totalTasks,
            PendingTasks = pendingTasks,
            InProgressTasks = inProgressTasks,
            CompletedTasks = completedTasks,
            OverdueTasks = overdueTasks,
            RecentTasks = recentTasks,
            RecentActivity = recentActivities
        };
    }
}
