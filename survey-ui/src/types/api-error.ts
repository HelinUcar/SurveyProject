export type ApiError = {
  code?: string;
  message?: string;
  errors?: Record<string, string[]>;
};
