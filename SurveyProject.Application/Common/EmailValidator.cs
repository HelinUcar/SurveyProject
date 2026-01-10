using System.ComponentModel.DataAnnotations;

namespace SurveyProject.Application.Common;

public static class EmailValidator
{
    private static readonly EmailAddressAttribute Attr = new();

    public static bool IsValid(string? email)
        => !string.IsNullOrWhiteSpace(email) && Attr.IsValid(email);
}