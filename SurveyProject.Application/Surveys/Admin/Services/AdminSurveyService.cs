using Microsoft.EntityFrameworkCore;
using SurveyProject.Application.Common;
using SurveyProject.Application.Surveys.Admin.Models;
using SurveyProject.Application.Surveys.Admin.Validation;
using SurveyProject.Core.Entities;
using SurveyProject.Infrastructure.Persistence;

namespace SurveyProject.Application.Surveys.Admin.Services;

public sealed class AdminSurveyService
{
    private readonly AppDbContext _db;

    public AdminSurveyService(AppDbContext db) => _db = db;

    private Task<bool> HasAnyResponseAsync(Guid surveyId)
    {
        return _db.Responses.AsNoTracking().AnyAsync(r => r.SurveyId == surveyId);
    }


    public async Task<Result<Guid>> CreateAsync(CreateSurveyRequest request)
    {
        var v = SurveyAdminValidator.Validate(request);
        if (v.HasErrors) return Result<Guid>.Validation(v.ToDictionary());

        var title = request.Title.Trim();

        // Sorular var mı?
        var qCount = await _db.Questions.CountAsync(q => request.QuestionIds.Contains(q.Id));
        if (qCount != request.QuestionIds.Count)
            return Result<Guid>.Validation(new() { ["questionIds"] = ["QuestionIds içinde geçersiz id var."] });

        // Kullanıcılar var mı?
        var uCount = await _db.Users.CountAsync(u => request.UserIds.Contains(u.Id));
        if (uCount != request.UserIds.Count)
            return Result<Guid>.Validation(new() { ["userIds"] = ["UserIds içinde geçersiz id var."] });

        var survey = new Survey
        {
            Title = title,
            Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
            StartAtUtc = request.StartAtUtc,
            EndAtUtc = request.EndAtUtc,
            IsActive = request.IsActive
        };

        // Soruları order ile ekle (senin mevcut davranışın: 0..n)
        for (var i = 0; i < request.QuestionIds.Count; i++)
        {
            survey.SurveyQuestions.Add(new SurveyQuestion
            {
                QuestionId = request.QuestionIds[i],
                Order = i
            });
        }

        // Atamalar (distinct)
        foreach (var uid in request.UserIds.Distinct())
        {
            survey.Assignments.Add(new SurveyAssignment { UserId = uid });
        }

        _db.Surveys.Add(survey);
        await _db.SaveChangesAsync();

        return Result<Guid>.Ok(survey.Id);
    }

    public async Task<Result<List<SurveyListItemDto>>> ListAsync()
    {
        var list = await _db.Surveys
            .AsNoTracking()
            .OrderByDescending(s => s.CreatedAtUtc)
            .Select(s => new SurveyListItemDto(
                s.Id, s.Title, s.IsActive, s.StartAtUtc, s.EndAtUtc, s.CreatedAtUtc))
            .ToListAsync();

        return Result<List<SurveyListItemDto>>.Ok(list);
    }

    public async Task<Result<SurveyDetailDto>> GetByIdAsync(Guid id)
    {
        var s = await _db.Surveys
            .AsNoTracking()
            .Include(x => x.SurveyQuestions)
            .ThenInclude(sq => sq.Question)
            .ThenInclude(q => q.AnswerTemplate)
            .ThenInclude(t => t.Options)
            .Include(x => x.Assignments)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (s is null)
            return Result<SurveyDetailDto>.Fail("NotFound", "Survey bulunamadı.");

        var dto = new SurveyDetailDto(
            s.Id,
            s.Title,
            s.Description,
            s.IsActive,
            s.StartAtUtc,
            s.EndAtUtc,
            s.SurveyQuestions
                .OrderBy(x => x.Order)
                .Select(x => new QuestionInSurveyDto(
                    x.Order,
                    x.Question.Id,
                    x.Question.Text,
                    x.Question.AnswerTemplate.Id,
                    x.Question.AnswerTemplate.Name,
                    x.Question.AnswerTemplate.Options
                        .OrderBy(o => o.Order)
                        .Select(o => new TemplateOptionDto(o.Id, o.Text, o.Order))
                )),
            s.Assignments.Select(a => a.UserId)
        );

        return Result<SurveyDetailDto>.Ok(dto);
    }

