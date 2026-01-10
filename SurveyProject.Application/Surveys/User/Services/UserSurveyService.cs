using Microsoft.EntityFrameworkCore;
using SurveyProject.Application.Common;
using SurveyProject.Application.Surveys.User.Models;
using SurveyProject.Core.Entities;
using SurveyProject.Infrastructure.Persistence;

namespace SurveyProject.Application.Surveys.User.Services;

public sealed class UserSurveyService
{
    private readonly AppDbContext _db;

    public UserSurveyService(AppDbContext db) => _db = db;

    public async Task<Result<List<UserSurveyListItemDto>>> ListAssignedActiveAsync(Guid userId)
    {
        var now = DateTime.UtcNow;

        // 1) DB tarafında çevrilebilir şekilde select (primitive alanlar)
        var rows = await _db.SurveyAssignments
            .AsNoTracking()
            .Where(a => a.UserId == userId)
            .Select(a => new
            {
                a.Survey.Id,
                a.Survey.Title,
                a.Survey.Description,
                a.Survey.StartAtUtc,
                a.Survey.EndAtUtc,
                a.Survey.IsActive,
                a.AssignedAtUtc,

                // EF bunu çevirebilir (correlated subquery)
                IsSubmitted = _db.Responses.Any(r => r.SurveyId == a.SurveyId && r.UserId == userId)
            })
            // 2) Sıralama primitive alanla
            .OrderByDescending(x => x.AssignedAtUtc)
            .ToListAsync();

        // 3) DTO mapping client-side (artık sorun yok)
        var list = rows
            .Select(x => new UserSurveyListItemDto(
                x.Id,
                x.Title,
                x.Description,
                x.StartAtUtc,
                x.EndAtUtc,
                x.IsActive,
                x.AssignedAtUtc,
                x.IsSubmitted
            ))
            .ToList();

        return Result<List<UserSurveyListItemDto>>.Ok(list);
    }


    public async Task<Result<UserSurveyDetailDto>> GetAssignedSurveyAsync(Guid userId, Guid surveyId)
    {
        var now = DateTime.UtcNow;

        var assigned = await _db.SurveyAssignments.AnyAsync(a =>
            a.SurveyId == surveyId &&
            a.UserId == userId &&
            a.Survey.IsActive &&
            a.Survey.StartAtUtc <= now && now <= a.Survey.EndAtUtc);

        if (!assigned)
            return Result<UserSurveyDetailDto>.Fail("NotFound",
                "Bu anket size atanmadı ya da aktif/tarih aralığı uygun değil.");

        var s = await _db.Surveys
            .AsNoTracking()
            .Include(x => x.SurveyQuestions)
            .ThenInclude(sq => sq.Question)
            .ThenInclude(q => q.AnswerTemplate)
            .ThenInclude(t => t.Options)
            .FirstOrDefaultAsync(x => x.Id == surveyId);

        if (s is null)
            return Result<UserSurveyDetailDto>.Fail("NotFound", "Survey bulunamadı.");

        var dto = new UserSurveyDetailDto(
            s.Id,
            s.Title,
            s.Description,
            s.StartAtUtc,
            s.EndAtUtc,
            s.IsActive,
            s.SurveyQuestions.OrderBy(q => q.Order).Select(q => new UserSurveyQuestionDto(
                q.Order,
                q.Question.Id,
                q.Question.Text,
                q.Question.AnswerTemplate.Options
                    .OrderBy(o => o.Order)
                    .Select(o => new UserOptionDto(o.Id, o.Text, o.Order))
            ))
        );

        return Result<UserSurveyDetailDto>.Ok(dto);
    }

    public async Task<Result<Guid>> SubmitAsync(Guid userId, Guid surveyId, SubmitSurveyRequest req)
    {
        var now = DateTime.UtcNow;

        // atanmış + aktif + tarih kontrol
        var assigned = await _db.SurveyAssignments.AnyAsync(a =>
            a.SurveyId == surveyId &&
            a.UserId == userId &&
            a.Survey.IsActive &&
            a.Survey.StartAtUtc <= now && now <= a.Survey.EndAtUtc);

        if (!assigned)
            return Result<Guid>.Validation(new()
                { ["survey"] = ["Bu anket size atanmadı ya da aktif/tarih aralığı uygun değil."] });

        // daha önce doldurdu mu?
        var already = await _db.Responses.AnyAsync(r => r.SurveyId == surveyId && r.UserId == userId);
        if (already)
            return Result<Guid>.Fail("Conflict", "Bu anket daha önce doldurulmuş.");

        if (req.Answers is null || req.Answers.Count == 0)
            return Result<Guid>.Validation(new() { ["answers"] = ["Cevaplar boş olamaz."] });

        // Survey sorularını çek
        var surveyQuestionIds = await _db.SurveyQuestions
            .Where(sq => sq.SurveyId == surveyId)
            .Select(sq => sq.QuestionId)
            .ToListAsync();

        // duplicate soru var mı?
        if (req.Answers.Select(a => a.QuestionId).Distinct().Count() != req.Answers.Count)
            return Result<Guid>.Validation(new() { ["answers"] = ["Aynı soru için birden fazla cevap gönderilemez."] });

        // sorular survey’e ait mi?
        if (req.Answers.Any(a => !surveyQuestionIds.Contains(a.QuestionId)))
            return Result<Guid>.Validation(new()
                { ["answers"] = ["Gönderilen sorulardan en az biri bu ankete ait değil."] });
        // 1) Her soru cevaplanmış mı? (boş gönderme engeli)
        var validation = new ValidationBag();

        var answeredIds = req.Answers.Select(a => a.QuestionId).ToHashSet();

        foreach (var qid in surveyQuestionIds)
        {
            if (!answeredIds.Contains(qid))
            {
                validation.Add($"questions.{qid}", "Bu soru boş bırakılamaz.");
            }
        }

        // 2) SelectedOptionId boş mu? (Guid.Empty gibi)
        foreach (var a in req.Answers)
        {
            if (a.SelectedOptionId == Guid.Empty)
            {
                validation.Add($"questions.{a.QuestionId}", "Bir seçenek seçilmelidir.");
            }
        }

        if (validation.HasErrors)
        {
            return Result<Guid>.Validation(validation.ToDictionary());
        }


        // option doğrulama: sadece ilgili soruların template optionlarını çek (optimizasyon)
        var qIds = req.Answers.Select(a => a.QuestionId).ToList();

        var validPairs = await (
            from q in _db.Questions
            join o in _db.AnswerTemplateOptions on q.AnswerTemplateId equals o.AnswerTemplateId
            where qIds.Contains(q.Id)
            select new { q.Id, OptionId = o.Id }
        ).ToListAsync();

        var validSet = validPairs
            .Select(x => (QuestionId: x.Id, x.OptionId))
            .ToHashSet();

        if (req.Answers.Any(a => !validSet.Contains((a.QuestionId, a.SelectedOptionId))))
        {
            return Result<Guid>.Validation(new()
            {
                ["answers"] = ["Seçilen şıklardan en az biri ilgili soruya ait değil."]
            });
        }


        var response = new Response
        {
            SurveyId = surveyId,
            UserId = userId,
            CreatedAtUtc = DateTime.UtcNow,
            Answers = req.Answers.Select(a => new Answer
            {
                QuestionId = a.QuestionId,
                SelectedOptionId = a.SelectedOptionId
            }).ToList()
        };

        _db.Responses.Add(response);

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Result<Guid>.Fail("Conflict", "Bu anket daha önce doldurulmuş.");
        }

        return Result<Guid>.Ok(response.Id);
    }
}