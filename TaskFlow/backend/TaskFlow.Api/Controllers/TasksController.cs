using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskFlow.Api.DTOs;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TasksController : ControllerBase
{
    private readonly ITaskService _taskService;
    private readonly ITaskActivityService _activityService;

    public TasksController(ITaskService taskService, ITaskActivityService activityService)
    {
        _taskService = taskService;
        _activityService = activityService;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TaskDto>>> GetAll(
        [FromQuery] string? search = null,
        [FromQuery] TaskItemStatus? status = null,
        [FromQuery] TaskPriority? priority = null,
        [FromQuery] int? assignedTo = null,
        [FromQuery] DateTime? dueDate = null)
    {
        var tasks = await _taskService.GetAllAsync(search, status, priority, assignedTo, dueDate);
        return Ok(tasks);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TaskDto>> GetById(int id)
    {
        var task = await _taskService.GetByIdAsync(id);
        if (task == null)
        {
            return NotFound(new { message = $"Task with ID {id} not found." });
        }

        return Ok(task);
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<ActionResult<TaskDto>> Create([FromBody] CreateTaskDto dto)
    {
        var userId = GetCurrentUserId();
        try
        {
            var task = await _taskService.CreateAsync(dto, userId);
            return CreatedAtAction(nameof(GetById), new { id = task.Id }, task);
        }
        catch (KeyNotFoundException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<ActionResult<TaskDto>> Update(int id, [FromBody] UpdateTaskDto dto)
    {
        var userId = GetCurrentUserId();
        try
        {
            var task = await _taskService.UpdateAsync(id, dto, userId);
            if (task == null)
            {
                return NotFound(new { message = $"Task with ID {id} not found." });
            }

            return Ok(task);
        }
        catch (KeyNotFoundException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<TaskDto>> UpdateStatus(int id, [FromBody] UpdateTaskStatusDto dto)
    {
        var userId = GetCurrentUserId();
        var role = GetCurrentUserRole();
        var employeeId = GetCurrentEmployeeId();

        try
        {
            var task = await _taskService.UpdateStatusAsync(id, dto.Status, userId, role, employeeId);
            if (task == null)
            {
                return NotFound(new { message = $"Task with ID {id} not found." });
            }

            return Ok(task);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Delete(int id)
    {
        var success = await _taskService.DeleteAsync(id);
        if (!success)
        {
            return NotFound(new { message = $"Task with ID {id} not found." });
        }

        return NoContent();
    }

    [HttpGet("{taskId:int}/activities")]
    public async Task<ActionResult<IEnumerable<TaskActivityDto>>> GetActivities(int taskId)
    {
        var activities = await _activityService.GetByTaskIdAsync(taskId);
        return Ok(activities);
    }

    private int GetCurrentUserId()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.Parse(claim!);
    }

    private UserRole GetCurrentUserRole()
    {
        var claim = User.FindFirstValue(ClaimTypes.Role);
        return Enum.Parse<UserRole>(claim!);
    }

    private int? GetCurrentEmployeeId()
    {
        var claim = User.FindFirstValue("EmployeeId");
        return string.IsNullOrEmpty(claim) ? null : int.Parse(claim);
    }
}
