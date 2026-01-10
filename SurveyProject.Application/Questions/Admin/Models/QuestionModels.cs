namespace SurveyProject.Application.Questions.Admin.Models;

// Liste için basit DTO
public sealed record QuestionListItemDto(
    Guid Id,
    string Text,
    Guid AnswerTemplateId,
    DateTime CreatedAtUtc
);

// Detay için template + options dönen DTO
public sealed record QuestionDetailDto(
    Guid Id,
    string Text,
    AnswerTemplateBriefDto Template
);

public sealed record AnswerTemplateBriefDto(
    Guid Id,
    string Name,
    List<AnswerTemplateOptionDto> Options
);

public sealed record AnswerTemplateOptionDto(
    Guid Id,
    string Text,
    int Order
);

// Use-case inputları
public sealed record CreateQuestionRequest(
    string Text,
    Guid AnswerTemplateId
);

public sealed record UpdateQuestionRequest(
    string Text,
    Guid AnswerTemplateId
);