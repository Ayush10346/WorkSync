using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services;

public class TaskService : ITaskService
{
    private readonly AppDbContext _context;

    public TaskService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<TaskDto>> GetAllAsync(
        string? search = null,
        TaskItemStatus? status = null,
        TaskPriority? priority = null,
        int? assignedTo = null,
        DateTime? dueDate = null)
    {
        var query = _context.Tasks
            .Include(t => t.AssignedEmployee)
            .Include(t => t.Creator)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var searchLower = search.Trim().ToLower();
            query = query.Where(t => t.Title.ToLower().Contains(searchLower) || t.Description.ToLower().Contains(searchLower));
        }

        if (status.HasValue)
        {
            query = query.Where(t => t.Status == status.Value);
        }

        if (priority.HasValue)
        {
            query = query.Where(t => t.Priority == priority.Value);
        }

        if (assignedTo.HasValue)
        {
            query = query.Where(t => t.AssignedTo == assignedTo.Value);
        }

        if (dueDate.HasValue)
        {
            var dateOnly = dueDate.Value.Date;
            query = query.Where(t => t.DueDate.Date == dateOnly);
        }

        var tasks = await query
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();

        return tasks.Select(MapToDto);
    }

    public async Task<TaskDto?> GetByIdAsync(int id)
    {
        var task = await _context.Tasks
            .Include(t => t.AssignedEmployee)
            .Include(t => t.Creator)
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == id);

        return task == null ? null : MapToDto(task);
    }

    public async Task<TaskDto> CreateAsync(CreateTaskDto dto, int createdByUserId)
    {
        var employee = await _context.Employees.FindAsync(dto.AssignedTo);
        if (employee == null)
        {
            throw new KeyNotFoundException($"Assigned employee with ID {dto.AssignedTo} not found.");
        }

        var task = new TaskItem
        {
            Title = dto.Title.Trim(),
            Description = dto.Description.Trim(),
            Priority = dto.Priority,
            Status = dto.Status,
            DueDate = dto.DueDate,
            AssignedTo = dto.AssignedTo,
            CreatedBy = createdByUserId,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        await _context.Tasks.AddAsync(task);
        await _context.SaveChangesAsync();

        // Write TaskActivity audit trail
        var activities = new List<TaskActivity>
        {
            new TaskActivity
            {
                TaskId = task.Id,
                Action = "Created task",
                PerformedBy = createdByUserId,
                Timestamp = DateTime.UtcNow
            },
            new TaskActivity
            {
                TaskId = task.Id,
                Action = $"Reassigned to {employee.Name}",
                PerformedBy = createdByUserId,
                Timestamp = DateTime.UtcNow
            }
        };

        await _context.TaskActivities.AddRangeAsync(activities);
        await _context.SaveChangesAsync();

        var createdTask = await GetByIdAsync(task.Id);
        return createdTask!;
    }

    public async Task<TaskDto?> UpdateAsync(int id, UpdateTaskDto dto, int updatedByUserId)
    {
        var task = await _context.Tasks.FindAsync(id);
        if (task == null)
        {
            return null;
        }

        var newEmployee = await _context.Employees.FindAsync(dto.AssignedTo);
        if (newEmployee == null)
        {
            throw new KeyNotFoundException($"Assigned employee with ID {dto.AssignedTo} not found.");
        }

        var previousAssignedTo = task.AssignedTo;
        var previousStatus = task.Status;

        task.Title = dto.Title.Trim();
        task.Description = dto.Description.Trim();
        task.Priority = dto.Priority;
        task.Status = dto.Status;
        task.DueDate = dto.DueDate;
        task.AssignedTo = dto.AssignedTo;
        task.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        // Write Audit activities if re-assigned or status changed
        if (previousAssignedTo != dto.AssignedTo)
        {
            await _context.TaskActivities.AddAsync(new TaskActivity
            {
                TaskId = task.Id,
                Action = $"Reassigned to {newEmployee.Name}",
                PerformedBy = updatedByUserId,
                Timestamp = DateTime.UtcNow
            });
        }

        if (previousStatus != dto.Status)
        {
            await _context.TaskActivities.AddAsync(new TaskActivity
            {
                TaskId = task.Id,
                Action = $"Changed status to {dto.Status}",
                PerformedBy = updatedByUserId,
                Timestamp = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();
        return await GetByIdAsync(task.Id);
    }

    public async Task<TaskDto?> UpdateStatusAsync(int id, TaskItemStatus newStatus, int performedByUserId, UserRole userRole, int? callerEmployeeId)
    {
        var task = await _context.Tasks.FindAsync(id);
        if (task == null)
        {
            return null;
        }

        // Employee role authorization check: employee can ONLY update status of tasks assigned to them
        if (userRole == UserRole.EMPLOYEE)
        {
            if (!callerEmployeeId.HasValue || task.AssignedTo != callerEmployeeId.Value)
            {
                throw new UnauthorizedAccessException("Employees are only permitted to update the status of tasks assigned to themselves.");
            }
        }

        var previousStatus = task.Status;
        task.Status = newStatus;
        task.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        if (previousStatus != newStatus)
        {
            await _context.TaskActivities.AddAsync(new TaskActivity
            {
                TaskId = task.Id,
                Action = $"Changed status to {newStatus}",
                PerformedBy = performedByUserId,
                Timestamp = DateTime.UtcNow
            });
            await _context.SaveChangesAsync();
        }

        return await GetByIdAsync(task.Id);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var task = await _context.Tasks
            .Include(t => t.Activities)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (task == null)
        {
            return false;
        }

        if (task.Activities.Any())
        {
            _context.TaskActivities.RemoveRange(task.Activities);
        }

        _context.Tasks.Remove(task);
        await _context.SaveChangesAsync();
        return true;
    }

    private static TaskDto MapToDto(TaskItem t)
    {
        var isOverdue = t.DueDate.Date < DateTime.UtcNow.Date && t.Status != TaskItemStatus.COMPLETED;

        return new TaskDto
        {
            Id = t.Id,
            Title = t.Title,
            Description = t.Description,
            Priority = t.Priority,
            Status = t.Status,
            DueDate = t.DueDate,
            IsOverdue = isOverdue,
            AssignedTo = t.AssignedTo,
            AssignedEmployeeName = t.AssignedEmployee?.Name ?? string.Empty,
            CreatedBy = t.CreatedBy,
            CreatorUsername = t.Creator?.Username ?? string.Empty,
            CreatedAt = t.CreatedAt,
            UpdatedAt = t.UpdatedAt
        };
    }
}
