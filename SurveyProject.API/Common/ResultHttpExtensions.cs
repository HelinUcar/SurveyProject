using Microsoft.AspNetCore.Http;
using SurveyProject.Application.Common;

namespace SurveyProject.API.Common;

public static class ResultHttpExtensions
{
    public static IResult ToHttpResult<T>(this Result<T> result)
    {
        if (result.IsSuccess)
            return Results.Ok(result.Value);

        // result.Error null olmamalı ama garanti olsun:
        if (result.Error is null)
            return Results.Problem("Unknown error", statusCode: StatusCodes.Status500InternalServerError);

        // Validation => 400
        if (result.Error.Code == "ValidationError")
        {
            return Results.BadRequest(result.Error);
        }

        // Diğer error’lar => code'a göre status map
        var status = result.Error.Code switch
        {
            "InvalidCredentials" => StatusCodes.Status401Unauthorized,
            "Forbidden" => StatusCodes.Status403Forbidden,
            "NotFound" => StatusCodes.Status404NotFound,
            "Conflict" => StatusCodes.Status409Conflict,
            _ => StatusCodes.Status400BadRequest
        };

        return Results.Json(result.Error, statusCode: status);
    }
}