using Microsoft.EntityFrameworkCore;
using SurveyProject.Application.AnswerTemplates.Admin.Models;
using SurveyProject.Application.Common;
using SurveyProject.Infrastructure.Persistence;
using SurveyProject.Core.Entities;
using SurveyProject.Application.AnswerTemplates.Admin.Validation;


namespace SurveyProject.Application.AnswerTemplates.Admin.Services;

/// Admin cevap şablonu yönetimi (CRUD).
/// Tüm iş kuralları + validation burada.
public sealed class AdminAnswerTemplateService
{
    private readonly AppDbContext _db;

    public AdminAnswerTemplateService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<Result<List<AnswerTemplateDto>>> ListAsync()
    {
        var list = await _db.AnswerTemplates
            .AsNoTracking()
            .Include(t => t.Options)
            .OrderByDescending(t => t.CreatedAtUtc)
            .Select(t => new AnswerTemplateDto(
                t.Id,
                t.Name,
                t.CreatedAtUtc,
                t.Options
                    .OrderBy(o => o.Order)
                    .Select(o => new AnswerTemplateOptionDto(o.Id, o.Text, o.Order))
                    .ToList()
            ))
            .ToListAsync();

        return Result<List<AnswerTemplateDto>>.Ok(list);
    }

    public async Task<Result<AnswerTemplateDto>> GetByIdAsync(Guid id)
    {
        var t = await _db.AnswerTemplates
            .AsNoTracking()
            .Include(x => x.Options)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (t is null)
            return Result<AnswerTemplateDto>.Fail("NotFound", "Şablon bulunamadı.");

        var dto = new AnswerTemplateDto(
            t.Id,
            t.Name,
            t.CreatedAtUtc,
            t.Options.OrderBy(o => o.Order)
                .Select(o => new AnswerTemplateOptionDto(o.Id, o.Text, o.Order))
                .ToList()
        );

        return Result<AnswerTemplateDto>.Ok(dto);
    }

    public async Task<Result<AnswerTemplateDto>> CreateAsync(CreateAnswerTemplateRequest req)
    {
        var v = AnswerTemplateValidator.Validate(req.Name, req.Options);

        if (v.HasErrors)
            return Result<AnswerTemplateDto>.Validation(v.ToDictionary());

        var t = new AnswerTemplate
        {
            Id = Guid.NewGuid(),
            Name = req.Name.Trim(),
            CreatedAtUtc = DateTime.UtcNow,
            Options = new List<AnswerTemplateOption>()
        };

        for (var i = 0; i < req.Options.Count; i++)
        {
            t.Options.Add(new AnswerTemplateOption
            {
                Id = Guid.NewGuid(),
                AnswerTemplateId = t.Id,
                Text = req.Options[i].Trim(),
                Order = i + 1
            });
        }

        _db.AnswerTemplates.Add(t);
        await _db.SaveChangesAsync();

        var dto = new AnswerTemplateDto(
            t.Id,
            t.Name,
            t.CreatedAtUtc,
            t.Options
                .OrderBy(o => o.Order)
                .Select(o => new AnswerTemplateOptionDto(
                    o.Id,
                    o.Text,
                    o.Order
                ))
                .ToList()
        );

        return Result<AnswerTemplateDto>.Ok(dto);
    }

