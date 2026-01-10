namespace SurveyProject.Core.Entities;

public class SurveyQuestion
{
    public Guid SurveyId { get; set; }
    public Survey Survey { get; set; } = default!;

    public Guid QuestionId { get; set; }
    public Question Question { get; set; } = default!;

    public int Order { get; set; } = 0;
}