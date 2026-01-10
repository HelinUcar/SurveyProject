import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { deleteQuestion, listQuestions, type AdminQuestionDto } from "../../app/adminQuestions.api";
import { listAnswerTemplates, type AnswerTemplateDto } from "../../app/adminAnswerTemplates.api";

type ApiError = { code?: string; message?: string };

function getApiError(err: unknown): ApiError | null {
  const e = err as { response?: { data?: ApiError } };
  return e?.response?.data ?? null;
}

function formatDateOnly(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function QuestionsPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<AdminQuestionDto[]>([]);
  const [templates, setTemplates] = useState<AnswerTemplateDto[]>([]);
  const [q, setQ] = useState("");

  // pagination
  const [page, setPage] = useState(1);
  const pageSize = 5;

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [qs, ts] = await Promise.all([listQuestions(), listAnswerTemplates()]);
        setItems(qs);
        setTemplates(ts);
      } catch (err: unknown) {
        toast.error(getApiError(err)?.message ?? "Sorular alınamadı");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const templateNameById = useMemo(() => {
    const m = new Map<string, string>();
    for (const t of templates) m.set(t.id, t.name);
    return m;
  }, [templates]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return items;

    return items.filter((x) => {
      const text = (x.text ?? "").toLowerCase();
      const tname = (templateNameById.get(x.answerTemplateId) ?? "").toLowerCase();
      return text.includes(query) || tname.includes(query);
    });
  }, [items, q, templateNameById]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageSafe = Math.min(Math.max(1, page), totalPages);

  const rows = useMemo(() => {
    const start = (pageSafe - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, pageSafe]);

  const from = total === 0 ? 0 : (pageSafe - 1) * pageSize + 1;
  const to = total === 0 ? 0 : Math.min(pageSafe * pageSize, total);

  useEffect(() => {
    // filtre değişince sayfayı 1'e çek
    setPage(1);
  }, [q]);

  async function onDelete(id: string) {
    const ok = window.confirm("Bu soruyu silmek istiyor musun?");
    if (!ok) return;

    try {
      await deleteQuestion(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
      toast.success("Soru silindi");
    } catch (err: unknown) {
      const apiErr = getApiError(err);
      toast.error(apiErr?.message ?? "Silme başarısız");
    }
  }

  if (loading) return <div className="text-sm text-gray-600">Yükleniyor...</div>;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Sorular</h1>
          <p className="mt-1 text-sm text-gray-600">
            Toplam: <span className="font-medium">{items.length}</span>
          </p>
        </div>

        <Link
          to="/admin/questions/new"
          className="inline-flex items-center rounded-lg bg-gray-900 px-3 py-2 text-sm text-white hover:bg-gray-800"
        >
          Yeni Soru
        </Link>
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ara: soru metni / şablon adı"
          className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200/60 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr className="border-b border-gray-200/60">
                <th className="px-4 py-3 text-left font-medium">Soru</th>
                <th className="px-4 py-3 text-left font-medium">Şablon</th>
                <th className="px-4 py-3 text-left font-medium">Oluşturulma</th>
                <th className="px-4 py-3 text-right font-medium">İşlem</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200/60">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-gray-600">
                    Kayıt bulunamadı.
                  </td>
                </tr>
              ) : (
                rows.map((x) => (
                  <tr key={x.id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900 line-clamp-2">{x.text}</div>
                      <div className="mt-1 text-xs text-gray-500 font-mono">ID: {x.id}</div>
                    </td>

                    <td className="px-4 py-3 text-gray-700">
                      {templateNameById.get(x.answerTemplateId) ?? "—"}
                    </td>

                    <td className="px-4 py-3 text-gray-700">{formatDateOnly(x.createdAtUtc)}</td>

                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <Link
                          to={`/admin/questions/${x.id}`}
                          className="rounded-lg bg-white px-3 py-2 text-sm text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50"
                        >
                          Düzenle
                        </Link>

                        <button
                          type="button"
                          onClick={() => void onDelete(x.id)}
                          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-100 hover:bg-red-100"
                        >
                          Sil
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-gray-200/60 px-4 py-3 text-sm">
          <div className="text-gray-600">
            <span className="font-medium">{from}</span>–<span className="font-medium">{to}</span> /{" "}
            <span className="font-medium">{total}</span> kayıt • Sayfa{" "}
            <span className="font-medium">{pageSafe}</span> /{" "}
            <span className="font-medium">{totalPages}</span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={pageSafe <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg bg-white px-3 py-2 text-sm text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40"
            >
              Önceki
            </button>
            <button
              type="button"
              disabled={pageSafe >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg bg-white px-3 py-2 text-sm text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40"
            >
              Sonraki
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
