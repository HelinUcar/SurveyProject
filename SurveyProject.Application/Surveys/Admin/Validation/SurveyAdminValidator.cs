using SurveyProject.Application.Common;
using SurveyProject.Application.Surveys.Admin.Models;

namespace SurveyProject.Application.Surveys.Admin.Validation;

public static class SurveyAdminValidator
{
    public static ValidationBag Validate(CreateSurveyRequest r)
    {
        var v = new ValidationBag();

        if (string.IsNullOrWhiteSpace(r.Title))
            v.Add("title", "Title zorunludur.");
        else if (r.Title.Trim().Length > 200)
            v.Add("title", "Title en fazla 200 karakter olabilir.");

        if (!string.IsNullOrWhiteSpace(r.Description) && r.Description.Trim().Length > 1000)
            v.Add("description", "Description en fazla 1000 karakter olabilir.");

        if (r.EndAtUtc <= r.StartAtUtc)
            v.Add("endAtUtc", "EndAtUtc, StartAtUtc'tan büyük olmalıdır.");

        if (r.QuestionIds is null || r.QuestionIds.Count == 0)
            v.Add("questionIds", "En az 1 soru seçmelisin.");

        if (r.UserIds is null || r.UserIds.Count == 0)
            v.Add("userIds", "En az 1 kullanıcı seçmelisin.");

        if (r.QuestionIds?.Any(x => x == Guid.Empty) == true)
            v.Add("questionIds", "QuestionIds içinde geçersiz id var.");

        if (r.UserIds?.Any(x => x == Guid.Empty) == true)
            v.Add("userIds", "UserIds içinde geçersiz id var.");

        return v;
    }

    public static ValidationBag Validate(UpdateSurveyRequest r)
        => Validate(new CreateSurveyRequest(r.Title, r.Description, r.StartAtUtc, r.EndAtUtc, r.IsActive, r.QuestionIds, r.UserIds));
}