import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { listReportSurveys } from "../../../app/admin.reports.api";
import type { ReportSurveyListItemDto } from "../../../types/report.types";

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function pct(rate: number) {
  const n = Number.isFinite(rate) ? rate : 0;
  return `${Math.round(n * 100)}%`;
}

export default function ReportsSurveysPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ReportSurveyListItemDto[]>([]);

  const [search, setSearch] = useState("");
  const [isActive, setIsActive] = useState<"all" | "true" | "false">("all");

  // Pagination (client-side)
  const [page, setPage] = useState(1);
  const pageSize = 5;

  // Debounce + request race guard
  const debounceMs = 350;
  const reqIdRef = useRef(0);

  async function load(params: {
    search: string;
    isActive: "all" | "true" | "false";
  }) {
    const reqId = ++reqIdRef.current;

    try {
      setLoading(true);

      const data = await listReportSurveys({
        search: params.search.trim() || undefined,
        isActive:
          params.isActive === "all" ? undefined : params.isActive === "true",
      });

      // En son istek değilse UI'ı güncelleme
      if (reqId !== reqIdRef.current) return;

      setItems(data);
      setPage(1); // yeni sonuç geldiğinde sayfayı başa al
    } catch (err: unknown) {
      if (reqId !== reqIdRef.current) return;

      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message ?? "Rapor anketleri alınamadı");
    } finally {
      setLoading(false);
    }
  }

  // İlk load
  useEffect(() => {
    void load({ search, isActive });
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void load({ search, isActive });
    }, debounceMs);

    return () => window.clearTimeout(t);
  }, [search, isActive]);

  // Server-side filtreli geliyor; ekstra client-side filtre yok.
  const filtered = useMemo(() => items, [items]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageSafe = Math.min(Math.max(1, page), totalPages);

  const pagedRows = useMemo(() => {
    const start = (pageSafe - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, pageSafe]);

  const from = total === 0 ? 0 : (pageSafe - 1) * pageSize + 1;
  const to = total === 0 ? 0 : Math.min(pageSafe * pageSize, total);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Raporlar</h1>
          <p className="mt-1 text-sm text-gray-600">
            Anket bazlı sonuçlar ve detay raporlar.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setIsActive("all")}
              className={`rounded-lg px-3 py-2 text-sm ring-1 ${
                isActive === "all"
                  ? "bg-indigo-50 text-indigo-700 ring-indigo-100"
                  : "bg-white text-gray-700 ring-gray-100 hover:bg-gray-50"
              }`}
            >
              Tümü
            </button>
            <button
              type="button"
              onClick={() => setIsActive("true")}
              className={`rounded-lg px-3 py-2 text-sm ring-1 ${
                isActive === "true"
                  ? "bg-indigo-50 text-indigo-700 ring-indigo-100"
                  : "bg-white text-gray-700 ring-gray-100 hover:bg-gray-50"
              }`}
            >
              Aktif
            </button>
            <button
              type="button"
              onClick={() => setIsActive("false")}
              className={`rounded-lg px-3 py-2 text-sm ring-1 ${
                isActive === "false"
                  ? "bg-indigo-50 text-indigo-700 ring-indigo-100"
                  : "bg-white text-gray-700 ring-gray-100 hover:bg-gray-50"
              }`}
            >
              Pasif
            </button>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center md:w-auto">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ara: anket adı"
              className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300 sm:w-80"
            />
            <div className="text-xs text-gray-500 sm:self-center">
              {loading ? "Aranıyor..." : " "}
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-sm text-gray-600">Yükleniyor...</div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200/60 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr className="border-b border-gray-200/60">
                  <th className="px-4 py-3 text-left font-medium">Anket</th>
                  <th className="px-4 py-3 text-left font-medium">Tarih</th>
                  <th className="px-4 py-3 text-left font-medium">Atanan</th>
                  <th className="px-4 py-3 text-left font-medium">
                    Cevaplayan
                  </th>
                  <th className="px-4 py-3 text-left font-medium">Oran</th>
                  <th className="px-4 py-3 text-right font-medium">Detay</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200/60">
                {filtered.length === 0 ? (
                  <tr>
                    <td className="px-4 py-6 text-gray-600" colSpan={6}>
                      Kayıt bulunamadı.
                    </td>
                  </tr>
                ) : (
                  pagedRows.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50/60">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">
                          {s.title}
                        </div>
                        <div className="mt-1 text-xs text-gray-500">
                          {s.isActive ? "Aktif" : "Pasif"} • Oluşturma:{" "}
                          {formatDate(s.createdAtUtc)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {formatDate(s.startAtUtc)} - {formatDate(s.endAtUtc)}
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {s.assignedCount}
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {s.submittedCount}
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {pct(s.submissionRate)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/admin/reports/${s.id}`}
                          className="inline-flex items-center rounded-lg bg-gray-900 px-3 py-2 text-sm text-white hover:bg-gray-800"
                        >
                          Aç
                        </Link>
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
              <span className="font-medium">{from}</span>–
              <span className="font-medium">{to}</span> /{" "}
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
      )}
    </div>
  );
}
