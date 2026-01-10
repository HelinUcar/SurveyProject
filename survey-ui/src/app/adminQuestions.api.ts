import { api } from "./api";

export type AdminQuestionDto = {
  id: string;
  text: string;
  answerTemplateId: string;
  template: {
    id: string;
    name: string;
  } | null;
  createdAtUtc: string;
};

export type CreateQuestionRequest = {
  text: string;
  answerTemplateId: string;
};

export type UpdateQuestionRequest = {
  text: string;
  answerTemplateId: string;
};


function unwrap<T>(res: unknown): T {
  if (res && typeof res === "object" && "data" in res) return (res as { data: T }).data;
  return res as T;
}

export async function listQuestions(): Promise<AdminQuestionDto[]> {
  const res = await api.get("/admin/questions");
  return unwrap<AdminQuestionDto[]>(res);
}

export async function getQuestion(id: string): Promise<AdminQuestionDto> {
  const res = await api.get(`/admin/questions/${id}`);
  return unwrap<AdminQuestionDto>(res);
}

export async function createQuestion(payload: CreateQuestionRequest): Promise<{ id: string }> {
  const res = await api.post("/admin/questions", payload);
  return unwrap<{ id: string }>(res);
}

export async function updateQuestion(id: string, payload: UpdateQuestionRequest): Promise<{ id: string }> {
  const res = await api.put(`/admin/questions/${id}`, payload);
  return unwrap<{ id: string }>(res);
}

export async function deleteQuestion(id: string): Promise<void> {
  await api.delete(`/admin/questions/${id}`);
}
