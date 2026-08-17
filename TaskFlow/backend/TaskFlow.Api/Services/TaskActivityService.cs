using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs;
using TaskFlow.Api.Interfaces;

namespace TaskFlow.Api.Services;

public class TaskActivityService : ITaskActivityService
{
    private readonly AppDbContext _context;

    public TaskActivityService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<TaskActivityDto>> GetByTaskIdAsync(int taskId)
    {
        var activities = await _context.TaskActivities
            .Include(a => a.PerformedByUser)
            .Where(a => a.TaskId == taskId)
            .OrderBy(a => a.Timestamp)
            .AsNoTracking()
            .ToListAsync();

        return activities.Select(a => new TaskActivityDto
        {
            Id = a.Id,
            TaskId = a.TaskId,
            Action = a.Action,
            PerformedBy = a.PerformedBy,
            PerformedByUsername = a.PerformedByUser?.Username ?? "System",
            Timestamp = a.Timestamp
        });
    }
}
