using System.Security.Claims;
using SurveyProject.Application.Surveys.User.Models;
using SurveyProject.Application.Surveys.User.Services;

namespace SurveyProject.API.Endpoints;

public static class UserSurveyEndpoints
{
    public static IEndpointRouteBuilder MapUserSurveyEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/user/surveys")
            .RequireAuthorization();

        group.MapGet("", async (HttpContext http, UserSurveyService svc) =>
        {
            if (!TryGetUserId(http.User, out var userId))
                return Results.Unauthorized();

            var r = await svc.ListAssignedActiveAsync(userId);
            return Results.Ok(r.Value);
        });

        group.MapGet("/{surveyId:guid}", async (HttpContext http, Guid surveyId, UserSurveyService svc) =>
        {
            if (!TryGetUserId(http.User, out var userId))
                return Results.Unauthorized();

            var r = await svc.GetAssignedSurveyAsync(userId, surveyId);
            if (!r.IsSuccess)
                return Results.NotFound(new { code = r.Error!.Code, message = r.Error.Message });

            return Results.Ok(r.Value);
        });

        group.MapPost("/{surveyId:guid}/submit", async (HttpContext http, Guid surveyId, SubmitSurveyRequest req, UserSurveyService svc) =>
        {
            if (!TryGetUserId(http.User, out var userId))
                return Results.Unauthorized();

            var r = await svc.SubmitAsync(userId, surveyId, req);
            if (!r.IsSuccess)
            {
                var e = r.Error!;
                if (e.Code == "ValidationError")
                    return Results.BadRequest(new { code = e.Code, message = e.Message, errors = e.Errors });

                if (e.Code == "Conflict")
                    return Results.Conflict(new { code = e.Code, message = e.Message });

                return Results.BadRequest(new { code = e.Code, message = e.Message });
            }

            return Results.Created($"/api/user/surveys/{surveyId}/responses/{r.Value}", new { Id = r.Value });
        });

        return app;
    }

    private static bool TryGetUserId(ClaimsPrincipal principal, out Guid userId)
    {
        userId = default;
        var userIdStr = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return !string.IsNullOrWhiteSpace(userIdStr) && Guid.TryParse(userIdStr, out userId);
    }
}
