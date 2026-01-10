namespace SurveyProject.Application.Common;

public sealed class ValidationBag
{
    private readonly Dictionary<string, List<string>> _errors = new();

    public void Add(string field, string message)
    {
        if (!_errors.TryGetValue(field, out var list))
        {
            list = new List<string>();
            _errors[field] = list;
        }
        list.Add(message);
    }

    public bool HasErrors => _errors.Count > 0;

    public Dictionary<string, string[]> ToDictionary() =>
        _errors.ToDictionary(k => k.Key, v => v.Value.Distinct().ToArray());
}