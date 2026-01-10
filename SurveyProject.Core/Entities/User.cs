using SurveyProject.Core.Enums; //kullanıcı rolleri için 

namespace SurveyProject.Core.Entities;
//hangi mantıksal pakete ait olduğunu söyler

public class User //diğer katmanlarda da kullanabilmek için public bir class kullanıldı
{
    public Guid Id { get; set; } = Guid.NewGuid(); //Guid Primary Key otomatik id oluşturuldu

    public string Email { get; set; } = default!; //email null olamaz 

    //şifreyi düz metin olarak tutmamalıyız. Hash olarak saklanacak
    public string PasswordHash { get; set; } = default!;
    public UserRole Role { get; set; } = UserRole.User; //sadece izin verilen değerler 
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow; //utc saat dilimi problemi olmaması için 
}