using SurveyProject.Application.Questions.Admin.Models;
using SurveyProject.Application.Questions.Admin.Services;

namespace SurveyProject.API.Endpoints;

public static class QuestionEndpoints
{
    public static IEndpointRouteBuilder MapQuestionEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin/questions")
            .RequireAuthorization(policy => policy.RequireRole("Admin"));

        // LIST
        group.MapGet("", async (AdminQuestionService service) =>
        {
            var result = await service.ListAsync();
            return Results.Ok(result.Value);
        });

        // GET BY ID (template+options)
        group.MapGet("/{id:guid}", async (Guid id, AdminQuestionService service) =>
        {
            var result = await service.GetByIdAsync(id);

            if (!result.IsSuccess)
                return Results.NotFound(new { code = result.Error!.Code, message = result.Error.Message });

            return Results.Ok(result.Value);
        });

        // CREATE
        group.MapPost("", async (CreateQuestionRequest request, AdminQuestionService service) =>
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

            return Results.Created($"/api/admin/questions/{result.Value}", new { Id = result.Value });
        });

        // UPDATE
        group.MapPut("/{id:guid}", async (Guid id, UpdateQuestionRequest request, AdminQuestionService service) =>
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

            return Results.Ok(new { Id = result.Value });
        });

        // DELETE
        group.MapDelete("/{id:guid}", async (Guid id, AdminQuestionService service) =>
        {
            var result = await service.DeleteAsync(id);

            if (!result.IsSuccess)
            {
                var error = result.Error!;
                return error.Code switch
                {
                    "NotFound" => Results.NotFound(new { code = error.Code, message = error.Message }),
                    _ => Results.BadRequest(new { code = error.Code, message = error.Message })
                };
            }

            return Results.NoContent();
        });

        return app;
    }
}
