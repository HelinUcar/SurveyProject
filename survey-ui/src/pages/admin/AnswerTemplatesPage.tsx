import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import {
  deleteAnswerTemplate,
  listAnswerTemplates,
  type AnswerTemplateDto, 
} from "../../app/adminAnswerTemplates.api";
import type { ApiError } from "../../types/api-error";

function formatDateOnly(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getErrorMessage(err: unknown, fallback: string) {
  const e = err as { response?: { data?: ApiError } };
  return e?.response?.data?.message ?? fallback;
}

export default function AnswerTemplatesPage() {
  const [items, setItems] = useState<AnswerTemplateDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const pageSize = 5;

  useEffect(() => {
    listAnswerTemplates()
      .then(setItems)
      .catch((err: unknown) => toast.error(getErrorMessage(err, "Şablonlar alınamadı")))
      .finally(() => setLoading(false));
  }, []);

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return items;

    return items.filter((x) => {
      const name = (x.name ?? "").toLowerCase();
      const optionsText = (x.options ?? [])
        .map((o) => (o.text ?? "").toLowerCase())
        .join(" ");
      return name.includes(query) || optionsText.includes(query);
    });
  }, [items, q]);

  // Client-side pagination (5 items per page)
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageSafe = Math.min(Math.max(1, page), totalPages);

  const pagedRows = useMemo(() => {
    const start = (pageSafe - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, pageSafe]);

  const from = total === 0 ? 0 : (pageSafe - 1) * pageSize + 1;
  const to = total === 0 ? 0 : Math.min(pageSafe * pageSize, total);

  async function onDelete(id: string) {
    const ok = window.confirm("Bu cevap şablonunu silmek istediğine emin misin?");
    if (!ok) return;

    try {
      await deleteAnswerTemplate(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
      toast.success("Şablon silindi");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Silme işlemi başarısız"));
    }
  }

  if (loading) return <div className="text-sm text-gray-600">Yükleniyor...</div>;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Cevap Şablonları</h1>
          <p className="mt-1 text-sm text-gray-600">
            Toplam: <span className="font-medium">{items.length}</span>
          </p>
        </div>

        <Link
          to="/admin/answer-templates/new"
          className="inline-flex items-center rounded-lg bg-gray-900 px-3 py-2 text-sm text-white hover:bg-gray-800"
        >
          Yeni Şablon
        </Link>
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1); // arama değişince sayfayı başa al
          }}
          placeholder="Ara: şablon adı / şık metni"
          className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200/60 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr className="border-b border-gray-200/60">
                <th className="px-4 py-3 text-left font-medium">Şablon</th>
                <th className="px-4 py-3 text-left font-medium">Şıklar</th>
                <th className="px-4 py-3 text-left font-medium">Oluşturulma</th>
                <th className="px-4 py-3 text-right font-medium">İşlem</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200/60">
              {rows.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-gray-600" colSpan={4}>
                    Kayıt bulunamadı.
                  </td>
                </tr>
              ) : (
                pagedRows.map((x) => (
                  <tr key={x.id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{x.name}</div>
                      <div className="mt-1 text-xs text-gray-500">
                        ID: <span className="font-mono">{x.id}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-gray-700">
                      <div className="text-xs text-gray-500">{(x.options ?? []).length} adet</div>
                    </td>

                    <td className="px-4 py-3 text-gray-700">{formatDateOnly(x.createdAtUtc)}</td>

                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <Link
                          to={`/admin/answer-templates/${x.id}`}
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

        {/* Footer / Pagination */}
        <div className="flex items-center justify-between gap-3 border-t border-gray-200/60 px-4 py-3 text-sm">
          <div className="text-gray-600">
            <span className="font-medium">{from}</span>–<span className="font-medium">{to}</span> /{" "}
            <span className="font-medium">{total}</span> kayıt • Sayfa{" "}
            <span className="font-medium">{pageSafe}</span> /{" "}
            <span className="font-medium">{totalPages}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={pageSafe <= 1}
              className="rounded-lg bg-white px-3 py-2 text-sm text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Önceki
            </button>

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={pageSafe >= totalPages}
              className="rounded-lg bg-white px-3 py-2 text-sm text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Sonraki
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
