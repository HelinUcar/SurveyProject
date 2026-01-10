namespace SurveyProject.Application.Users.Admin.Models;

public sealed record AdminUserDto(
    Guid Id,
    string Email,
    string Role,
    DateTime CreatedAtUtc
);