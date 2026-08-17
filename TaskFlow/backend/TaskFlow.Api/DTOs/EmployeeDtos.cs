using System.ComponentModel.DataAnnotations;

namespace TaskFlow.Api.DTOs;

public class EmployeeDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;

    public int DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;

    public string Designation { get; set; } = string.Empty;
    public DateTime JoiningDate { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateEmployeeDto
{
    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required, EmailAddress, StringLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required, Phone]
    public string Phone { get; set; } = string.Empty;

    [Required]
    public int DepartmentId { get; set; }

    [Required, StringLength(100)]
    public string Designation { get; set; } = string.Empty;

    [Required]
    public DateTime JoiningDate { get; set; }

    public string? Username { get; set; }
    public string? Password { get; set; }
}

public class UpdateEmployeeDto
{
    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required, EmailAddress, StringLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required, Phone]
    public string Phone { get; set; } = string.Empty;

    [Required]
    public int DepartmentId { get; set; }

    [Required, StringLength(100)]
    public string Designation { get; set; } = string.Empty;

    [Required]
    public DateTime JoiningDate { get; set; }

    [Required]
    public bool IsActive { get; set; }
}
