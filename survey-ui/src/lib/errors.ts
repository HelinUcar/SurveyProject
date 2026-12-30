import type { ApiError } from "../types/api-error";

export function apiError(err: unknown): ApiError | undefined {
  return (err as { response?: { data?: ApiError } })?.response?.data;
}

/** API'nin döndürdüğü mesajı, yoksa verilen metni döndürür */
export function errorMessage(err: unknown, fallback: string) {
  return apiError(err)?.message ?? fallback;
}

/** Alan hataları varsa ilkini, yoksa genel mesajı döndürür */
export function firstErrorMessage(err: unknown, fallback: string) {
  const data = apiError(err);
  return Object.values(data?.errors ?? {})[0]?.[0] ?? data?.message ?? fallback;
}
