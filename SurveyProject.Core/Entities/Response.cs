namespace SurveyProject.Core.Entities;

public class Response
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid SurveyId { get; set; }
    public Survey Survey { get; set; } = default!;

    public Guid UserId { get; set; }
    public User User { get; set; } = default!;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public List<Answer> Answers { get; set; } = new();
}