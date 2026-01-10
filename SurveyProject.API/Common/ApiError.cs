namespace SurveyProject.API.Common;

public sealed record ApiError
{
    public required string Code { get; init; }
    public required string Message { get; init; }
    public Dictionary<string, string[]>? Errors { get; init; }
}