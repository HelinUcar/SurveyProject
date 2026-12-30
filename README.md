# SurveyFlow

A survey management app with two sides: admins build surveys, assign them to people and read the results; users fill in what is assigned to them. The interface is in Turkish.

![Admin dashboard](docs/dashboard.png)

| Filling in a survey | Results |
| --- | --- |
| ![Survey form](docs/fill.png) | ![Survey report](docs/report.png) |

## What it does

**Admins**
- manage users, answer templates, questions and surveys
- assign a survey to selected users for a date range
- see response rates, answer distribution per question, and who has or hasn't answered

**Users**
- see their assigned surveys and fill in the open ones, once each

**Rules the API enforces**
- a survey that has at least one response can't be edited or deleted
- a question or answer template that is in use can't be deleted
- a user can't answer the same survey twice (`409`), and can't reach admin endpoints (`403`)

## Built with

- **API:** .NET 9 minimal API, EF Core, SQLite, JWT authentication with Admin and User roles
- **Front end:** React 19, TypeScript, Vite, Tailwind CSS, Zustand, Recharts

```
SurveyProject.API             endpoints, startup
SurveyProject.Application     services, validation, request and response models
SurveyProject.Core            entities
SurveyProject.Infrastructure  EF Core, migrations, JWT, admin seed
survey-ui                     React app
```

## Run it locally

You need the .NET 9 SDK (or a newer SDK with the .NET 9 runtime) and Node.js 20.19+.

**1. API.** Secrets are not in the repo. Set them once:

```bash
cd SurveyProject.API
dotnet user-secrets set "Jwt:Key" "<a random string of at least 32 characters>"
dotnet user-secrets set "SeedAdmin:Email" "admin@example.com"
dotnet user-secrets set "SeedAdmin:Password" "<your password>"
dotnet run --launch-profile http
```

It listens on `http://localhost:5096`. On first start it creates the SQLite database, applies the migrations and adds the admin account.

**2. Front end.** In a second terminal:

```bash
cd survey-ui
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` and sign in with the admin account you set above.

Sample requests are in [`SurveyProject.API.http`](SurveyProject.API/SurveyProject.API.http).

## Database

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

To add a migration after changing an entity:

```bash
dotnet ef migrations add <Name> -p SurveyProject.Infrastructure -s SurveyProject.API
```
