import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import {
  deleteAdminSurvey,
  listAdminSurveys,
  type SurveyListItemDto,
} from "../../app/adminSurveys.api";

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function SurveysPage() {
  const [items, setItems] = useState<SurveyListItemDto[]>([]);
  const [loading, setLoading] = useState(true);

  // Search
  const [q, setQ] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const pageSize = 5;

  useEffect(() => {
    listAdminSurveys()
      .then(setItems)
      .catch((err: unknown) =>
        toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Anketler alınamadı")
      )
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const total = items.length;
    const active = items.filter((x) => x.isActive).length;
    return { total, active };
  }, [items]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return items;

    return items.filter((s) => {
      const title = (s.title ?? "").toLowerCase();
      const activeText = s.isActive ? "aktif" : "pasif";
      // İstersen ID ile de aratabilirsin:
      const id = (s.id ?? "").toLowerCase();
      return (
        title.includes(query) ||
        activeText.includes(query) ||
        id.includes(query)
      );
    });
  }, [items, q]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageSafe = Math.min(Math.max(1, page), totalPages);

  const pagedRows = useMemo(() => {
    const start = (pageSafe - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, pageSafe]);

  const from = total === 0 ? 0 : (pageSafe - 1) * pageSize + 1;
  const to = total === 0 ? 0 : Math.min(pageSafe * pageSize, total);

  async function onDelete(id: string) {
    // eslint: window.confirm ok
    const ok = window.confirm("Bu anket silinsin mi?");
    if (!ok) return;

    try {
      await deleteAdminSurvey(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
      toast.success("Silindi");
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Silme başarısız");
    }
  }

  if (loading)
    return <div className="text-sm text-gray-600">Yükleniyor...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Anketler</h1>
          <p className="mt-1 text-sm text-gray-600">
            Toplam: <span className="font-medium">{stats.total}</span> · Aktif:{" "}
            <span className="font-medium">{stats.active}</span>
          </p>
        </div>

        <Link
          to="/admin/surveys/new"
          className="inline-flex items-center rounded-lg bg-gray-900 px-3 py-2 text-sm text-white hover:bg-gray-800"
        >
          Yeni Anket
        </Link>
      </div>

      {/* Search */}
      <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1); // arama değişince sayfayı başa al
          }}
          placeholder="Ara: başlık / aktif-pasif"
          className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200/60 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr className="border-b border-gray-200/60">
                <th className="px-4 py-3 text-left font-medium">Başlık</th>
                <th className="px-4 py-3 text-left font-medium">Başlangıç</th>
                <th className="px-4 py-3 text-left font-medium">Bitiş</th>
                <th className="px-4 py-3 text-left font-medium">Aktif</th>
                <th className="px-4 py-3 text-right font-medium">İşlem</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200/60">
              {filtered.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-gray-600" colSpan={5}>
                    Kayıt yok.
                  </td>
                </tr>
              ) : (
                pagedRows.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{s.title}</div>
                      <div className="mt-1 text-xs text-gray-500">
                        Oluşturma: {formatDate(s.createdAtUtc)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(s.startAtUtc)}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(s.endAtUtc)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ring-1 ${
                          s.isActive
                            ? "bg-green-50 text-green-700 ring-green-100"
                            : "bg-gray-50 text-gray-700 ring-gray-100"
                        }`}
                      >
                        {s.isActive ? "Aktif" : "Pasif"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/admin/surveys/${s.id}`}
                          className="rounded-lg bg-white px-3 py-2 text-sm text-gray-900 ring-1 ring-gray-200 hover:bg-gray-50"
                        >
                          Düzenle
                        </Link>
                        <button
                          type="button"
                          onClick={() => onDelete(s.id)}
                          className="rounded-lg bg-white px-3 py-2 text-sm text-red-700 ring-1 ring-red-100 hover:bg-red-50"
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
            <span className="font-medium">{from}</span>–<span className="font-medium">{to}</span>{" "}
            / <span className="font-medium">{total}</span> kayıt • Sayfa{" "}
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
