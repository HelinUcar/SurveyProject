namespace SurveyProject.Application.Surveys.User.Models;

public sealed record UserSurveyListItemDto(
    Guid Id,
    string Title,
    string? Description,
    DateTime StartAtUtc,
    DateTime EndAtUtc,
    bool IsActive,
    DateTime AssignedAtUtc,
    bool IsSubmitted
);

public sealed record UserSurveyDetailDto(
    Guid Id,
    string Title,
    string? Description,
    DateTime StartAtUtc,
    DateTime EndAtUtc,
    bool IsActive,
    IEnumerable<UserSurveyQuestionDto> Questions
);

public sealed record UserSurveyQuestionDto(
    int Order,
    Guid QuestionId,
    string Text,
    IEnumerable<UserOptionDto> Options
);

public sealed record UserOptionDto(Guid Id, string Text, int Order);

public sealed record SubmitSurveyRequest(List<SubmitAnswerDto> Answers);
public sealed record SubmitAnswerDto(Guid QuestionId, Guid SelectedOptionId);