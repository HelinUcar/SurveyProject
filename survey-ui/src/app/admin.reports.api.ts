import { api } from "./api";
import type {
  PagedResult,
  ReportQuestionStatsDto,
  ReportSubmissionListItemDto,
  ReportSurveyListItemDto,
  ReportSurveyStatsDto,
  ReportSurveyUsersDto,
  ReportUserAnswersDto,
} from "../types/report.types";

function unwrap<T>(res: unknown): T {
  // axios => {data}, fetch wrapper => direkt data
  if (res && typeof res === "object" && "data" in res) return (res as { data: T }).data;
  return res as T;
}

export type ReportSurveyListQuery = {
  search?: string;
  isActive?: boolean;
  fromUtc?: string; // YYYY-MM-DD
  toUtc?: string; // YYYY-MM-DD
};

export async function listReportSurveys(query: ReportSurveyListQuery): Promise<ReportSurveyListItemDto[]> {
  const params = new URLSearchParams();

  if (query.search) params.set("search", query.search);
  if (query.isActive !== undefined) params.set("isActive", String(query.isActive));
  if (query.fromUtc) params.set("fromUtc", query.fromUtc);
  if (query.toUtc) params.set("toUtc", query.toUtc);

  const res = await api.get(`/admin/reports/surveys?${params.toString()}`);
  return unwrap<ReportSurveyListItemDto[]>(res);
}

export async function getReportSurveyUsers(surveyId: string): Promise<ReportSurveyUsersDto> {
  const res = await api.get(`/admin/reports/surveys/${surveyId}`);
  return unwrap<ReportSurveyUsersDto>(res);
}

export async function getReportSurveyStats(surveyId: string): Promise<ReportSurveyStatsDto> {
  const res = await api.get(`/admin/reports/surveys/${surveyId}/stats`);
  return unwrap<ReportSurveyStatsDto>(res);
}

export async function getReportQuestionStats(surveyId: string): Promise<ReportQuestionStatsDto[]> {
  const res = await api.get(`/admin/reports/surveys/${surveyId}/questions`);
  return unwrap<ReportQuestionStatsDto[]>(res);
}

export async function getReportUserAnswers(surveyId: string, userId: string): Promise<ReportUserAnswersDto> {
  const res = await api.get(`/admin/reports/surveys/${surveyId}/users/${userId}`);
  return unwrap<ReportUserAnswersDto>(res);
}

export type SubmissionsQuery = {
  page: number;
  pageSize: number;
  q?: string;
};

export async function listSurveySubmissions(
  surveyId: string,
  query: SubmissionsQuery
): Promise<PagedResult<ReportSubmissionListItemDto>> {
  const params = new URLSearchParams();
  params.set("page", String(query.page));
  params.set("pageSize", String(query.pageSize));
  if (query.q) params.set("q", query.q);

  const res = await api.get(`/admin/reports/surveys/${surveyId}/submissions?${params.toString()}`);
  return unwrap<PagedResult<ReportSubmissionListItemDto>>(res);
}
