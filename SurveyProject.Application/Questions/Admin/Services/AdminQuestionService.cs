using Microsoft.EntityFrameworkCore;
using SurveyProject.Application.Common;
using SurveyProject.Application.Questions.Admin.Models;
using SurveyProject.Application.Questions.Admin.Validation;
using SurveyProject.Infrastructure.Persistence;
using SurveyProject.Core.Entities;

namespace SurveyProject.Application.Questions.Admin.Services;

public sealed class AdminQuestionService
{
    private readonly AppDbContext _db;

    public AdminQuestionService(AppDbContext db)
    {
        _db = db;
    }

    // LIST (senin endpoint ile aynı: id/text/templateId/createdAt)
    public async Task<Result<List<QuestionListItemDto>>> ListAsync()
    {
        var list = await _db.Questions
            .AsNoTracking()
            .OrderByDescending(q => q.CreatedAtUtc)
            .Select(q => new QuestionListItemDto(q.Id, q.Text, q.AnswerTemplateId, q.CreatedAtUtc))
            .ToListAsync();

        return Result<List<QuestionListItemDto>>.Ok(list);
    }

    // GET BY ID (senin endpoint ile aynı: template + options detay)
    public async Task<Result<QuestionDetailDto>> GetByIdAsync(Guid id)
    {
        var q = await _db.Questions
            .AsNoTracking()
            .Include(x => x.AnswerTemplate)
            .ThenInclude(t => t.Options)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (q is null)
            return Result<QuestionDetailDto>.Fail("NotFound", "Soru bulunamadı.");

        var dto = new QuestionDetailDto(
            q.Id,
            q.Text,
            new AnswerTemplateBriefDto(
                q.AnswerTemplate.Id,
                q.AnswerTemplate.Name,
                q.AnswerTemplate.Options
                    .OrderBy(o => o.Order)
                    .Select(o => new AnswerTemplateOptionDto(o.Id, o.Text, o.Order))
                    .ToList()
            )
        );

        return Result<QuestionDetailDto>.Ok(dto);
    }

    // CREATE (senin endpoint ile aynı iş kuralları: text required + template exists)
    public async Task<Result<Guid>> CreateAsync(CreateQuestionRequest request)
    {
        var v = QuestionValidator.Validate(request.Text, request.AnswerTemplateId);
        if (v.HasErrors)
            return Result<Guid>.Validation(v.ToDictionary());

        var text = request.Text.Trim();

        // Template gerçekten var mı?
        var templateExists = await _db.AnswerTemplates.AnyAsync(t => t.Id == request.AnswerTemplateId);
        if (!templateExists)
        {
            return Result<Guid>.Validation(new Dictionary<string, string[]>
            {
                ["answerTemplateId"] = new[] { "Cevap şablonu geçersiz." }
            });
        }

        var q = new Question
        {
            Text = text,
            AnswerTemplateId = request.AnswerTemplateId
        };

        _db.Questions.Add(q);
        await _db.SaveChangesAsync();

        return Result<Guid>.Ok(q.Id);
    }

    // UPDATE (senin endpoint ile aynı)
    public async Task<Result<Guid>> UpdateAsync(Guid id, UpdateQuestionRequest request)
    {
        var v = QuestionValidator.Validate(request.Text, request.AnswerTemplateId);
        if (v.HasErrors)
            return Result<Guid>.Validation(v.ToDictionary());

        var q = await _db.Questions.FirstOrDefaultAsync(x => x.Id == id);
        if (q is null)
            return Result<Guid>.Fail("NotFound", "Soru bulunamadı.");

        // BUSINESS RULE: cevaplandıysa değiştirilemez
        var usedInAnswers = await _db.Answers
            .AsNoTracking()
            .AnyAsync(a => a.QuestionId == id);

        if (usedInAnswers)
        {
            return Result<Guid>.Fail(
                "Conflict",
                "Bu soru cevaplanmış anketlerde kullanıldığı için güncellenemez."
            );
        }


        var templateExists = await _db.AnswerTemplates.AnyAsync(t => t.Id == request.AnswerTemplateId);
        if (!templateExists)
        {
            return Result<Guid>.Validation(new Dictionary<string, string[]>
            {
                ["answerTemplateId"] = new[] { "Cevap şablonu geçersiz." }
            });
        }

        q.Text = request.Text.Trim();
        q.AnswerTemplateId = request.AnswerTemplateId;

        await _db.SaveChangesAsync();

        return Result<Guid>.Ok(q.Id);
    }

    // DELETE (senin endpoint ile aynı)
    public async Task<Result<string>> DeleteAsync(Guid id)
    {
        var q = await _db.Questions.FirstOrDefaultAsync(x => x.Id == id);
        if (q is null)
            return Result<string>.Fail("NotFound", "Soru bulunamadı.");
        
        // BUSINESS RULE: ankete eklendiyse silinemez
        var usedInSurvey = await _db.SurveyQuestions
            .AsNoTracking()
            .AnyAsync(sq => sq.QuestionId == id);

        if (usedInSurvey)
        {
            return Result<string>.Fail(
                "Conflict",
                "Bu soru bir ankette kullanıldığı için silinemez."
            );
        }


        _db.Questions.Remove(q);
        await _db.SaveChangesAsync();

        return Result<string>.Ok("Deleted");
    }
}