import { createBrowserRouter } from "react-router-dom";

import ProtectedRoute from "../auth/ProtectedRoute";
import ShellLayout from "../layouts/ShellLayout";

import LoginPage from "../pages/LoginPage";
import NotFound from "../pages/NotFound";

import RoleIndexRedirect from "../pages/RoleIndexRedirect";

import UserDashboardPage from "../pages/user/UserDashboardPage";
import AssignedSurveysPage from "../pages/user/AssignedSurveysPage";
import SurveyFillPage from "../pages/user/SurveyFillPage";

import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import AdminUsersPage from "../pages/admin/AdminUsersPage";
import AdminUserFormPage from "../pages/admin/AdminUserFormPage";
import AnswerTemplatesPage from "../pages/admin/AnswerTemplatesPage";
import AnswerTemplateFormPage from "../pages/admin/AnswerTemplateFormPage";
import QuestionsPage from "../pages/admin/QuestionsPage";
import QuestionFormPage from "../pages/admin/QuestionFormPage";
import AdminSurveysPage from "../pages/admin/AdminSurveysPage";
import AdminSurveyFormPage from "../pages/admin/AdminSurveyFormPage";
import ReportsSurveysPage from "../pages/admin/reports/ReportsSurveysPage";
import ReportSurveyDetailPage from "../pages/admin/reports/ReportSurveyDetailPage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },

  {
    path: "/",
    element: <ShellLayout />,
    children: [
      // Root: role’a göre doğru yere at
      { index: true, element: <RoleIndexRedirect /> },

      // USER ALANI
      {
        element: <ProtectedRoute roles={["User"]} />,
        children: [
          { path: "dashboard", element: <UserDashboardPage /> },
          { path: "surveys", element: <AssignedSurveysPage /> },
          { path: "surveys/:surveyId/fill", element: <SurveyFillPage /> },
        ],
      },

      // ADMIN ALANI
      {
        path: "admin",
        element: <ProtectedRoute roles={["Admin"]} />,
        children: [
          { index: true, element: <AdminDashboardPage /> },
          { path: "users", element: <AdminUsersPage /> },
          { path: "users/new", element: <AdminUserFormPage /> },
          { path: "users/:id", element: <AdminUserFormPage /> },
          { path: "answer-templates", element: <AnswerTemplatesPage /> },
          { path: "answer-templates/new", element: <AnswerTemplateFormPage /> },
          { path: "answer-templates/:id", element: <AnswerTemplateFormPage /> },
          { path: "questions", element: <QuestionsPage /> },
          { path: "questions/new", element: <QuestionFormPage /> },
          { path: "questions/:id", element: <QuestionFormPage /> },
          { path: "surveys", element: <AdminSurveysPage /> },
          { path: "surveys/new", element: <AdminSurveyFormPage /> },
          { path: "surveys/:id", element: <AdminSurveyFormPage /> },
          { path: "reports", element: <ReportsSurveysPage /> },
          { path: "reports/:surveyId", element: <ReportSurveyDetailPage /> },
        ],
      },
    ],
  },

  { path: "*", element: <NotFound /> },
]);
