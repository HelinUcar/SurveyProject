using Microsoft.EntityFrameworkCore;
using SurveyProject.Core.Entities;

namespace SurveyProject.Infrastructure.Persistence;


public class AppDbContext : DbContext
{
    //constructor metot 
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    //veritabanında bulunan tablolar
    public DbSet<User> Users => Set<User>();
    public DbSet<AnswerTemplate> AnswerTemplates => Set<AnswerTemplate>();
    public DbSet<AnswerTemplateOption> AnswerTemplateOptions => Set<AnswerTemplateOption>();
    public DbSet<Question> Questions => Set<Question>();
    public DbSet<Survey> Surveys => Set<Survey>();
    public DbSet<SurveyQuestion> SurveyQuestions => Set<SurveyQuestion>();
    public DbSet<SurveyAssignment> SurveyAssignments => Set<SurveyAssignment>();
    public DbSet<Response> Responses => Set<Response>();
    public DbSet<Answer> Answers => Set<Answer>();





    //sadece bu sınıf ve türeyen sınıfların erişebileceği ve model oluşuturuken kendimiz için tekrardan yazdığımız metot 
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        //User tablosu için DB kuralları
        modelBuilder.Entity<User>(b =>
        {
            b.HasKey(u => u.Id); //primary key
            b.Property(u => u.Email)
                .IsRequired() //boş bırakılamaz
                .HasMaxLength(256);
            b.HasIndex(u => u.Email).IsUnique(); //bir email 2 kez kullanılamaz
            b.Property(u => u.PasswordHash).IsRequired(); //boş bırakılamaz
            b.Property(u => u.Role).IsRequired(); //enum, db de int olarak tutulur
            b.Property(u => u.CreatedAtUtc).IsRequired();
        });

        //AnswerTemplate tablosu için DB kuralları
        modelBuilder.Entity<AnswerTemplate>(b =>
        {
            b.HasKey(x => x.Id);
            b.Property(x => x.Name)
                .IsRequired()
                .HasMaxLength(200);
            b.Property(x => x.CreatedAtUtc).IsRequired();
            b.HasMany(x => x.Options)
                .WithOne(o => o.AnswerTemplate)
                .HasForeignKey(o => o.AnswerTemplateId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        //AnswerTemplateOption tablosu için DB kuralları
        modelBuilder.Entity<AnswerTemplateOption>(b =>
        {
            b.HasKey(x => x.Id);
            b.Property(x => x.Text)
                .IsRequired()
                .HasMaxLength(200);
            b.Property(x => x.Order)
                .IsRequired();
            //aynı şablonda aynı sırada 2 şık olmasın
            b.HasIndex(x => new { x.AnswerTemplateId, x.Order }).IsUnique();
        });
        
        //Questions tablosu için DB kuralları
        modelBuilder.Entity<Question>(b =>
        {
            b.HasKey(x => x.Id);

            b.Property(x => x.Text)
                .IsRequired()
                .HasMaxLength(500);

            b.Property(x => x.CreatedAtUtc).IsRequired();

            b.HasOne(x => x.AnswerTemplate)
                .WithMany() 
                .HasForeignKey(x => x.AnswerTemplateId)
                .OnDelete(DeleteBehavior.Restrict); // restrict - şablon silinirse, o şablonu kullanan sorular bozulmasın diye
        });
        
        //Survey tablosu için DB kuralları
        modelBuilder.Entity<Survey>(b =>
        {
            b.HasKey(x => x.Id);

            b.Property(x => x.Title)
                .IsRequired()
                .HasMaxLength(200);

            b.Property(x => x.Description)
                .HasMaxLength(1000);

            b.Property(x => x.StartAtUtc).IsRequired();
            b.Property(x => x.EndAtUtc).IsRequired();
            b.Property(x => x.IsActive).IsRequired();
            b.Property(x => x.CreatedAtUtc).IsRequired();
        });
        
        //SurveyQuestion tablosu için DB kuralları
        modelBuilder.Entity<SurveyQuestion>(b =>
        {
            //composite key
            b.HasKey(x => new { x.SurveyId, x.QuestionId });

            b.Property(x => x.Order).IsRequired();

            b.HasOne(x => x.Survey)
                .WithMany(s => s.SurveyQuestions)
                .HasForeignKey(x => x.SurveyId)
                .OnDelete(DeleteBehavior.Cascade);

            b.HasOne(x => x.Question)
                .WithMany(q => q.SurveyQuestions)
                .HasForeignKey(x => x.QuestionId)
                .OnDelete(DeleteBehavior.Restrict);

            //aynı ankette aynı order iki kere olmasın
            b.HasIndex(x => new { x.SurveyId, x.Order }).IsUnique();
        });
        
        //SurveyAssignment tablosu için DB kuralları
        modelBuilder.Entity<SurveyAssignment>(b =>
        {
            b.HasKey(x => x.Id);

            b.Property(x => x.AssignedAtUtc).IsRequired();

            b.HasOne(x => x.Survey)
                .WithMany(s => s.Assignments)
                .HasForeignKey(x => x.SurveyId)
                .OnDelete(DeleteBehavior.Cascade);

            b.HasOne(x => x.User)
                .WithMany() //user navigation eklemek şart değil
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            //aynı anket aynı kullanıcıya 2 kez atanamasın
            b.HasIndex(x => new { x.SurveyId, x.UserId }).IsUnique();
        });
        
        //Response tablosu için DB kuralları
        modelBuilder.Entity<Response>(b =>
        {
            b.HasKey(x => x.Id);

            b.Property(x => x.CreatedAtUtc).IsRequired();

            b.HasOne(x => x.Survey)
                .WithMany()
                .HasForeignKey(x => x.SurveyId)
                .OnDelete(DeleteBehavior.Cascade);

            b.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            //aynı user aynı survey’i 2 kez dolduramasın (gereksinim)
            b.HasIndex(x => new { x.SurveyId, x.UserId }).IsUnique();
        });
        
        //Answer tablosu için DB kuralları
        modelBuilder.Entity<Answer>(b =>
        {
            b.HasKey(x => x.Id);

            b.HasOne(x => x.Response)
                .WithMany(r => r.Answers)
                .HasForeignKey(x => x.ResponseId)
                .OnDelete(DeleteBehavior.Cascade);

            b.HasOne(x => x.Question)
                .WithMany()
                .HasForeignKey(x => x.QuestionId)
                .OnDelete(DeleteBehavior.Restrict);

            b.HasOne(x => x.SelectedOption)
                .WithMany()
                .HasForeignKey(x => x.SelectedOptionId)
                .OnDelete(DeleteBehavior.Restrict);

            //aynı response içinde aynı soru 2 kez cevaplanmasın
            b.HasIndex(x => new { x.ResponseId, x.QuestionId }).IsUnique();
        });



    }
}