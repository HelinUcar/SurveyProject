using Microsoft.EntityFrameworkCore;
using SurveyProject.Application.Common;
using SurveyProject.Application.Reports.Admin.Models;
using SurveyProject.Infrastructure.Persistence;

namespace SurveyProject.Application.Reports.Admin.Services;

public sealed class AdminReportService
{
    private readonly AppDbContext _db;
    public AdminReportService(AppDbContext db) => _db = db;

    public async Task<Result<List<ReportSurveyListItemDto>>> ListSurveysAsync(
        string? search,
        bool? isActive,
        DateTime? fromUtc,
        DateTime? toUtc
    )
    {
        var q = _db.Surveys.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim();
            q = q.Where(x => x.Title.Contains(s));
        }

        if (isActive is not null)
            q = q.Where(x => x.IsActive == isActive.Value);

        if (fromUtc is not null)
            q = q.Where(x => x.StartAtUtc >= fromUtc.Value);

        if (toUtc is not null)
            q = q.Where(x => x.EndAtUtc <= toUtc.Value);

        // Not: SubmittedCount için subquery var ama bu ölçekte OK.
        var list = await q
            .OrderByDescending(x => x.CreatedAtUtc)
            .Select(x => new
            {
                x.Id,
                x.Title,
                x.IsActive,
                x.StartAtUtc,
                x.EndAtUtc,
                x.CreatedAtUtc,
                AssignedCount = x.Assignments.Count,
                SubmittedCount = _db.Responses.Count(r => r.SurveyId == x.Id)
            })
            .ToListAsync();

        var dto = list.Select(x =>
        {
            var rate = x.AssignedCount == 0 ? 0m : (decimal)x.SubmittedCount / x.AssignedCount;
            return new ReportSurveyListItemDto(
                x.Id,
                x.Title,
                x.IsActive,
                x.StartAtUtc,
                x.EndAtUtc,
                x.CreatedAtUtc,
                x.AssignedCount,
                x.SubmittedCount,
                rate
            );
        }).ToList();

