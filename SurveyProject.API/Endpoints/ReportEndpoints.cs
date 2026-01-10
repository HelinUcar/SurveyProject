using SurveyProject.Application.Reports.Admin.Services;

namespace SurveyProject.API.Endpoints;

public static class ReportEndpoints
{
    public static IEndpointRouteBuilder MapReportEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin/reports")
            .RequireAuthorization(p => p.RequireRole("Admin"));

        // Survey list (filter)
        group.MapGet("/surveys", async (
            AdminReportService svc,
            string? search,
            bool? isActive,
            DateTime? fromUtc,
            DateTime? toUtc
        ) =>
        {
            var r = await svc.ListSurveysAsync(search, isActive, fromUtc, toUtc);
            return Results.Ok(r.Value);
        });

        // Survey users: submitted + not submitted
        group.MapGet("/surveys/{surveyId:guid}", async (AdminReportService svc, Guid surveyId) =>
        {
            var r = await svc.SurveyUsersAsync(surveyId);
            if (!r.IsSuccess)
                return Results.NotFound(new { code = r.Error!.Code, message = r.Error.Message });

            return Results.Ok(r.Value);
        });

        // Survey stats summary cards
        group.MapGet("/surveys/{surveyId:guid}/stats", async (AdminReportService svc, Guid surveyId) =>
        {
            var r = await svc.SurveyStatsAsync(surveyId);
            if (!r.IsSuccess)
                return Results.NotFound(new { code = r.Error!.Code, message = r.Error.Message });

            return Results.Ok(r.Value);
        });

        // Question breakdown (options + ratios)
        group.MapGet("/surveys/{surveyId:guid}/questions", async (AdminReportService svc, Guid surveyId) =>
        {
            var r = await svc.SurveyQuestionStatsAsync(surveyId);
            return Results.Ok(r.Value);
        });

        // User answers detail
        group.MapGet("/surveys/{surveyId:guid}/users/{userId:guid}", async (AdminReportService svc, Guid surveyId, Guid userId) =>
        {
            var r = await svc.UserAnswersAsync(surveyId, userId);
            if (!r.IsSuccess)
                return Results.NotFound(new { code = r.Error!.Code, message = r.Error.Message });

            return Results.Ok(r.Value);
        });

        // Submissions paged list (datatable)
        group.MapGet("/surveys/{surveyId:guid}/submissions", async (
            AdminReportService svc,
            Guid surveyId,
            int page = 1,
            int pageSize = 20,
            string? q = null
        ) =>
        {
            var r = await svc.SurveySubmissionsAsync(surveyId, page, pageSize, q);
            return Results.Ok(r.Value);
        });

        return app;
    }
}
