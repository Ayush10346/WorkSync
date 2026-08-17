using TaskFlow.Api.DTOs;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Interfaces;

public interface ITaskService
{
    Task<IEnumerable<TaskDto>> GetAllAsync(
        string? search = null,
        TaskItemStatus? status = null,
        TaskPriority? priority = null,
        int? assignedTo = null,
        DateTime? dueDate = null);

    Task<TaskDto?> GetByIdAsync(int id);
    Task<TaskDto> CreateAsync(CreateTaskDto dto, int createdByUserId);
    Task<TaskDto?> UpdateAsync(int id, UpdateTaskDto dto, int updatedByUserId);
    Task<bool> DeleteAsync(int id);
    Task<TaskDto?> UpdateStatusAsync(int id, TaskItemStatus newStatus, int performedByUserId, UserRole userRole, int? callerEmployeeId);
}
