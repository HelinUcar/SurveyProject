import { api } from "./api";

type CountSummary = {
  totalUsers: number;
  totalTemplates: number;
  totalQuestions: number;
  totalSurveys: number;
};

function unwrap<T>(res: unknown): T {
  if (res && typeof res === "object" && "data" in res) return (res as { data: T }).data;
  return res as T;
}

async function safeCount(getter: () => Promise<unknown>): Promise<number> {
  const res = await getter();
  const data = unwrap<unknown>(res);

  if (Array.isArray(data)) return data.length;

  // bazı endpointler paged döndürebilir: { items: [], total: number }
  if (data && typeof data === "object") {
    const maybe = data as { total?: number; items?: unknown[] };
    if (typeof maybe.total === "number") return maybe.total;
    if (Array.isArray(maybe.items)) return maybe.items.length;
  }

  return 0;
}

export async function getAdminDashboardCounts(): Promise<CountSummary> {
  // Burada URL’leri projendeki gerçek route’lara göre ayarla
  const [totalUsers, totalTemplates, totalQuestions, totalSurveys] = await Promise.all([
    safeCount(() => api.get("/admin/users")),
    safeCount(() => api.get("/admin/answer-templates")),
    safeCount(() => api.get("/admin/questions")),
    // bazen sende /api/admin/surveys idi:
    safeCount(() => api.get("/api/admin/surveys").catch(() => api.get("/admin/surveys"))),
  ]);

  return { totalUsers, totalTemplates, totalQuestions, totalSurveys };
}
