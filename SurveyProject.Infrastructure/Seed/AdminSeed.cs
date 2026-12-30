using Microsoft.AspNetCore.Identity; //şifre hashleme işleminde PasswordHasher kullanılacak
using Microsoft.EntityFrameworkCore; 
using Microsoft.Extensions.Configuration;
using SurveyProject.Core.Entities;
using SurveyProject.Core.Enums;
using SurveyProject.Infrastructure.Persistence;

namespace SurveyProject.Infrastructure.Seed;

//nesneye ihtiyaç yok bu yüzden yardımcı sınıf oluşturduk
public static class AdminSeed
{
    //seed işlemini yapan metot
    public static async Task SeedAsync(AppDbContext context, IConfiguration config)
    {
        var email = config["SeedAdmin:Email"];
        var password = config["SeedAdmin:Password"];
        //bilgiler verilmediyse admin oluşturma
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password)) return;
        email = email.Trim().ToLowerInvariant();

        //admin zaten varsa hiçbir şey yapma
        var adminExists = await context.Users.AnyAsync(u => u.Email == email);
        if (adminExists) return;

        //şifre hashleme
        var hasher = new PasswordHasher<User>();

        //admin bilgileri
        var admin = new User
        {
            Email = email,
            Role = UserRole.Admin
        };

        //şifre hashlenir ve admin bilgilerine eklenir
        admin.PasswordHash = hasher.HashPassword(admin, password);
        //eklenecekler listesine eklenir
        context.Users.Add(admin);
        //users tablosuna admin kaydı düşer
        await context.SaveChangesAsync();
    }
}