namespace SurveyProject.Core.Entities;

public class SurveyAssignment
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid SurveyId { get; set; }
    public Survey Survey { get; set; } = default!;

    public Guid UserId { get; set; }
    public User User { get; set; } = default!;

    public DateTime AssignedAtUtc { get; set; } = DateTime.UtcNow;
}