import { api } from "./api";


export type AnswerTemplateOptionDto = {
  id: string;
  text: string;
  order: number;
};

export type AnswerTemplateDto = {
  id: string;
  name: string;
  createdAtUtc: string;
  options: AnswerTemplateOptionDto[];
};

export type CreateAnswerTemplateRequest = {
  name: string;
  options: string[];
};

export type UpdateAnswerTemplateRequest = {
  name: string;
  options: string[];
};

function unwrap<T>(res: unknown): T {
  // axios => { data }, fetch wrapper => direkt data
  if (res && typeof res === "object" && "data" in res) {
    return (res as { data: T }).data;
  }
  return res as T;
}

/* ============================
   CRUD
   ============================ */

export async function listAnswerTemplates(): Promise<AnswerTemplateDto[]> {
  const res = await api.get("/admin/answer-templates");
  return unwrap<AnswerTemplateDto[]>(res);
}

export async function getAnswerTemplate(id: string): Promise<AnswerTemplateDto> {
  const res = await api.get(`/admin/answer-templates/${id}`);
  return unwrap<AnswerTemplateDto>(res);
}

export async function createAnswerTemplate(
  payload: CreateAnswerTemplateRequest
): Promise<{ id: string }> {
  const res = await api.post("/admin/answer-templates", payload);
  return unwrap<{ id: string }>(res);
}

export async function updateAnswerTemplate(
  id: string,
  payload: UpdateAnswerTemplateRequest
): Promise<{ id: string }> {
  const res = await api.put(`/admin/answer-templates/${id}`, payload);
  return unwrap<{ id: string }>(res);
}

export async function deleteAnswerTemplate(id: string): Promise<void> {
  await api.delete(`/admin/answer-templates/${id}`);
}
