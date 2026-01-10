namespace SurveyProject.Core.Entities;

public class Survey
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string Title { get; set; } = default!;
    public string? Description { get; set; }

    public DateTime StartAtUtc { get; set; }
    public DateTime EndAtUtc { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    // Anketin soruları (seçerek ekleme için join)
    public List<SurveyQuestion> SurveyQuestions { get; set; } = new();

    // Anketin atandığı kullanıcılar
    public List<SurveyAssignment> Assignments { get; set; } = new();
}