namespace TaskFlow.Api.Models;

public class TaskItem
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    public TaskPriority Priority { get; set; } = TaskPriority.MEDIUM;
    public TaskItemStatus Status { get; set; } = TaskItemStatus.PENDING;
    public DateTime DueDate { get; set; }

    public int AssignedTo { get; set; }
    public Employee? AssignedEmployee { get; set; }

    public int CreatedBy { get; set; }
    public User? Creator { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<TaskActivity> Activities { get; set; } = new List<TaskActivity>();
}
