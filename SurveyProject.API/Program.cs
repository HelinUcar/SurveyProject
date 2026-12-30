using Microsoft.EntityFrameworkCore;
using SurveyProject.Infrastructure.Persistence;
using SurveyProject.Infrastructure.Seed;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using SurveyProject.Infrastructure.Auth;
using SurveyProject.Core.Abstractions;
using SurveyProject.Application.Auth.Login;
using SurveyProject.API.Endpoints;
using SurveyProject.Application.AnswerTemplates.Admin.Services;
using SurveyProject.Application.Users.Admin.Services;
using SurveyProject.Application.Questions.Admin.Services;
using SurveyProject.Application.Surveys.Admin.Services;
using SurveyProject.Application.Surveys.User.Services;
using SurveyProject.Application.Reports.Admin.Services;



var builder = WebApplication.CreateBuilder(args);
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173","http://localhost:5174")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});


// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

//sqlite connection
builder.Services.AddDbContext<AppDbContext>(options =>
{
    var cs = builder.Configuration.GetConnectionString("DefaultConnection");
    options.UseSqlite(cs);
});

// LOGIN – APPLICATION SERVISI
builder.Services.AddScoped<LoginService>();

// USER - APPLICATION SERVISI (ADMIN)
builder.Services.AddScoped<AdminUserService>();

// ANSWER TEMPLATE - APPLICATION SERVISI (ADMIN)
builder.Services.AddScoped<AdminAnswerTemplateService>();

// QUESTION - APPLICATION SERVISI (ADMIN)
builder.Services.AddScoped<AdminQuestionService>();

// SURVEY - APPLICATION SERVISI (ADMIN)
builder.Services.AddScoped<AdminSurveyService>();

// SURVEY - APPLICATION SERVISI (USER)
builder.Services.AddScoped<UserSurveyService>();

// REPORT - APPLICATION SERVISI (ADMIN)
builder.Services.AddScoped<AdminReportService>();



// Gizli anahtar kodda durmaz; user-secrets ya da ortam değişkeninden gelir
if (string.IsNullOrWhiteSpace(builder.Configuration["Jwt:Key"]))
    throw new InvalidOperationException("Jwt:Key is missing. Set it with 'dotnet user-secrets' (see README).");

// JWT TOKEN URETIM SERVISI
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        var jwt = builder.Configuration.GetSection("Jwt");

        byte[] keyBytes;
        try
        {
            keyBytes = Convert.FromBase64String(jwt["Key"]!);
        }
        catch
        {
            keyBytes = Encoding.UTF8.GetBytes(jwt["Key"]!);
        }

        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer = jwt["Issuer"],
            ValidAudience = jwt["Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(keyBytes),

            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });
builder.Services.AddAuthorization();


var app = builder.Build();

app.UseCors("Frontend");


// SEED CAGRISI
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();

    await db.Database.MigrateAsync(); // veritabanı yoksa oluşturur, bekleyen migration'ları uygular
    await AdminSeed.SeedAsync(db, config);
}


// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

//sıra önemli önce kişi anlaşılmalı buna göre yapabilecekleri şekillenmeli
app.UseAuthentication(); //istek kim 
app.UseAuthorization(); //kullanıcı bunu yapabilir


// LOGIN ENDPOINT
app.MapAuthEndpoints();

// ADMIN TEST ENDPOINT
app.MapGet("/api/admin/ping", () => Results.Ok("Admin OK"))
    .RequireAuthorization(policy => policy.RequireRole("Admin"));

// ADMIN USERS ENDPOINT
app.MapAdminUserEndpoints();

// ANSWER TEMPLATE ENDPOINT
app.MapAnswerTemplateEndpoints();

// QUESTION ENDPOINT
app.MapQuestionEndpoints();

// ADMIN SURVEY ENDPOINT
app.MapAdminSurveyEndpoints();

// USER SURVEY ENDPOINT
app.MapUserSurveyEndpoints();

// ADMIN REPORT ENDPOINT
app.MapReportEndpoints();



app.Run();



