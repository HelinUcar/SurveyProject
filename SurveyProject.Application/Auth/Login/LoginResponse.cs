namespace SurveyProject.Application.Auth.Login;

public sealed record LoginUserDto(
    Guid Id,
    string Email,
    string Role
);

public sealed record LoginResponse(
    string Token,
    LoginUserDto User
);