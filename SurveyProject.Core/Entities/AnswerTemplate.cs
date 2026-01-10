namespace SurveyProject.Core.Entities;

public class AnswerTemplate
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = default!;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public List<AnswerTemplateOption> Options { get; set; } = new();
}