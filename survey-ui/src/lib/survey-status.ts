import { timeOf } from "./format";

export type SurveyStatus = "open" | "upcoming" | "ended" | "passive";

export function surveyStatus(s: { isActive: boolean; startAtUtc: string; endAtUtc: string }): SurveyStatus {
  if (!s.isActive) return "passive";
  const now = Date.now();
  if (now < timeOf(s.startAtUtc)) return "upcoming";
  if (now > timeOf(s.endAtUtc)) return "ended";
  return "open";
}
