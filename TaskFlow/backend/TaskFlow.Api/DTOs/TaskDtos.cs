using System.ComponentModel.DataAnnotations;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.DTOs;

public class TaskDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    public TaskPriority Priority { get; set; }
    public TaskItemStatus Status { get; set; }
    public DateTime DueDate { get; set; }
    public bool IsOverdue { get; set; }

    public int AssignedTo { get; set; }
    public string AssignedEmployeeName { get; set; } = string.Empty;

    public int CreatedBy { get; set; }
    public string CreatorUsername { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class CreateTaskDto
{
    [Required, StringLength(200)]
    public string Title { get; set; } = string.Empty;

    [StringLength(1000)]
    public string Description { get; set; } = string.Empty;

    [Required]
    public TaskPriority Priority { get; set; } = TaskPriority.MEDIUM;

    [Required]
    public TaskItemStatus Status { get; set; } = TaskItemStatus.PENDING;

    [Required]
    public DateTime DueDate { get; set; }

    [Required]
    public int AssignedTo { get; set; }
}

public class UpdateTaskDto
{
    [Required, StringLength(200)]
    public string Title { get; set; } = string.Empty;

    [StringLength(1000)]
    public string Description { get; set; } = string.Empty;

    [Required]
    public TaskPriority Priority { get; set; }

    [Required]
    public TaskItemStatus Status { get; set; }

    [Required]
    public DateTime DueDate { get; set; }

    [Required]
    public int AssignedTo { get; set; }
}

public class UpdateTaskStatusDto
{
    [Required]
    public TaskItemStatus Status { get; set; }
}
