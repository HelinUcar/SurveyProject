import type { AssignedSurvey } from "../types/survey.types";
import { api } from "./api";

type AssignedSurveyApi = {
  id: string;
  title: string;
  description?: string | null;
  startAtUtc: string;
  endAtUtc: string;
  assignedAtUtc: string;
  isActive: boolean;
  isSubmitted: boolean; // ✅ backend’den gelen alan
};

function toAssignedSurvey(x: AssignedSurveyApi): AssignedSurvey {
  return {
    id: x.id,
    title: x.title,
    description: x.description ?? null,
    startAtUtc: x.startAtUtc,
    endAtUtc: x.endAtUtc,
    assignedAtUtc: x.assignedAtUtc,
    isActive: x.isActive,

    // ✅  standardı
    isCompleted: x.isSubmitted,
  };
}

export async function getAssignedSurveys(): Promise<AssignedSurvey[]> {
  const res = await api.get<AssignedSurveyApi[]>("/user/surveys");
  // axios ise res.data, fetch wrapper ise direkt array olabilir:
  const data = (res as unknown as { data?: AssignedSurveyApi[] }).data ?? (res as unknown as AssignedSurveyApi[]);
  return data.map(toAssignedSurvey);
}
