namespace SurveyProject.Application.Common;

public sealed record Error(
    string Code,
    string Message,
    Dictionary<string, string[]>? Errors = null
);

public sealed class Result<T>
{
    public bool IsSuccess { get; }
    public T? Value { get; }
    public Error? Error { get; }

    private Result(bool ok, T? value, Error? error)
    {
        IsSuccess = ok;
        Value = value;
        Error = error;
    }

    public static Result<T> Ok(T value) => new(true, value, null);

    public static Result<T> Fail(string code, string message) =>
        new(false, default, new Error(code, message));

    public static Result<T> Validation(Dictionary<string, string[]> errors) =>
        new(false, default, new Error("ValidationError", "Validation failed", errors));
}