namespace SurveyProject.Core.Entities;

public class AnswerTemplateOption
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid AnswerTemplateId { get; set; }
    public AnswerTemplate AnswerTemplate { get; set; } = default!;

    public string Text { get; set; } = default!;
    public int Order { get; set; } = 0;
}