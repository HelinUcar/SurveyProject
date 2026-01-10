# 📊 Survey Management System  
**Admin & User Panel – Full Stack Survey Platform**

Bu proje, kurum içi veya dışı kullanıcılar için **anket oluşturma, atama, doldurma ve raporlama** süreçlerini uçtan uca yöneten modern bir **Survey Management System**’dir.

Proje; **Admin** ve **User** olmak üzere iki ana rol üzerine kuruludur ve iş kuralları backend tarafında güçlü şekilde enforce edilmiştir.

---

## 🧱 Kullanılan Teknolojiler

### Backend
- .NET 8 Minimal API
- Entity Framework Core
- **SQLite (relational database)**
- JWT Authentication
- Role-based Authorization (Admin / User)
- Clean Architecture yaklaşımı
- Optimistic Concurrency Control

### Frontend
- React + TypeScript
- React Router
- Tailwind CSS
- Recharts (Dashboard & Reports)
- Reusable DataTable + Pagination
- Modüler API layer

---

## 🗄️ Veritabanı (SQLite)

Bu projede **SQLite** kullanılmıştır.

### Neden SQLite?
- Hafif ve hızlı
- Konfigürasyonsuz çalışır
- Demo, local development ve sunumlar için ideal
- Entity Framework Core ile tam uyumlu

### Teknik Detaylar
- EF Core Code First yaklaşımı
- Migration destekli
- İlişkisel yapı:
  - Users
  - AnswerTemplates
  - AnswerTemplateOptions
  - Questions
  - Surveys
  - SurveyQuestions
  - SurveyAssignments
  - Responses
  - Answers

> Veritabanı dosyası proje dizini içinde otomatik oluşturulur.

---

## 🧩 ER Diagram (SQLite ilişkiler)

Aşağıdaki diyagram, tabloların ana ilişkilerini özetler.

```mermaid
erDiagram
  USERS ||--o{ SURVEY_ASSIGNMENTS : assigns
  SURVEYS ||--o{ SURVEY_ASSIGNMENTS : has

  SURVEYS ||--o{ SURVEY_QUESTIONS : contains
  QUESTIONS ||--o{ SURVEY_QUESTIONS : used_in

  ANSWER_TEMPLATES ||--o{ ANSWER_TEMPLATE_OPTIONS : has
  ANSWER_TEMPLATES ||--o{ QUESTIONS : referenced_by

  USERS ||--o{ RESPONSES : submits
  SURVEYS ||--o{ RESPONSES : receives

  RESPONSES ||--o{ ANSWERS : includes
  QUESTIONS ||--o{ ANSWERS : answered_by
  ANSWER_TEMPLATE_OPTIONS ||--o{ ANSWERS : selected

  USERS {
    guid Id PK
    string Email
    string PasswordHash
    enum Role
    datetime CreatedAtUtc
  }

  ANSWER_TEMPLATES {
    guid Id PK
    string Name
    datetime CreatedAtUtc
  }

  ANSWER_TEMPLATE_OPTIONS {
    guid Id PK
    guid AnswerTemplateId FK
    string Text
    int Order
  }

  QUESTIONS {
    guid Id PK
    string Text
    guid AnswerTemplateId FK
    datetime CreatedAtUtc
  }

  SURVEYS {
    guid Id PK
    string Title
    string Description
    bool IsActive
    datetime StartAtUtc
    datetime EndAtUtc
    datetime CreatedAtUtc
  }

  SURVEY_QUESTIONS {
    guid SurveyId FK
    guid QuestionId FK
    int Order
  }

  SURVEY_ASSIGNMENTS {
    guid SurveyId FK
    guid UserId FK
    datetime AssignedAtUtc
  }

  RESPONSES {
    guid Id PK
    guid SurveyId FK
    guid UserId FK
    datetime CreatedAtUtc
  }

  ANSWERS {
    guid Id PK
    guid ResponseId FK
    guid QuestionId FK
    guid SelectedOptionId FK
  }
```

🧪 EF Core Migration (Kurulum / Güncelleme)
1) EF Tools kurulumu (gerekirse)
dotnet tool install --global dotnet-ef


Kuruluysa güncelle:

dotnet tool update --global dotnet-ef

2) Migration oluşturma

(Örnek: InitialCreate)

dotnet ef migrations add InitialCreate -p SurveyProject.Infrastructure -s SurveyProject.API


-p: DbContext’in olduğu proje (Infrastructure)
-s: Startup proje (API)

3) Veritabanına uygulama
dotnet ef database update -p SurveyProject.Infrastructure -s SurveyProject.API

4) Şema değiştiğinde tipik akış

Entity/Config değiştir

Yeni migration oluştur:

dotnet ef migrations add AddSomething -p SurveyProject.Infrastructure -s SurveyProject.API


Update et:

dotnet ef database update -p SurveyProject.Infrastructure -s SurveyProject.API

5) Migration geri alma (opsiyonel)

Son migration’ı kaldırmak için:

dotnet ef migrations remove -p SurveyProject.Infrastructure -s SurveyProject.API


