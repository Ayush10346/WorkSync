using TaskFlow.Api.DTOs;

namespace TaskFlow.Api.Interfaces;

public interface ITaskActivityService
{
    Task<IEnumerable<TaskActivityDto>> GetByTaskIdAsync(int taskId);
}
