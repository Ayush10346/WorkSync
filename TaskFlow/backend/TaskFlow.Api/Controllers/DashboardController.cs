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
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public DashboardController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("summary")]
    public async Task<ActionResult<DashboardSummaryDto>> GetSummary()
    {
        var roleClaim = User.FindFirstValue(ClaimTypes.Role);
        var role = Enum.Parse<UserRole>(roleClaim!);

        var employeeIdClaim = User.FindFirstValue("EmployeeId");
        int? employeeId = string.IsNullOrEmpty(employeeIdClaim) ? null : int.Parse(employeeIdClaim);

        var summary = await _dashboardService.GetSummaryAsync(role, employeeId);
        return Ok(summary);
    }
}
