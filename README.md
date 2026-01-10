# 📊 Survey Management System  
**Admin & User Panel – Full Stack Survey Platform**

Bu proje, kurum içi veya dışı kullanıcılar için **anket oluşturma, atama, doldurma ve raporlama** süreçlerini uçtan uca yöneten modern bir **Survey Management System**’dir.

Proje; **Admin** ve **User** olmak üzere iki ana rol üzerine kuruludur ve iş kuralları backend tarafında güçlü şekilde enforce edilmiştir.

---

## 🧱 Kullanılan Teknolojiler

### Backend
- .NET 9 Minimal API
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

# 🧪 EF Core Migration (Kurulum / Güncelleme)

Bu proje **Entity Framework Core – Code First** yaklaşımı kullanır.  
Veritabanı şeması **migration’lar** üzerinden yönetilir.

---

## 1️⃣ EF Tools Kurulumu

Eğer sistemde yüklü değilse:

```bash
dotnet tool install --global dotnet-ef
```

Kuruluysa güncellemek için:

```bash
dotnet tool update --global dotnet-ef
```

Kurulumu doğrulamak için:

```bash
dotnet ef --version
```


## 2️⃣ Migration Oluşturma

Örnek migration adı: InitialCreate

```bash
dotnet ef migrations add InitialCreate \
-p SurveyProject.Infrastructure \
-s SurveyProject.API

```
Parametre Açıklamaları

-p → DbContext’in bulunduğu proje
(SurveyProject.Infrastructure)

-s → Startup / Host proje
(SurveyProject.API)

## 3️⃣ Veritabanına Migration Uygulama

```bash
dotnet ef database update \
-p SurveyProject.Infrastructure \
-s SurveyProject.API

```
Bu komut:

SQLite veritabanını oluşturur (yoksa)

Tüm bekleyen migration’ları uygular

## 4️⃣ Şema Değiştiğinde Tipik Akış

1. Entity veya Fluent Config değiştir

2. Yeni migration oluştur:

```bash
dotnet ef migrations add AddSomething \
-p SurveyProject.Infrastructure \
-s SurveyProject.API

```

3. Veritabanını güncelle:
   
```bash
dotnet ef migrations add AddSomething \
-p SurveyProject.Infrastructure \
-s SurveyProject.API

```


## 5️⃣ Migration Geri Alma (Opsiyonel)

Son Migration’ı Kaldırma

Henüz DB’ye uygulanmadıysa:

```bash
dotnet ef migrations remove \
-p SurveyProject.Infrastructure \
-s SurveyProject.API

```

Belirli Bir Migration’a Dönme

```bash
dotnet ef database update <MigrationName> \
-p SurveyProject.Infrastructure \
-s SurveyProject.API
```
Bu işlem belirtilen migration’dan sonrakileri geri alır


##📦 Production’a Geçiş: SQLite → PostgreSQL / MySQL Notları

SQLite → PostgreSQL / MySQL

SQLite:
- Demo
- Local development
- Sunum ortamları

için idealdir.

Production ortamlarında genellikle PostgreSQL veya MySQL tercih edilir.

A) Neden Geçmek İsteriz?

1. Daha güçlü concurrency yönetimi
2. Yüksek trafik senaryoları
3. Gelişmiş indexleme & query planlama
4. Backup / replication / monitoring ekosistemi
5. Multi-instance deployment uyumu

B) Provider değişimi (EF Core)
PostgreSQL

Paket:

```bash
dotnet add SurveyProject.Infrastructure package Npgsql.EntityFrameworkCore.PostgreSQL
```

Connection string (örnek):

```json
{
  "ConnectionStrings": {
    "Default": "Host=localhost;Port=5432;Database=surveydb;Username=postgres;Password=postgres"
  }
}
```


DbContext registration:

```csharp
builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseNpgsql(builder.Configuration.GetConnectionString("Default")));
```

MySQL (Pomelo)

Paket:

```bash
dotnet add SurveyProject.Infrastructure package Pomelo.EntityFrameworkCore.MySql
```

DbContext Registration (örnek):

```csharp
builder.Services.AddDbContext<AppDbContext>(opt =>
{
    var cs = builder.Configuration.GetConnectionString("Default");
    opt.UseMySql(cs, ServerVersion.AutoDetect(cs));
});
```

C) Migration Stratejisi (Önemli)

EF Core migration’ları provider’a göre SQL üretir.

Önerilen Temiz Yaklaşım

1. Yeni provider’a geç
2. Mevcut migration’ları kullanarak:
```bash
dotnet ef database update

```
3. Gerekirse data migration yap

D) Data taşıma yaklaşımları

Küçük Projelerde

1. SQLite export
2. PostgreSQL / MySQL import
3. Custom seed scriptleri

Daha profesyonel:

Daha Profesyonel Yaklaşım

1. ETL scriptleri
2. Seed mantığıyla temel verileri yeniden oluşturma
3. Reporting verileri için arşivleme stratejisi

E) Dikkat Edilmesi Gereken Farklar

1. DateTime / timezone → UTC kullanılmalı
2. Unique constraint & index davranışları farklı olabilir
3. String collation / case sensitivity değişebilir
4. Transaction & lock davranışları provider’a göre değişir
5. PostgreSQL:
   - JSON
   - Array
   - Advanced index
  özellikleriyle uzun vadede avantaj sağlar

##👥 Roller & Yetkiler

#👤 User

1. Kendisine atanan anketleri görür
2. Tarih aralığı uygunsa anketi doldurur
3. Aynı anketi tekrar dolduramaz

Dashboard’ta:

1. Sahip olduğu anketler
2. Aktif / tamamlanan anket sayıları

##🛠️ Admin

1. Tüm sistem yönetimi
2. CRUD işlemleri
3. Anket atama
4. Raporlama & analiz

##🧩 Modüller (Geliştirme Sırası)
1️⃣ Kullanıcı Yönetimi

1. User CRUD
2. Role bazlı ayrım (Admin / User)
3. Pasif / silinen kullanıcı kontrolü

2️⃣ Answer Template Yönetimi

1. Evet / Hayır
2. Çoktan seçmeli vb.

İş Kuralları

1. Kullanılan template silinemez
2. Cevaplanmış ankette kullanılan template güncellenemez
3. Option senkronizasyonu:
   - Seçilenler korunur
   - Kaldırılanlar DB’den silinir
   - Sıralama güncellenir

3️⃣ Question Yönetimi

İş Kuralları

1. Ankete eklenmiş soru silinemez
2. Cevaplanmış ankette kullanılan soru güncellenemez

4️⃣ Survey Yönetimi

İş Kuralları

1. En az 1 cevap varsa:
   - ❌ Silinemez
   - ❌ Güncellenemez

2. Güncellemede:
   - Seçilen sorular ve kullanıcılar korunur
   - Kaldırılan ilişkiler DB’den temizlenir

📈 Reporting (Admin)

1. Anket bazlı özet metrikler
2. Soru bazlı seçenek dağılımı
3. Cevaplayan / cevaplamayan kullanıcı listesi
4. Kullanıcı cevap detay modalı

🔐 Güvenlik & Veri Tutarlılığı

1. JWT token süresi kontrolü
2. Role-based route protection
3. Backend validation (tek otorite)
4. Optimistic concurrency
5. UI + Backend senkron iş kuralları

🚀 Sonuç

Bu proje; iş kuralları olan, raporlanabilir ve ölçeklenebilir bir anket yönetim platformudur.

“Sadece CRUD değil, iş kuralları olan bir sistem” hedefiyle geliştirilmiştir.

