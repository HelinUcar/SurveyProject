using SurveyProject.Application.Common;

namespace SurveyProject.Application.AnswerTemplates.Admin.Validation;

public static class AnswerTemplateValidator
{
    public static ValidationBag Validate(string name, List<string> options)
    {
        var v = new ValidationBag();

        // Name
        if (string.IsNullOrWhiteSpace(name))
            v.Add("name", "Şablon adı zorunludur.");
        else if (name.Trim().Length > 200)
            v.Add("name", "Şablon adı en fazla 200 karakter olabilir.");

        // Options
        if (options is null)
        {
            v.Add("options", "Şıklar zorunludur.");
            return v;
        }

        if (options.Count < 2 || options.Count > 4)
            v.Add("options", "Şık sayısı 2 ile 4 arasında olmalıdır.");

        if (options.Any(o => string.IsNullOrWhiteSpace(o)))
            v.Add("options", "Şık metinleri boş olamaz.");

        if (options.Any(o => !string.IsNullOrWhiteSpace(o) && o.Trim().Length > 300))
            v.Add("options", "Şık metni en fazla 300 karakter olabilir.");

        var normalized = options
            .Where(o => !string.IsNullOrWhiteSpace(o))
            .Select(o => o.Trim())
            .ToList();

        if (normalized.Count != normalized.Distinct(StringComparer.Ordinal).Count())
            v.Add("options", "Aynı şık metni birden fazla kez kullanılamaz.");

        return v;
    }
}