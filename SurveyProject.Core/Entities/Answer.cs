namespace SurveyProject.Core.Entities;

public class Answer
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid ResponseId { get; set; }
    public Response Response { get; set; } = default!;

    public Guid QuestionId { get; set; }
    public Question Question { get; set; } = default!;

    // Kullanıcının seçtiği şık (Question -> AnswerTemplate -> Options içinden)
    public Guid SelectedOptionId { get; set; }
    public AnswerTemplateOption SelectedOption { get; set; } = default!;
}