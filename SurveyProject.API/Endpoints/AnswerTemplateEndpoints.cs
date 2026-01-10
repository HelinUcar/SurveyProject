using SurveyProject.Application.AnswerTemplates.Admin.Models;
using SurveyProject.Application.AnswerTemplates.Admin.Services;

namespace SurveyProject.API.Endpoints;

public static class AnswerTemplateEndpoints
{
    public static IEndpointRouteBuilder MapAnswerTemplateEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin/answer-templates")
            .RequireAuthorization(policy => policy.RequireRole("Admin"));

        // LIST
        group.MapGet("", async (AdminAnswerTemplateService service) =>
        {
            var result = await service.ListAsync();
            return Results.Ok(result.Value);
        });

        // GET BY ID
        group.MapGet("/{id:guid}", async (Guid id, AdminAnswerTemplateService service) =>
        {
            var result = await service.GetByIdAsync(id);

            if (!result.IsSuccess)
                return Results.NotFound(new { code = result.Error!.Code, message = result.Error.Message });

            return Results.Ok(result.Value);
        });

        // CREATE
        group.MapPost("", async (CreateAnswerTemplateRequest request, AdminAnswerTemplateService service) =>
        {
            var result = await service.CreateAsync(request);

            if (!result.IsSuccess)
            {
                var error = result.Error!;
                if (error.Code == "ValidationError")
                {
                    return Results.BadRequest(new
                    {
                        code = error.Code,
                        message = error.Message,
                        errors = error.Errors
                    });
                }

                return Results.BadRequest(new { code = error.Code, message = error.Message });
            }

            return Results.Created($"/api/admin/answer-templates/{result.Value!.Id}", result.Value);
        });

        // UPDATE
        group.MapPut("/{id:guid}", async (Guid id, UpdateAnswerTemplateRequest request, AdminAnswerTemplateService service) =>
        {
            var result = await service.UpdateAsync(id, request);

            if (!result.IsSuccess)
            {
                var error = result.Error!;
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
                    _ => Results.BadRequest(new { code = error.Code, message = error.Message })
                };
            }

            return Results.Ok(result.Value);
        });

        // DELETE
        group.MapDelete("/{id:guid}", async (Guid id, AdminAnswerTemplateService service) =>
        {
            var result = await service.DeleteAsync(id);

            if (!result.IsSuccess)
            {
                if (result.Error!.Code == "Conflict") return Results.Conflict(new { code = result.Error.Code, message = result.Error.Message });
                if (result.Error.Code == "NotFound") return Results.NotFound(new { code = result.Error.Code, message = result.Error.Message });
                return Results.BadRequest(new { code = result.Error.Code, message = result.Error.Message });
            }

            return Results.NoContent(); // 204
        });

        return app;
    }
}