Belirli bir migration’a dönmek için:

dotnet ef database update <MigrationName> -p SurveyProject.Infrastructure -s SurveyProject.API

📦 Production’a Geçiş: SQLite → PostgreSQL / MySQL Notları

SQLite demo/local için mükemmel; production’da genelde PostgreSQL veya MySQL tercih edilir.

A) Neden geçmek isteyebiliriz?

Concurrency / yüksek trafik senaryolarında daha güçlü

Indexleme, query planlama ve paralellik avantajı

Backup / replication / monitoring ekosistemi

Multi-instance deployment senaryolarında daha güvenli

B) Provider değişimi (EF Core)
PostgreSQL

Paket:

dotnet add SurveyProject.Infrastructure package Npgsql.EntityFrameworkCore.PostgreSQL


Connection string (örnek):

{
  "ConnectionStrings": {
    "Default": "Host=localhost;Port=5432;Database=surveydb;Username=postgres;Password=postgres"
  }
}


DbContext registration:

builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

MySQL (Pomelo)

Paket:

dotnet add SurveyProject.Infrastructure package Pomelo.EntityFrameworkCore.MySql


Connection string (örnek):

{
  "ConnectionStrings": {
    "Default": "Server=localhost;Port=3306;Database=surveydb;User=root;Password=pass;"
  }
}


DbContext registration:

builder.Services.AddDbContext<AppDbContext>(opt =>
{
    var cs = builder.Configuration.GetConnectionString("Default");
    opt.UseMySql(cs, ServerVersion.AutoDetect(cs));
});

C) Migration stratejisi (önemli)

EF migrations provider’a göre SQL üretebilir.

En temiz yöntem:

Yeni provider’a geç

dotnet ef database update ile şemayı oluştur

Eğer veriyi taşıyacaksan: data migration yap

D) Data taşıma yaklaşımları

Küçük projelerde:

SQLite’dan export (custom script/seed)

PG/MySQL’e import

Daha profesyonel:

ETL scriptleri

“Seed” mantığıyla temel verileri yeniden oluşturma

Reporting verisi büyüyorsa arşivleme stratejisi

E) Dikkat edilmesi gereken farklar

DateTime / timezone: UTC kullanımı korunmalı

Unique constraint / index davranışları değişebilir

String collation / case sensitivity farklı olabilir

Transaction ve lock davranışları provider’a göre değişir

JSON/array gibi advanced tipler PG’de daha güçlü (ileride avantaj)

👥 Roller & Yetkiler
👤 User

Kendisine atanan anketleri görür

Tarih aralığı uygunsa anketi doldurur

Doldurulmuş anketleri tekrar dolduramaz

Dashboard’ta:

Sahip olduğu anketler

Aktif / tamamlanan anket sayıları

🛠️ Admin

Tüm sistem yönetimi

CRUD işlemleri

Anket atama

Raporlama & analiz

🧩 Modüller (Geliştirme Sırası)
1️⃣ Kullanıcı Yönetimi (User CRUD)

Kullanıcı oluşturma / güncelleme / silme

Role bazlı ayrım (Admin / User)

Silinen veya pasif kullanıcılar UI’da kontrol altında

2️⃣ Answer Template Yönetimi

Evet/Hayır, Çoktan Seçmeli vb. cevap şablonları

Şablon → seçenek (option) ilişkisi

İş Kuralları

Bir template bir soruda kullanılıyorsa silinemez

Cevaplanmış ankette kullanılan template güncellenemez

Güncellemede:

Seçilen option’lar korunur

Kaldırılan option’lar DB’den silinir

Sıralama yeniden kaydedilir

3️⃣ Question (Soru) Yönetimi

Soru + Answer Template ilişkisi

CRUD işlemleri

İş Kuralları

Bir soru:

Ankete eklenmişse silinemez

Cevaplanmış ankette kullanılmışsa güncellenemez

4️⃣ Survey (Anket) Yönetimi

Anket oluşturma

Başlangıç / bitiş tarihleri

Soru seçimi (datatable + pagination + search)

Kullanıcı atama (yalnızca role === "User")

İş Kuralları

Anket:

En az 1 kişi cevapladıysa:

❌ silinemez

❌ güncellenemez

Güncellemede:

Seçilen sorular / kullanıcılar korunur

Kaldırılan ilişkiler DB’den temizlenir

📈 Reporting (Admin)

Anket bazlı özet metrikler

Soru bazlı seçenek dağılımı

Cevaplayan / cevaplamayan kullanıcı listesi

Kullanıcı cevap detay modalı

🔐 Güvenlik & Veri Tutarlılığı

JWT token süresi kontrolü

Role-based route protection

Backend validation (tek otorite)

Optimistic concurrency

UI + Backend senkron iş kuralları

🚀 Sonuç

Bu proje; iş kuralları olan, raporlanabilir ve ölçeklenebilir bir anket yönetim platformudur.

“Sadece CRUD değil, iş kuralları olan bir sistem” hedefiyle geliştirilmiştir.

