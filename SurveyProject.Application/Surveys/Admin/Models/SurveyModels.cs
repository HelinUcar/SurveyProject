namespace SurveyProject.Application.Surveys.Admin.Models;

public sealed record SurveyListItemDto(
    Guid Id,
    string Title,
    bool IsActive,
    DateTime StartAtUtc,
    DateTime EndAtUtc,
    DateTime CreatedAtUtc
);

public sealed record SurveyDetailDto(
    Guid Id,
    string Title,
    string? Description,
    bool IsActive,
    DateTime StartAtUtc,
    DateTime EndAtUtc,
    IEnumerable<QuestionInSurveyDto> Questions,
    IEnumerable<Guid> AssignedUserIds
);

public sealed record QuestionInSurveyDto(
    int Order,
    Guid QuestionId,
    string QuestionText,
    Guid TemplateId,
    string TemplateName,
    IEnumerable<TemplateOptionDto> Options
);

public sealed record TemplateOptionDto(Guid Id, string Text, int Order);

public sealed record CreateSurveyRequest(
    string Title,
    string? Description,
    DateTime StartAtUtc,
    DateTime EndAtUtc,
    bool IsActive,
    List<Guid> QuestionIds,
    List<Guid> UserIds
);

public sealed record UpdateSurveyRequest(
    string Title,
    string? Description,
    DateTime StartAtUtc,
    DateTime EndAtUtc,
    bool IsActive,
    List<Guid> QuestionIds,
    List<Guid> UserIds
);