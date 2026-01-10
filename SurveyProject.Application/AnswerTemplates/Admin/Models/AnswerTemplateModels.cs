namespace SurveyProject.Application.AnswerTemplates.Admin.Models;

// DTO (listeleme / detay dönüşü için)
public sealed record AnswerTemplateDto(
    Guid Id,
    string Name,
    DateTime CreatedAtUtc,
    List<AnswerTemplateOptionDto> Options
);

public sealed record AnswerTemplateOptionDto(
    Guid Id,
    string Text,
    int Order
);

// Create/Update request (use-case girişi)
public sealed record CreateAnswerTemplateRequest(
    string Name,
    List<string> Options
);

public sealed record UpdateAnswerTemplateRequest(
    string Name,
    List<string> Options
);