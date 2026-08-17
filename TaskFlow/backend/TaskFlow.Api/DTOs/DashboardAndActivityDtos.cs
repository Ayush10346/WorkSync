namespace TaskFlow.Api.DTOs;

public class TaskActivityDto
{
    public int Id { get; set; }
    public int TaskId { get; set; }
    public string Action { get; set; } = string.Empty;
    public int PerformedBy { get; set; }
    public string PerformedByUsername { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
}

public class DashboardSummaryDto
{
    public int TotalEmployees { get; set; }
    public int TotalTasks { get; set; }
    public int PendingTasks { get; set; }
    public int InProgressTasks { get; set; }
    public int CompletedTasks { get; set; }
    public int OverdueTasks { get; set; }

    public List<TaskDto> RecentTasks { get; set; } = new();
    public List<TaskActivityDto> RecentActivity { get; set; } = new();
}
