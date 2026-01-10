
using SurveyProject.Application.Surveys.Admin.Models;
using SurveyProject.Application.Surveys.Admin.Services;

namespace SurveyProject.API.Endpoints;

public static class AdminSurveyEndpoints
{
    public static IEndpointRouteBuilder MapAdminSurveyEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin/surveys")
            .RequireAuthorization(p => p.RequireRole("Admin"));

        group.MapPost("", async (CreateSurveyRequest req, AdminSurveyService svc) =>
        {
            var r = await svc.CreateAsync(req);
            if (!r.IsSuccess) return ToProblem(r.Error!);

            return Results.Created($"/api/admin/surveys/{r.Value}", new { Id = r.Value });
        });

        group.MapGet("", async (AdminSurveyService svc) =>
        {
            var r = await svc.ListAsync();
            return Results.Ok(r.Value);
        });

        group.MapGet("/{id:guid}", async (Guid id, AdminSurveyService svc) =>
        {
            var r = await svc.GetByIdAsync(id);
            if (!r.IsSuccess) return Results.NotFound(new { code = r.Error!.Code, message = r.Error.Message });

            return Results.Ok(r.Value);
        });

        group.MapPut("/{id:guid}", async (Guid id, UpdateSurveyRequest req, AdminSurveyService svc) =>
        {
            var r = await svc.UpdateAsync(id, req);
            if (!r.IsSuccess) return ToProblem(r.Error!);

            return Results.Ok(new { Id = r.Value });
        });

        group.MapDelete("/{id:guid}", async (Guid id, AdminSurveyService svc) =>
        {
            var r = await svc.DeleteAsync(id);
            if (!r.IsSuccess) return ToProblem(r.Error!);

            return Results.NoContent();
        });

        return app;
    }

    private static IResult ToProblem(SurveyProject.Application.Common.Error error)
    {
        if (error.Code == "ValidationError")
            return Results.BadRequest(new { code = error.Code, message = error.Message, errors = error.Errors });

        return error.Code switch
        {
            "NotFound" => Results.NotFound(new { code = error.Code, message = error.Message }),
            "Conflict" => Results.Conflict(new { code = error.Code, message = error.Message }),
            "Forbidden" => Results.Json(new { code = error.Code, message = error.Message }, statusCode: StatusCodes.Status403Forbidden),
            _ => Results.BadRequest(new { code = error.Code, message = error.Message })
        };
    }
}
