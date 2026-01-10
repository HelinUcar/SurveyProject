namespace SurveyProject.Application.Users.Admin.Models;

public sealed record CreateUserRequest(
    string Email,
    string Password,
    string Role // "Admin" / "User"
);