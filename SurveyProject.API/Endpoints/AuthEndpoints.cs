using SurveyProject.Application.Auth.Login;
using SurveyProject.API.Common;
namespace SurveyProject.API.Endpoints;

public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth");

        group.MapPost("/login", async (LoginRequest request, LoginService service) =>
        {
            var result = await service.LoginAsync(request);

            // Başarısızsa: hata tipine göre doğru HTTP status döndür
            if (!result.IsSuccess)
            {

                if (!result.IsSuccess)
                    return result.ToHttpResult();
            }

            // Başarılıysa token döndür
            return Results.Ok(result.Value);
        });

        return app;
    }
}