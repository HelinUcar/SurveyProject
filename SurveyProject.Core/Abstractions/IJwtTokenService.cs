using SurveyProject.Core.Entities;

namespace SurveyProject.Core.Abstractions;

public interface IJwtTokenService
{
    string CreateToken(User user);
}