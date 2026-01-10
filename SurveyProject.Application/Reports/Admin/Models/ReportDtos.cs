namespace SurveyProject.Application.Reports.Admin.Models;

public sealed record ReportSurveyListItemDto(
    Guid Id,
    string Title,
    bool IsActive,
    DateTime StartAtUtc,
    DateTime EndAtUtc,
    DateTime CreatedAtUtc,
    int AssignedCount,
    int SubmittedCount,
    decimal SubmissionRate // 0-1 arası
);

public sealed record ReportSurveyUsersDto(
    ReportSurveyBriefDto Survey,
    IReadOnlyList<ReportSubmittedUserDto> SubmittedUsers,
    IReadOnlyList<ReportNotSubmittedUserDto> NotSubmittedUsers
);

public sealed record ReportSurveyBriefDto(
    Guid Id,
    string Title,
    bool IsActive,
    DateTime StartAtUtc,
    DateTime EndAtUtc
);

public sealed record ReportSubmittedUserDto(
    Guid UserId,
    string Email,
    DateTime SubmittedAtUtc
);

public sealed record ReportNotSubmittedUserDto(
    Guid UserId,
    string Email,
    DateTime AssignedAtUtc
);

public sealed record ReportUserAnswersDto(
    Guid ResponseId,
    Guid SurveyId,
    Guid UserId,
    DateTime SubmittedAtUtc,
    IReadOnlyList<ReportAnswerDto> Answers
);

public sealed record ReportAnswerDto(
    Guid QuestionId,
    string QuestionText,
    Guid SelectedOptionId,
    string SelectedOptionText
);

public sealed record ReportSurveyStatsDto(
    Guid SurveyId,
    string Title,
    int AssignedCount,
    int SubmittedCount,
    decimal SubmissionRate,
    DateTime? FirstSubmittedAtUtc,
    DateTime? LastSubmittedAtUtc
);

public sealed record ReportQuestionStatsDto(
    Guid QuestionId,
    string QuestionText,
    int TotalAnswers,
    IReadOnlyList<ReportOptionStatDto> Options
);

public sealed record ReportOptionStatDto(
    Guid OptionId,
    string OptionText,
    int Count,
    decimal Ratio // 0-1 arası
);

public sealed record PagedResult<T>(
    IReadOnlyList<T> Items,
    int Total,
    int Page,
    int PageSize
);

public sealed record ReportSubmissionListItemDto(
    Guid ResponseId,
    Guid UserId,
    string Email,
    DateTime SubmittedAtUtc
);