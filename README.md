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

## 👥 Roller & Yetkiler

### 👤 User
- Kendisine **atanan anketleri** görür
- Tarih aralığı uygunsa **anketi doldurur**
- Doldurulmuş anketleri **tekrar dolduramaz**
- Dashboard’ta:
  - Sahip olduğu anketler
  - Aktif / tamamlanan anket sayıları

### 🛠️ Admin
- Tüm sistem yönetimi
- CRUD işlemleri
- Anket atama
- Raporlama & analiz

---

## 🧩 Modüller (Geliştirme Sırası)

### 1️⃣ Kullanıcı Yönetimi (User CRUD)
- Kullanıcı oluşturma / güncelleme / silme
- Role bazlı ayrım (Admin / User)
- Silinen veya pasif kullanıcılar UI’da kontrol altında

---

### 2️⃣ Answer Template Yönetimi
- Evet/Hayır, Çoktan Seçmeli vb. cevap şablonları
- Şablon → seçenek (option) ilişkisi

**İş Kuralları**
- Bir template bir soruda kullanılıyorsa **silinemez**
- Cevaplanmış ankette kullanılan template **güncellenemez**
- Güncellemede:
  - Seçilen option’lar korunur
  - Kaldırılan option’lar DB’den silinir
  - Sıralama yeniden kaydedilir

---

### 3️⃣ Question (Soru) Yönetimi
- Soru + Answer Template ilişkisi
- CRUD işlemleri

**İş Kuralları**
- Bir soru:
  - Ankete eklenmişse **silinemez**
  - Cevaplanmış ankette kullanılmışsa **güncellenemez**
- Edit ekranında:
  - AnswerTemplate otomatik **selected** gelir
  - Yanlış template seçimi frontend + backend validation ile engellenir

---

### 4️⃣ Survey (Anket) Yönetimi
- Anket oluşturma
- Başlangıç / bitiş tarihleri
- Soru seçimi (datatable + pagination + search)
- Kullanıcı atama (yalnızca `role === "User"`)

**İş Kuralları**
- Anket:
  - En az 1 kişi cevapladıysa:
    - ❌ silinemez
    - ❌ güncellenemez
- Güncellemede:
  - Seçilen sorular / kullanıcılar korunur
  - Kaldırılan ilişkiler DB’den temizlenir
- Concurrency hataları kontrollü şekilde yönetilir

---

## 📈 Reporting (Admin)

### 📊 Anket Bazlı Raporlar
- Atanan kullanıcı sayısı
- Cevaplayan kullanıcı sayısı
- Dönüş oranı (%)
- İlk / son cevap tarihi

### 📌 Soru Bazlı Analiz
- Seçenek bazlı sayım
- Yüzdesel oranlar
- Grafiksel gösterim

### 👥 Kullanıcı Bazlı Liste
- Ankete atanan **tüm kullanıcılar** listelenir
  - Cevaplayan → “Cevaplar”
  - Cevaplamayan → “Bekleniyor”
- Arama + pagination
- Modal içinde kullanıcı cevap detayları

---

## 📊 Admin Dashboard

### KPI Kartları
- Toplam Kullanıcı
- Toplam Answer Template
- Toplam Soru
- Toplam Anket

### Grafikler
- Atanan vs Cevaplayan (Bar Chart)
- Günlük cevap sayısı (Line Chart)
- Soru seçenek dağılımı (Donut Chart)
- Son 7 gün aktivite özeti

### Roadmap Kartları
- Admin için sistem kullanım rehberi
- Adım adım yapılacak işlemler

---

## 🔐 Güvenlik & Veri Tutarlılığı

- JWT token süresi kontrolü
- Role-based route protection
- Backend validation (tek otorite)
- Optimistic concurrency
- UI + Backend senkron iş kuralları

---

## 🧠 Öne Çıkan Tasarım Kararları

- **Silmek yerine engellemek**
  > Cevaplanan veriler asla bozulmaz
- Backend her zaman otorite
- UX + veri güvenliği birlikte ele alındı
- Büyüyebilir mimari:
  - Yeni raporlar
  - Export (Excel / PDF)
  - Notification / Reminder sistemi

---

## 🚀 Sonuç

Bu proje:
- Gerçek hayatta kullanılabilir
- Kurumsal ihtiyaçları karşılayan
- Ölçeklenebilir
- Güvenli
- UX odaklı

bir **anket yönetim platformu**dur.

> “Sadece CRUD değil, iş kuralları olan bir sistem” hedefiyle geliştirilmiştir.
