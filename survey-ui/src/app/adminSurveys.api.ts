// src/app/adminSurveys.api.ts
import { api } from "./api";

export type SurveyListItemDto = {
  id: string;
  title: string;
  isActive: boolean;
  startAtUtc: string;
  endAtUtc: string;
  createdAtUtc: string;
};

export type TemplateOptionDto = { id: string; text: string; order: number };

export type QuestionInSurveyDto = {
  order: number;
  questionId: string;
  questionText: string;
  templateId: string;
  templateName: string;
  options: TemplateOptionDto[];
};

export type SurveyDetailDto = {
  id: string;
  title: string;
  description?: string | null;
  isActive: boolean;
  startAtUtc: string;
  endAtUtc: string;
  questions: QuestionInSurveyDto[];
  assignedUserIds: string[];
};

export type CreateSurveyRequest = {
  title: string;
  description?: string | null;
  startAtUtc: string; // ISO
  endAtUtc: string;   // ISO
  isActive: boolean;
  questionIds: string[];
  userIds: string[];
};

export type UpdateSurveyRequest = CreateSurveyRequest;

function unwrap<T>(res: unknown): T {
  if (res && typeof res === "object" && "data" in res) return (res as { data: T }).data;
  return res as T;
}

export async function listAdminSurveys(): Promise<SurveyListItemDto[]> {
  const res = await api.get("/admin/surveys");
  return unwrap<SurveyListItemDto[]>(res);
}

export async function getAdminSurvey(id: string): Promise<SurveyDetailDto> {
  const res = await api.get(`/admin/surveys/${id}`);
  return unwrap<SurveyDetailDto>(res);
}

export async function createAdminSurvey(payload: CreateSurveyRequest): Promise<{ id: string }> {
  const res = await api.post("/admin/surveys", payload);
  return unwrap<{ id: string }>(res);
}

export async function updateAdminSurvey(id: string, payload: UpdateSurveyRequest): Promise<{ id: string }> {
  const res = await api.put(`/admin/surveys/${id}`, payload);
  return unwrap<{ id: string }>(res);
}

export async function deleteAdminSurvey(id: string): Promise<void> {
  await api.delete(`/admin/surveys/${id}`);
}