        return Result<List<ReportSurveyListItemDto>>.Ok(dto);
    }

    public async Task<Result<ReportSurveyUsersDto>> SurveyUsersAsync(Guid surveyId)
    {
        var survey = await _db.Surveys
            .AsNoTracking()
            .Select(s => new ReportSurveyBriefDto(s.Id, s.Title, s.IsActive, s.StartAtUtc, s.EndAtUtc))
            .FirstOrDefaultAsync(s => s.Id == surveyId);

        if (survey is null)
            return Result<ReportSurveyUsersDto>.Fail("NotFound", "Survey bulunamadı.");

        var assignedUsers = await _db.SurveyAssignments
            .AsNoTracking()
            .Where(a => a.SurveyId == surveyId)
            .Select(a => new { a.UserId, Email = a.User.Email, a.AssignedAtUtc })
            .ToListAsync();

        var submittedUsers = await _db.Responses
            .AsNoTracking()
            .Where(r => r.SurveyId == surveyId)
            .Select(r => new { r.UserId, Email = r.User.Email, r.CreatedAtUtc })
            .ToListAsync();

        var submittedIds = submittedUsers.Select(x => x.UserId).ToHashSet();

        var submittedDtos = submittedUsers
            .OrderByDescending(x => x.CreatedAtUtc)
            .Select(x => new ReportSubmittedUserDto(x.UserId, x.Email, x.CreatedAtUtc))
            .ToList();

        var notSubmittedDtos = assignedUsers
            .Where(x => !submittedIds.Contains(x.UserId))
            .OrderByDescending(x => x.AssignedAtUtc)
            .Select(x => new ReportNotSubmittedUserDto(x.UserId, x.Email, x.AssignedAtUtc))
            .ToList();

        return Result<ReportSurveyUsersDto>.Ok(
            new ReportSurveyUsersDto(survey, submittedDtos, notSubmittedDtos)
        );
    }

    public async Task<Result<ReportUserAnswersDto>> UserAnswersAsync(Guid surveyId, Guid userId)
    {
        var response = await _db.Responses
            .AsNoTracking()
            .Include(r => r.Answers).ThenInclude(a => a.Question)
            .Include(r => r.Answers).ThenInclude(a => a.SelectedOption)
            .FirstOrDefaultAsync(r => r.SurveyId == surveyId && r.UserId == userId);

        if (response is null)
            return Result<ReportUserAnswersDto>.Fail("NotFound", "Bu kullanıcı bu anketi henüz doldurmamış.");

        var answers = response.Answers
            .Select(a => new ReportAnswerDto(
                a.QuestionId,
                a.Question.Text,
                a.SelectedOptionId,
                a.SelectedOption.Text
            ))
            .ToList();

        return Result<ReportUserAnswersDto>.Ok(
            new ReportUserAnswersDto(response.Id, response.SurveyId, response.UserId, response.CreatedAtUtc, answers)
        );
    }

    public async Task<Result<ReportSurveyStatsDto>> SurveyStatsAsync(Guid surveyId)
    {
        var survey = await _db.Surveys
            .AsNoTracking()
            .Select(s => new { s.Id, s.Title })
            .FirstOrDefaultAsync(s => s.Id == surveyId);

        if (survey is null)
            return Result<ReportSurveyStatsDto>.Fail("NotFound", "Survey bulunamadı.");

        var assignedCount = await _db.SurveyAssignments
            .AsNoTracking()
            .CountAsync(a => a.SurveyId == surveyId);

        var submittedQ = _db.Responses.AsNoTracking().Where(r => r.SurveyId == surveyId);

        var submittedCount = await submittedQ.CountAsync();
        var first = await submittedQ.MinAsync(r => (DateTime?)r.CreatedAtUtc);
        var last = await submittedQ.MaxAsync(r => (DateTime?)r.CreatedAtUtc);

        var rate = assignedCount == 0 ? 0m : (decimal)submittedCount / assignedCount;

        return Result<ReportSurveyStatsDto>.Ok(
            new ReportSurveyStatsDto(surveyId, survey.Title, assignedCount, submittedCount, rate, first, last)
        );
    }

    public async Task<Result<List<ReportQuestionStatsDto>>> SurveyQuestionStatsAsync(Guid surveyId)
    {
        // Answer entity: single choice seçili option var. :contentReference[oaicite:4]{index=4}
        var rows = await _db.Answers
            .AsNoTracking()
            .Where(a => a.Response.SurveyId == surveyId)
            .GroupBy(a => new { a.QuestionId, a.SelectedOptionId })
            .Select(g => new { g.Key.QuestionId, g.Key.SelectedOptionId, Count = g.Count() })
            .ToListAsync();

        // question text map
        var questionMap = await _db.Questions.AsNoTracking()
            .ToDictionaryAsync(q => q.Id, q => q.Text);

        // option text map
        var optionMap = await _db.AnswerTemplateOptions.AsNoTracking()
            .ToDictionaryAsync(o => o.Id, o => o.Text);

        var result = rows
            .GroupBy(x => x.QuestionId)
            .Select(qg =>
            {
                var total = qg.Sum(x => x.Count);
                var options = qg.Select(x =>
                {
                    var ratio = total == 0 ? 0m : (decimal)x.Count / total;
                    return new ReportOptionStatDto(
                        x.SelectedOptionId,
                        optionMap.TryGetValue(x.SelectedOptionId, out var ot) ? ot : "(unknown)",
                        x.Count,
                        ratio
                    );
                }).OrderByDescending(o => o.Count).ToList();

                return new ReportQuestionStatsDto(
                    qg.Key,
                    questionMap.TryGetValue(qg.Key, out var qt) ? qt : "(unknown)",
                    total,
                    options
                );
            })
            .ToList();

        return Result<List<ReportQuestionStatsDto>>.Ok(result);
    }
    

    // Datatable için pagination + search
    public async Task<Result<PagedResult<ReportSubmissionListItemDto>>> SurveySubmissionsAsync(
        Guid surveyId,
        int page,
        int pageSize,
        string? q
    )
    {
        page = page <= 0 ? 1 : page;
        pageSize = pageSize <= 0 ? 20 : Math.Min(pageSize, 200);

        var query = _db.Responses
            .AsNoTracking()
            .Where(r => r.SurveyId == surveyId);

        if (!string.IsNullOrWhiteSpace(q))
        {
            var s = q.Trim();
            query = query.Where(r => r.User.Email.Contains(s));
        }

        var total = await query.CountAsync();

        var items = await query
            .OrderByDescending(r => r.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new ReportSubmissionListItemDto(
                r.Id,
                r.UserId,
                r.User.Email,
                r.CreatedAtUtc
            ))
            .ToListAsync();

        return Result<PagedResult<ReportSubmissionListItemDto>>.Ok(
            new PagedResult<ReportSubmissionListItemDto>(items, total, page, pageSize)
        );
    }
    
    
    
}
