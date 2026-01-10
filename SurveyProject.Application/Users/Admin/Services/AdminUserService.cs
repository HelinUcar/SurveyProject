using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SurveyProject.Application.Common;
using SurveyProject.Application.Users.Admin.Models;
using SurveyProject.Core.Entities;
using SurveyProject.Core.Enums;
using SurveyProject.Infrastructure.Persistence;

namespace SurveyProject.Application.Users.Admin.Services;


/// Admin tarafındaki kullanıcı yönetimi iş kuralları burada.
/// API katmanı sadece HTTP ile konuşur, iş mantığı burada kalır.
public sealed class AdminUserService
{
    private readonly AppDbContext _db;

    // Şifre hashleme/doğrulama işlemi için güvenli hazır sınıf
    private readonly PasswordHasher<User> _hasher = new();

    public AdminUserService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<Result<List<AdminUserDto>>> ListAsync()
    {
        var users = await _db.Users
            .AsNoTracking()
            .OrderByDescending(u => u.CreatedAtUtc)
            .Select(u => new AdminUserDto(u.Id, u.Email, u.Role.ToString(), u.CreatedAtUtc))
            .ToListAsync();

        return Result<List<AdminUserDto>>.Ok(users);
    }

    public async Task<Result<AdminUserDto>> GetByIdAsync(Guid userId)
    {
        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user is null)
            return Result<AdminUserDto>.Fail("NotFound", "Kullanıcı bulunamadı.");

        return Result<AdminUserDto>.Ok(new AdminUserDto(user.Id, user.Email, user.Role.ToString(), user.CreatedAtUtc));
    }

    public async Task<Result<AdminUserDto>> CreateAsync(CreateUserRequest request)
    {
        // 1) VALIDATION (field-based)
        var v = new ValidationBag();

        // Email zorunlu + format + maxlen (DB kuralı: 256)
        if (string.IsNullOrWhiteSpace(request.Email))
        {
            v.Add("email", "Email zorunludur.");
        }
        else
        {
            var email = request.Email.Trim();

            if (email.Length > 256)
                v.Add("email", "Email en fazla 256 karakter olabilir.");

            if (!EmailValidator.IsValid(email))
                v.Add("email", "Geçerli bir email adresi giriniz.");
        }

        // Şifre zorunlu (Create'te)
        if (string.IsNullOrWhiteSpace(request.Password))
        {
            v.Add("password", "Şifre zorunludur.");
        }
        else
        {
            // Basit bir minimum kural (istersen daha sonra güçlendiririz)
            if (request.Password.Length < 6)
                v.Add("password", "Şifre en az 6 karakter olmalıdır.");
        }

        // Role kontrolü
        if (!TryParseRole(request.Role, out var role))
            v.Add("role", "Role 'Admin' veya 'User' olmalıdır.");

        if (v.HasErrors)
            return Result<AdminUserDto>.Validation(v.ToDictionary());

        // Normalize edilmiş email 
        var normalizedEmail = request.Email!.Trim();

    
        // 2) BUSINESS RULES
        // Email unique mi?
        var exists = await _db.Users.AnyAsync(u => u.Email == normalizedEmail);
        if (exists)
        {
            // Unique ihlali de alan bazlı dönebilir
            return Result<AdminUserDto>.Validation(new Dictionary<string, string[]>
            {
                ["email"] = new[] { "Bu email zaten kayıtlı." }
            });
        }
        
        // 3) CREATE USER
        var user = new User
        {
            Email = normalizedEmail,
            Role = role
        };

        // Şifreyi düz metin saklamıyoruz → hash saklıyoruz
        user.PasswordHash = _hasher.HashPassword(user, request.Password!);

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Result<AdminUserDto>.Ok(new AdminUserDto(user.Id, user.Email, user.Role.ToString(), user.CreatedAtUtc));
    }

    public async Task<Result<AdminUserDto>> UpdateAsync(Guid userId, UpdateUserRequest request)
    {
    
        // 1) VALIDATION (field-based)
        var v = new ValidationBag();

        // Email zorunlu + format + maxlen
        if (string.IsNullOrWhiteSpace(request.Email))
        {
            v.Add("email", "Email zorunludur.");
        }
        else
        {
            var email = request.Email.Trim();

            if (email.Length > 256)
                v.Add("email", "Email en fazla 256 karakter olabilir.");

            if (!EmailValidator.IsValid(email))
                v.Add("email", "Geçerli bir email adresi giriniz.");
        }

        // Role kontrolü
        if (!TryParseRole(request.Role, out var role))
            v.Add("role", "Role 'Admin' veya 'User' olmalıdır.");

        // Şifre Update'te opsiyonel: boşsa değiştirme, doluysa kural uygula
        if (!string.IsNullOrWhiteSpace(request.Password) && request.Password.Length < 6)
            v.Add("password", "Şifre en az 6 karakter olmalıdır.");

        if (v.HasErrors)
            return Result<AdminUserDto>.Validation(v.ToDictionary());

        var normalizedEmail = request.Email!.Trim();

       
        // 2) USER EXISTS?
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user is null)
            return Result<AdminUserDto>.Fail("NotFound", "Kullanıcı bulunamadı.");

  
        // 3) BUSINESS RULES
        // Email değişiyorsa unique kontrolü
        if (!string.Equals(user.Email, normalizedEmail, StringComparison.Ordinal))
        {
            var exists = await _db.Users.AnyAsync(u => u.Email == normalizedEmail && u.Id != userId);
            if (exists)
            {
                return Result<AdminUserDto>.Validation(new Dictionary<string, string[]>
                {
                    ["email"] = new[] { "Bu email zaten kayıtlı." }
                });
            }

            user.Email = normalizedEmail;
        }

        // Role güncelle
        user.Role = role;

        // Şifre girildiyse hashleyip güncelle
        if (!string.IsNullOrWhiteSpace(request.Password))
        {
            user.PasswordHash = _hasher.HashPassword(user, request.Password);
        }

        await _db.SaveChangesAsync();

        return Result<AdminUserDto>.Ok(new AdminUserDto(user.Id, user.Email, user.Role.ToString(), user.CreatedAtUtc));
    }

    public async Task<Result<string>> DeleteAsync(Guid actorAdminId, Guid targetUserId)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == targetUserId);
        if (user is null)
            return Result<string>.Fail("NotFound", "Kullanıcı bulunamadı.");

        // İş kuralı: Admin kendini silemesin
        if (actorAdminId == targetUserId)
            return Result<string>.Fail("Forbidden", "Admin kendini silemez.");

        _db.Users.Remove(user);
        await _db.SaveChangesAsync();

        return Result<string>.Ok("Deleted");
    }


    /// Role string -> enum dönüşümü (Admin/User)
    private static bool TryParseRole(string roleText, out UserRole role)
    {
        role = UserRole.User;
        if (string.IsNullOrWhiteSpace(roleText)) return false;

        if (roleText.Equals("Admin", StringComparison.OrdinalIgnoreCase))
        {
            role = UserRole.Admin;
            return true;
        }

        if (roleText.Equals("User", StringComparison.OrdinalIgnoreCase))
        {
            role = UserRole.User;
            return true;
        }

        return false;
    }
}
