using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.Data;
using TaskFlow.Api.DTOs;
using TaskFlow.Api.Interfaces;
using TaskFlow.Api.Models;

namespace TaskFlow.Api.Services;

public class EmployeeService : IEmployeeService
{
    private readonly AppDbContext _context;

    public EmployeeService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<EmployeeDto>> GetAllAsync(string? search = null, int? departmentId = null, bool? isActive = null)
    {
        var query = _context.Employees
            .Include(e => e.Department)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var searchLower = search.Trim().ToLower();
            query = query.Where(e => e.Name.ToLower().Contains(searchLower) || e.Email.ToLower().Contains(searchLower));
        }

        if (departmentId.HasValue)
        {
            query = query.Where(e => e.DepartmentId == departmentId.Value);
        }

        if (isActive.HasValue)
        {
            query = query.Where(e => e.IsActive == isActive.Value);
        }

        var employees = await query
            .OrderByDescending(e => e.CreatedAt)
            .ToListAsync();

        return employees.Select(MapToDto);
    }

    public async Task<EmployeeDto?> GetByIdAsync(int id)
    {
        var employee = await _context.Employees
            .Include(e => e.Department)
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == id);

        return employee == null ? null : MapToDto(employee);
    }

    public async Task<EmployeeDto> CreateAsync(CreateEmployeeDto dto)
    {
        // Check unique email constraint
        var emailExists = await _context.Employees.AnyAsync(e => e.Email.ToLower() == dto.Email.ToLower());
        if (emailExists)
        {
            throw new InvalidOperationException($"An employee with email '{dto.Email}' already exists.");
        }

        var department = await _context.Departments.FindAsync(dto.DepartmentId);
        if (department == null)
        {
            throw new KeyNotFoundException($"Department with ID {dto.DepartmentId} not found.");
        }

        var employee = new Employee
        {
            Name = dto.Name.Trim(),
            Email = dto.Email.Trim().ToLower(),
            Phone = dto.Phone.Trim(),
            DepartmentId = dto.DepartmentId,
            Designation = dto.Designation.Trim(),
            JoiningDate = dto.JoiningDate,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        await _context.Employees.AddAsync(employee);
        await _context.SaveChangesAsync();

        // Auto-create a linked User account for employee login
        var targetUsername = !string.IsNullOrWhiteSpace(dto.Username) 
            ? dto.Username.Trim().ToLower() 
            : dto.Email.Split('@')[0].ToLower();

        var existingUser = await _context.Users.AnyAsync(u => u.Username.ToLower() == targetUsername);
        if (existingUser)
        {
            targetUsername = $"{targetUsername}{employee.Id}";
        }

        var rawPassword = !string.IsNullOrWhiteSpace(dto.Password) ? dto.Password.Trim() : "Employee@123";
        var hasher = new Microsoft.AspNetCore.Identity.PasswordHasher<User>();

        var user = new User
        {
            Username = targetUsername,
            Role = UserRole.EMPLOYEE,
            EmployeeId = employee.Id,
            CreatedAt = DateTime.UtcNow
        };
        user.PasswordHash = hasher.HashPassword(user, rawPassword);

        await _context.Users.AddAsync(user);
        await _context.SaveChangesAsync();

        employee.Department = department;
        return MapToDto(employee);
    }

    public async Task<EmployeeDto?> UpdateAsync(int id, UpdateEmployeeDto dto)
    {
        var employee = await _context.Employees.FindAsync(id);
        if (employee == null)
        {
            return null;
        }

        // Check unique email constraint if email changed
        if (!employee.Email.Equals(dto.Email, StringComparison.OrdinalIgnoreCase))
        {
            var emailExists = await _context.Employees.AnyAsync(e => e.Id != id && e.Email.ToLower() == dto.Email.ToLower());
            if (emailExists)
            {
                throw new InvalidOperationException($"An employee with email '{dto.Email}' already exists.");
            }
        }

        var department = await _context.Departments.FindAsync(dto.DepartmentId);
        if (department == null)
        {
            throw new KeyNotFoundException($"Department with ID {dto.DepartmentId} not found.");
        }

        employee.Name = dto.Name.Trim();
        employee.Email = dto.Email.Trim().ToLower();
        employee.Phone = dto.Phone.Trim();
        employee.DepartmentId = dto.DepartmentId;
        employee.Designation = dto.Designation.Trim();
        employee.JoiningDate = dto.JoiningDate;
        employee.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();
        employee.Department = department;
        return MapToDto(employee);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var employee = await _context.Employees
            .Include(e => e.AssignedTasks)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (employee == null)
        {
            return false;
        }

        // 1. Unlink any user attached to this employee
        var linkedUsers = await _context.Users.Where(u => u.EmployeeId == id).ToListAsync();
        foreach (var user in linkedUsers)
        {
            user.EmployeeId = null;
        }

        // 2. Remove assigned tasks and their activities
        if (employee.AssignedTasks.Any())
        {
            var taskIds = employee.AssignedTasks.Select(t => t.Id).ToList();
            var activities = await _context.TaskActivities.Where(a => taskIds.Contains(a.TaskId)).ToListAsync();
            _context.TaskActivities.RemoveRange(activities);
            _context.Tasks.RemoveRange(employee.AssignedTasks);
        }

        // 3. Remove employee
        _context.Employees.Remove(employee);
        await _context.SaveChangesAsync();
        return true;
    }

    private static EmployeeDto MapToDto(Employee e) => new()
    {
        Id = e.Id,
        Name = e.Name,
        Email = e.Email,
        Phone = e.Phone,
        DepartmentId = e.DepartmentId,
        DepartmentName = e.Department?.Name ?? string.Empty,
        Designation = e.Designation,
        JoiningDate = e.JoiningDate,
        IsActive = e.IsActive,
        CreatedAt = e.CreatedAt
    };
}
