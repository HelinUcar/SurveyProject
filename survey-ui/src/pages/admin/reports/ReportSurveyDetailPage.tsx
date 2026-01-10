import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";

import {
  getReportQuestionStats,
  getReportSurveyStats,
  listSurveySubmissions,
  getReportUserAnswers,
} from "../../../app/admin.reports.api";

import type {
  PagedResult,
  ReportQuestionStatsDto,
  ReportSurveyStatsDto,
  ReportSubmissionListItemDto,
  ReportUserAnswersDto,
} from "../../../types/report.types";

function formatDate(iso?: string | null) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function formatDateTime(iso?: string | null) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("tr-TR");
}

function pct(rate: number) {
  const n = Number.isFinite(rate) ? rate : 0;
  return `${Math.round(n * 100)}%`;
}

function clamp01(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
      <div className="absolute left-1/2 top-1/2 w-[min(720px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200/60 px-5 py-4">
          <div className="text-sm font-semibold text-gray-900">{title}</div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-gray-600 hover:bg-gray-100"
          >
            Kapat
          </button>
        </div>
        <div className="max-h-[70vh] overflow-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export default function ReportSurveyDetailPage() {
  const { surveyId } = useParams();
  const id = surveyId ?? "";

  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState<ReportSurveyStatsDto | null>(null);
  const [questions, setQuestions] = useState<ReportQuestionStatsDto[]>([]);

  // submissions table state
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [submissions, setSubmissions] = useState<PagedResult<ReportSubmissionListItemDto> | null>(null);

  // modal
  const [answersOpen, setAnswersOpen] = useState(false);
  const [answersLoading, setAnswersLoading] = useState(false);
  const [answers, setAnswers] = useState<ReportUserAnswersDto | null>(null);

  async function loadAll() {
    try {
      setLoading(true);

      const [s, qs] = await Promise.all([
        getReportSurveyStats(id),
        getReportQuestionStats(id),
      ]);

      setStats(s);
      setQuestions(qs);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message ?? "Rapor detayı alınamadı");
    } finally {
      setLoading(false);
    }
  }

  async function loadSubmissions(nextPage: number) {
    try {
      const data = await listSurveySubmissions(id, {
        page: nextPage,
        pageSize,
        q: q.trim() || undefined,
      });
      setSubmissions(data);
      setPage(nextPage);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message ?? "Submissions alınamadı");
    }
  }

  useEffect(() => {
    if (!id) return;
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!id) return;
    void loadSubmissions(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const totalPages = useMemo(() => {
    if (!submissions) return 1;
    return Math.max(1, Math.ceil(submissions.total / submissions.pageSize));
  }, [submissions]);

  async function openAnswers(userId: string) {
    try {
      setAnswersOpen(true);
      setAnswersLoading(true);
      setAnswers(null);

      const data = await getReportUserAnswers(id, userId);
      setAnswers(data);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message ?? "Kullanıcı cevapları alınamadı");
      setAnswersOpen(false);
    } finally {
      setAnswersLoading(false);
    }
  }

  if (!id) return <div className="text-sm text-gray-600">surveyId bulunamadı.</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link to="/admin/reports" className="text-sm text-indigo-600 hover:text-indigo-500">
              ← Raporlar
            </Link>
          </div>

          <h1 className="mt-2 text-xl font-semibold text-gray-900">
            {stats?.title ?? "Rapor Detay"}
          </h1>
          {stats && (
            <p className="mt-1 text-sm text-gray-600">
              Atanan: <span className="font-medium">{stats.assignedCount}</span> · Cevaplayan:{" "}
              <span className="font-medium">{stats.submittedCount}</span> · Oran:{" "}
              <span className="font-medium">{pct(stats.submissionRate)}</span>
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-800"
        >
          Yenile
        </button>
      </div>

      {loading ? (
        <div className="text-sm text-gray-600">Yükleniyor...</div>
      ) : (
        <>
          {/* Stats cards */}
          {stats && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
                <div className="text-xs text-gray-500">Atanan</div>
                <div className="mt-1 text-2xl font-semibold text-gray-900">{stats.assignedCount}</div>
              </div>

              <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
                <div className="text-xs text-gray-500">Cevaplayan</div>
                <div className="mt-1 text-2xl font-semibold text-gray-900">{stats.submittedCount}</div>
              </div>

              <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
                <div className="text-xs text-gray-500">Dönüş Oranı</div>
                <div className="mt-1 text-2xl font-semibold text-gray-900">{pct(stats.submissionRate)}</div>
                <div className="mt-2 h-2 rounded-full bg-gray-100">
                  <div
                    className="h-2 rounded-full bg-indigo-500"
                    style={{ width: `${Math.round(clamp01(stats.submissionRate) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
                <div className="text-xs text-gray-500">İlk / Son</div>
                <div className="mt-1 text-sm text-gray-900">
                  <div>İlk: {formatDate(stats.firstSubmittedAtUtc)}</div>
                  <div>Son: {formatDate(stats.lastSubmittedAtUtc)}</div>
                </div>
              </div>
            </div>
          )}

          {/* Question breakdown */}
          <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-gray-900">Soru Dağılımları</div>
                <div className="mt-1 text-xs text-gray-500">Seçenek bazlı sayım ve oranlar</div>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {questions.length === 0 ? (
                <div className="text-sm text-gray-600">Henüz cevap yok.</div>
              ) : (
                questions.map((qst) => (
                  <div key={qst.questionId} className="rounded-2xl border border-gray-200/60 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{qst.questionText}</div>
                        <div className="mt-1 text-xs text-gray-500">Toplam: {qst.totalAnswers}</div>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      {qst.options.map((o) => (
                        <div key={o.optionId} className="rounded-xl border border-gray-200/60 p-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-sm text-gray-900">{o.optionText}</div>
                            <div className="text-sm text-gray-700">
                              {o.count} • {pct(o.ratio)}
                            </div>
                          </div>
                          <div className="mt-2 h-2 rounded-full bg-gray-100">
                            <div
                              className="h-2 rounded-full bg-indigo-500"
                              style={{ width: `${Math.round(clamp01(o.ratio) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Submissions datatable */}
          <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-semibold text-gray-900">Cevaplayanlar</div>
                <div className="mt-1 text-xs text-gray-500">
                  {submissions ? `Toplam: ${submissions.total}` : "—"}
                </div>
              </div>

              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Ara: email"
                  className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300 sm:w-72"
                />
                <button
                  type="button"
                  onClick={() => void loadSubmissions(1)}
                  className="rounded-lg bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-800"
                >
                  Ara
                </button>
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-gray-200/60">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr className="border-b border-gray-200/60">
                      <th className="px-4 py-3 text-left font-medium">Email</th>
                      <th className="px-4 py-3 text-left font-medium">Gönderim</th>
                      <th className="px-4 py-3 text-right font-medium">Detay</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-200/60">
                    {submissions?.items?.length ? (
                      submissions.items.map((r) => (
                        <tr key={r.responseId} className="hover:bg-gray-50/60">
                          <td className="px-4 py-3">
                            <div className="font-medium text-gray-900">{r.email}</div>
                            <div className="mt-1 text-xs text-gray-500">{r.userId}</div>
                          </td>
                          <td className="px-4 py-3 text-gray-700">{formatDateTime(r.submittedAtUtc)}</td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => void openAnswers(r.userId)}
                              className="inline-flex items-center rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-700 ring-1 ring-indigo-100 hover:bg-indigo-100"
                            >
                              Cevaplar
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="px-4 py-6 text-gray-600" colSpan={3}>
                          Kayıt bulunamadı.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            <div className="mt-3 flex items-center justify-between gap-3 text-sm">
              <div className="text-gray-600">
                Sayfa {page} / {totalPages}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void loadSubmissions(Math.max(1, page - 1))}
                  disabled={page <= 1}
                  className="rounded-lg bg-white px-3 py-2 text-sm text-gray-700 ring-1 ring-gray-200 disabled:opacity-40"
                >
                  Önceki
                </button>
                <button
                  type="button"
                  onClick={() => void loadSubmissions(Math.min(totalPages, page + 1))}
                  disabled={page >= totalPages}
                  className="rounded-lg bg-white px-3 py-2 text-sm text-gray-700 ring-1 ring-gray-200 disabled:opacity-40"
                >
                  Sonraki
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Answers modal */}
      <Modal
        open={answersOpen}
        title="Kullanıcı Cevapları"
        onClose={() => {
          setAnswersOpen(false);
          setAnswers(null);
        }}
      >
        {answersLoading ? (
          <div className="text-sm text-gray-600">Yükleniyor...</div>
        ) : answers ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-gray-200/60 p-3">
              <div className="text-xs text-gray-500">Gönderim</div>
              <div className="mt-1 text-sm text-gray-900">{formatDateTime(answers.submittedAtUtc)}</div>
              <div className="mt-1 text-xs text-gray-500">ResponseId: {answers.responseId}</div>
            </div>

            <div className="space-y-2">
              {answers.answers.map((a) => (
                <div key={a.questionId} className="rounded-xl border border-gray-200/60 p-3">
                  <div className="text-sm font-medium text-gray-900">{a.questionText}</div>
                  <div className="mt-1 text-sm text-gray-700">
                    Seçim: <span className="font-medium">{a.selectedOptionText}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-sm text-gray-600">Kayıt yok.</div>
        )}
      </Modal>
    </div>
  );
}
