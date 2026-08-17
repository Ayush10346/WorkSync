namespace TaskFlow.Api.Models;

public enum UserRole
{
    ADMIN,
    EMPLOYEE
}

public enum TaskPriority
{
    LOW,
    MEDIUM,
    HIGH,
    CRITICAL
}

public enum TaskItemStatus
{
    PENDING,
    IN_PROGRESS,
    COMPLETED
}
