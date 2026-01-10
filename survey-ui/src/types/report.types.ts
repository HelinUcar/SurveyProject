export type ReportSurveyListItemDto = {
  id: string;
  title: string;
  isActive: boolean;
  startAtUtc: string;
  endAtUtc: string;
  createdAtUtc: string;
  assignedCount: number;
  submittedCount: number;
  submissionRate: number; // 0-1
};

export type ReportSurveyBriefDto = {
  id: string;
  title: string;
  isActive: boolean;
  startAtUtc: string;
  endAtUtc: string;
};

export type ReportSubmittedUserDto = {
  userId: string;
  email: string;
  submittedAtUtc: string;
};

export type ReportNotSubmittedUserDto = {
  userId: string;
  email: string;
  assignedAtUtc: string;
};

export type ReportSurveyUsersDto = {
  survey: ReportSurveyBriefDto;
  submittedUsers: ReportSubmittedUserDto[];
  notSubmittedUsers: ReportNotSubmittedUserDto[];
};

export type ReportSurveyStatsDto = {
  surveyId: string;
  title: string;
  assignedCount: number;
  submittedCount: number;
  submissionRate: number; // 0-1
  firstSubmittedAtUtc?: string | null;
  lastSubmittedAtUtc?: string | null;
};

export type ReportOptionStatDto = {
  optionId: string;
  optionText: string;
  count: number;
  ratio: number; // 0-1
};

export type ReportQuestionStatsDto = {
  questionId: string;
  questionText: string;
  totalAnswers: number;
  options: ReportOptionStatDto[];
};

export type ReportAnswerDto = {
  questionId: string;
  questionText: string;
  selectedOptionId: string;
  selectedOptionText: string;
};

export type ReportUserAnswersDto = {
  responseId: string;
  surveyId: string;
  userId: string;
  submittedAtUtc: string;
  answers: ReportAnswerDto[];
};

export type ReportSubmissionListItemDto = {
  responseId: string;
  userId: string;
  email: string;
  submittedAtUtc: string;
};

export type PagedResult<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};
