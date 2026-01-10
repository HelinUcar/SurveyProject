namespace SurveyProject.Core.Entities;

public class Question
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string Text { get; set; } = default!;

    // Soru hangi cevap şablonunu kullanacak?
    public Guid AnswerTemplateId { get; set; }
    public AnswerTemplate AnswerTemplate { get; set; } = default!;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public List<SurveyQuestion> SurveyQuestions { get; set; } = new();
}