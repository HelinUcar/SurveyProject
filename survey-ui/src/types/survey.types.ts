export type AssignedSurvey = {
  id: string;
  title: string;
  description?: string | null;
  startAtUtc: string;
  endAtUtc: string;
  assignedAtUtc: string;
  isActive: boolean;
  isCompleted: boolean; // UI: backend isSubmitted’dan mapleniyor
};