    public async Task<Result<AnswerTemplateDto>> UpdateAsync(Guid id, UpdateAnswerTemplateRequest request)
{
    // 1) VALIDATION (senin validator imzana göre)
    var v = AnswerTemplateValidator.Validate(request.Name, request.Options);
    if (v.HasErrors)
        return Result<AnswerTemplateDto>.Validation(v.ToDictionary());

    // 2) Template var mı?
    var template = await _db.AnswerTemplates
        .FirstOrDefaultAsync(t => t.Id == id);

    if (template is null)
        return Result<AnswerTemplateDto>.Fail("NotFound", "Şablon bulunamadı.");

    // 3) BUSINESS RULE: cevaplanmışsa güncellenemez
    var usedInAnswers = await (
        from a in _db.Answers.AsNoTracking()
        join o in _db.AnswerTemplateOptions.AsNoTracking()
            on a.SelectedOptionId equals o.Id
        where o.AnswerTemplateId == id
        select a.Id
    ).AnyAsync();

    if (usedInAnswers)
        return Result<AnswerTemplateDto>.Fail(
            "Conflict",
            "Bu şablon cevaplanmış anketlerde kullanıldığı için güncellenemez."
        );

    // 4) Normalize incoming options (trim)
    var incoming = request.Options
        .Select(x => x.Trim())
        .Where(x => !string.IsNullOrWhiteSpace(x))
        .ToList();

    // Validator zaten 2-4 kontrol ediyor ama ekstra güvenlik:
    if (incoming.Count < 2 || incoming.Count > 4)
        return Result<AnswerTemplateDto>.Validation(new()
        {
            ["options"] = ["Şık sayısı 2 ile 4 arasında olmalıdır."]
        });

    // 5) Transaction ile: isim + şıklar birlikte atomik güncellensin
    await using var tx = await _db.Database.BeginTransactionAsync();

    try
    {
        // 5.1) Template name
        template.Name = request.Name.Trim();

        // 5.2) Eski şıkları DB’den tek komutla sil
        await _db.AnswerTemplateOptions
            .Where(o => o.AnswerTemplateId == id)
            .ExecuteDeleteAsync();

        // 5.3) Yeni şıkları sırasına göre ekle (Order = index+1)
        for (var i = 0; i < incoming.Count; i++)
        {
            _db.AnswerTemplateOptions.Add(new AnswerTemplateOption
            {
                Id = Guid.NewGuid(),
                AnswerTemplateId = id,
                Text = incoming[i],
                Order = i + 1
            });
        }

        await _db.SaveChangesAsync();
        await tx.CommitAsync();
    }
    catch (DbUpdateConcurrencyException)
    {
        await tx.RollbackAsync();
        return Result<AnswerTemplateDto>.Fail(
            "Conflict",
            "Kayıt güncellenirken değişmiş olabilir. Sayfayı yenileyip tekrar deneyin."
        );
    }
    catch (DbUpdateException)
    {
        await tx.RollbackAsync();
        return Result<AnswerTemplateDto>.Fail(
            "Conflict",
            "Şıklar kaydedilirken veritabanı kuralı nedeniyle güncelleme yapılamadı."
        );
    }

    // 6) DTO’yu DB’den yeniden çekip dön (en temiz ve doğru)
    var dto = await _db.AnswerTemplates
        .AsNoTracking()
        .Where(t => t.Id == id)
        .Select(t => new AnswerTemplateDto(
            t.Id,
            t.Name,
            t.CreatedAtUtc,
            _db.AnswerTemplateOptions
                .Where(o => o.AnswerTemplateId == t.Id)
                .OrderBy(o => o.Order)
                .Select(o => new AnswerTemplateOptionDto(o.Id, o.Text, o.Order))
                .ToList()
        ))
        .FirstAsync();

    return Result<AnswerTemplateDto>.Ok(dto);
}



    public async Task<Result<string>> DeleteAsync(Guid id)
    {
        var t = await _db.AnswerTemplates
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id);

        if (t is null)
            return Result<string>.Fail("NotFound", "Şablon bulunamadı.");

        // Cevaplarda kullanılmış mı? (Template'e bağlı optionlar Answers'ta geçiyor mu?)
        var usedInAnswers = await (
            from a in _db.Answers.AsNoTracking()
            join o in _db.AnswerTemplateOptions.AsNoTracking()
                on a.SelectedOptionId equals o.Id
            where o.AnswerTemplateId == id
            select a.Id
        ).AnyAsync();

        if (usedInAnswers)
            return Result<string>.Fail(
                "Conflict",
                "Bu şablon cevaplanmış anketlerde kullanıldığı için silinemez."
            );

        // Kullanılmıyorsa: önce şıkları sil (DB şişmesin)
        await _db.AnswerTemplateOptions
            .Where(o => o.AnswerTemplateId == id)
            .ExecuteDeleteAsync();

        // Sonra template'i sil
        await _db.AnswerTemplates
            .Where(x => x.Id == id)
            .ExecuteDeleteAsync();

        return Result<string>.Ok("Deleted");
    }
}