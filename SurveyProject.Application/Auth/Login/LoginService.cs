using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SurveyProject.Application.Common;
using SurveyProject.Core.Abstractions;
using SurveyProject.Core.Entities;
using SurveyProject.Infrastructure.Persistence;


namespace SurveyProject.Application.Auth.Login;

/// Kullanıcı giriş (login) işlemlerini yöneten servis.
/// Tüm doğrulamalar backend tarafında yapılır.
public sealed class LoginService
{
    private readonly AppDbContext _db;
    private readonly IJwtTokenService _jwt;

    // ASP.NET Identity'nin hazır ve güvenli şifre doğrulayıcısı
    private readonly PasswordHasher<User> _hasher = new();

    public LoginService(AppDbContext db, IJwtTokenService jwt)
    {
        _db = db;
        _jwt = jwt;
    }

    /// Kullanıcı giriş işlemi
    public async Task<Result<LoginResponse>> LoginAsync(LoginRequest request)
    {
        // 1) VALIDATION 
        var validation = new ValidationBag();

        // Email boş mu?
        if (string.IsNullOrWhiteSpace(request.Email))
        {
            validation.Add("email", "Email zorunludur.");
        }
        else
        {
            var email = request.Email.Trim();

            // Email uzunluğu DB kuralına uygun mu?
            if (email.Length > 256)
                validation.Add("email", "Email en fazla 256 karakter olabilir.");

            // Email gerçekten email mi?
            if (!EmailValidator.IsValid(email))
                validation.Add("email", "Geçerli bir email adresi giriniz.");
        }

        // Şifre boş mu?
        if (string.IsNullOrWhiteSpace(request.Password))
        {
            validation.Add("password", "Şifre zorunludur.");
        }

        // Eğer validation hatası varsa direkt dön
        if (validation.HasErrors)
        {
            return Result<LoginResponse>.Validation(validation.ToDictionary());
        }

        // Normalize edilmiş email (trim)
        var normalizedEmail = request.Email!.Trim();


        // 2) KULLANICIYI BUL
        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail);

        // Email yanlışsa şifreye hiç bakma (security best practice)
        if (user is null)
        {
            return Result<LoginResponse>.Fail(
                "InvalidCredentials",
                "Email veya şifre hatalı."
            );
        }


        // 3) ŞİFRE DOĞRULAMA
        var verifyResult = _hasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            request.Password!
        );

        if (verifyResult == PasswordVerificationResult.Failed)
        {
            return Result<LoginResponse>.Fail(
                "InvalidCredentials",
                "Email veya şifre hatalı."
            );
        }

        // 4) JWT TOKEN ÜRET
        var token = _jwt.CreateToken(user);

        // 5) BAŞARILI RESPONSE
        return Result<LoginResponse>.Ok(
            new LoginResponse(
                token,
                new LoginUserDto(
                    user.Id,
                    user.Email,
                    user.Role.ToString()
                )
            )
        );

    }
}