    public async Task<Result<Guid>> UpdateAsync(Guid id, UpdateSurveyRequest request)
    {
        var v = SurveyAdminValidator.Validate(request);
        if (v.HasErrors) return Result<Guid>.Validation(v.ToDictionary());

        var s = await _db.Surveys.FirstOrDefaultAsync(x => x.Id == id);
        if (s is null)
            return Result<Guid>.Fail("NotFound", "Survey bulunamadı.");

        // Sorular var mı?
        var qCount = await _db.Questions.CountAsync(q => request.QuestionIds.Contains(q.Id));
        if (qCount != request.QuestionIds.Count)
            return Result<Guid>.Validation(new() { ["questionIds"] = ["QuestionIds içinde geçersiz id var."] });

        // Kullanıcılar var mı? (istersen burada sadece User rolü check'i de ekleriz)
        var uCount = await _db.Users.CountAsync(u => request.UserIds.Contains(u.Id));
        if (uCount != request.UserIds.Count)
            return Result<Guid>.Validation(new() { ["userIds"] = ["Sadece User rolüne atama yapılabilir."] });

        var answered = await HasAnyResponseAsync(id);
        if (answered)
        {
            return Result<Guid>.Fail(
                "Conflict",
                "Bu anket en az bir kişi tarafından cevaplandığı için düzenlenemez."
            );
        }


        // Survey scalar alanlar
        s.Title = request.Title.Trim();
        s.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
        s.StartAtUtc = request.StartAtUtc;
        s.EndAtUtc = request.EndAtUtc;
        s.IsActive = request.IsActive;

        // Join tabloları DB'den kesin sil: Clear() yerine RemoveRange
        var existingQuestions = await _db.SurveyQuestions
            .Where(x => x.SurveyId == id)
            .ToListAsync();

        var existingAssignments = await _db.SurveyAssignments
            .Where(x => x.SurveyId == id)
            .ToListAsync();

        _db.SurveyQuestions.RemoveRange(existingQuestions);
        _db.SurveyAssignments.RemoveRange(existingAssignments);

        // Yeniden ekle (order: UI sırasına göre)
        for (var i = 0; i < request.QuestionIds.Count; i++)
        {
            _db.SurveyQuestions.Add(new SurveyQuestion
            {
                SurveyId = id,
                QuestionId = request.QuestionIds[i],
                Order = i
            });
        }

        foreach (var uid in request.UserIds.Distinct())
        {
            _db.SurveyAssignments.Add(new SurveyAssignment
            {
                SurveyId = id,
                UserId = uid,
                AssignedAtUtc = DateTime.UtcNow
            });
        }

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            // Bunu artık "crash" yerine düzgün mesajla dönelim
            return Result<Guid>.Fail(
                "Conflict",
                "Kayıt güncellenirken değişmiş olabilir. Sayfayı yenileyip tekrar deneyin."
            );
        }

        return Result<Guid>.Ok(id);
    }


    public async Task<Result<string>> DeleteAsync(Guid id)
    {
        var s = await _db.Surveys.FirstOrDefaultAsync(x => x.Id == id);
        if (s is null) return Result<string>.Fail("NotFound", "Survey bulunamadı.");
        var answered = await HasAnyResponseAsync(id);
        if (answered)
        {
            return Result<string>.Fail(
                "Conflict",
                "Bu anket en az bir kişi tarafından cevaplandığı için silinemez."
            );
        }

        _db.Surveys.Remove(s);
        await _db.SaveChangesAsync();

        return Result<string>.Ok("Deleted");
    }
}