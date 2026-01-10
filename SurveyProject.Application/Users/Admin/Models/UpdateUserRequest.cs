namespace SurveyProject.Application.Users.Admin.Models;

public sealed record UpdateUserRequest(
    string Email,
    string? Password, // null/empty ise değiştirme
    string Role
);