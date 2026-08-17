namespace TaskFlow.Api.Models;

public class TaskActivity
{
    public int Id { get; set; }

    public int TaskId { get; set; }
    public TaskItem? Task { get; set; }

    public string Action { get; set; } = string.Empty;

    public int PerformedBy { get; set; }
    public User? PerformedByUser { get; set; }

    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
