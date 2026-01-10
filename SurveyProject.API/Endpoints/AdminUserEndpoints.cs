using System.Security.Claims;
using SurveyProject.Application.Users.Admin.Models;
using SurveyProject.Application.Users.Admin.Services;

namespace SurveyProject.API.Endpoints;

public static class AdminUserEndpoints
{
    public static IEndpointRouteBuilder MapAdminUserEndpoints(this IEndpointRouteBuilder app)
    {
        // Sadece Admin rolü erişebilir
        var group = app.MapGroup("/api/admin/users")
            .RequireAuthorization(policy => policy.RequireRole("Admin"));

        // Kullanıcı listeleme
        group.MapGet("/", async (AdminUserService service) =>
        {
            var result = await service.ListAsync();
            // ListAsync her zaman Ok dönüyor ama yine de Value null olmasın diye güvenli
            return Results.Ok(result.Value ?? []);
        });

        // Tek kullanıcı çekme
        group.MapGet("/{userId:guid}", async (Guid userId, AdminUserService service) =>
        {
            var result = await service.GetByIdAsync(userId);

            if (!result.IsSuccess)
            {
                var error = result.Error!;
                return error.Code switch
                {
                    "NotFound" => Results.NotFound(new { code = error.Code, message = error.Message }),
                    _ => Results.BadRequest(new { code = error.Code, message = error.Message })
                };
            }

            return Results.Ok(result.Value);
        });

        // Kullanıcı oluşturma
        group.MapPost("/", async (CreateUserRequest request, AdminUserService service) =>
        {
            var result = await service.CreateAsync(request);

            if (!result.IsSuccess)
            {
                var error = result.Error!;

                // ValidationError → 400 + field errors
                if (error.Code == "ValidationError")
                {
                    return Results.BadRequest(new
                    {
                        code = error.Code,
                        message = error.Message,
                        errors = error.Errors
                    });
                }

                // Conflict → 409 (email unique vs.)
                if (error.Code == "Conflict")
                {
                    return Results.Conflict(new
                    {
                        code = error.Code,
                        message = error.Message,
                        errors = error.Errors // varsa gönder
                    });
                }

                return Results.BadRequest(new { code = error.Code, message = error.Message });
            }

            return Results.Created($"/api/admin/users/{result.Value!.Id}", result.Value);
        });

        // Kullanıcı güncelleme
        group.MapPut("/{userId:guid}", async (Guid userId, UpdateUserRequest request, AdminUserService service) =>
        {
            var result = await service.UpdateAsync(userId, request);

            if (!result.IsSuccess)
            {
                var error = result.Error!;

                // ValidationError → 400 + field errors
                if (error.Code == "ValidationError")
                {
                    return Results.BadRequest(new
                    {
                        code = error.Code,
                        message = error.Message,
                        errors = error.Errors
                    });
                }

                return error.Code switch
                {
                    "NotFound" => Results.NotFound(new { code = error.Code, message = error.Message }),
                    "Conflict" => Results.Conflict(new
                        { code = error.Code, message = error.Message, errors = error.Errors }),
                    _ => Results.BadRequest(new { code = error.Code, message = error.Message })
                };
            }

            return Results.Ok(result.Value);
        });

        // Kullanıcı silme
        group.MapDelete("/{userId:guid}", async (HttpContext http, Guid userId, AdminUserService service) =>
        {
            // Token içinden admin id al (actor)
            var actorIdText = http.User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!Guid.TryParse(actorIdText, out var actorId))
            {
                // Token yok veya claim yoksa 401
                return Results.Unauthorized();
            }

            var result = await service.DeleteAsync(actorId, userId);

            if (!result.IsSuccess)
            {
                var error = result.Error!;

                return error.Code switch
                {
                    "NotFound" => Results.NotFound(new { code = error.Code, message = error.Message }),

                    // Admin kendini silmeye çalışırsa
                    "Forbidden" => Results.Json(
                        new { code = error.Code, message = error.Message },
                        statusCode: StatusCodes.Status403Forbidden),

                    _ => Results.BadRequest(new { code = error.Code, message = error.Message })
                };
            }

            // Silme başarılı → 204
            return Results.NoContent();
        });

        return app;
    }
}