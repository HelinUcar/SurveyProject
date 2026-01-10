using SurveyProject.Application.Common;

namespace SurveyProject.Application.Questions.Admin.Validation;

public static class QuestionValidator
{
    public static ValidationBag Validate(string text, Guid answerTemplateId)
    {
        var v = new ValidationBag();

        // Text: required + max 500 (DB kuralın)
        if (string.IsNullOrWhiteSpace(text))
            v.Add("text", "Soru metni zorunludur.");
        else if (text.Trim().Length > 500)
            v.Add("text", "Soru metni en fazla 500 karakter olabilir.");

        // TemplateId: zorunlu (Guid.Empty gelmesin)
        if (answerTemplateId == Guid.Empty)
            v.Add("answerTemplateId", "Cevap şablonu zorunludur.");

        return v;
    }
}