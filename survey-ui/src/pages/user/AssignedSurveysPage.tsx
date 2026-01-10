import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { getAssignedSurveys } from "../../app/surveys.api";
import type { AssignedSurvey } from "../../types/survey.types";

type SortKey = "title" | "startAtUtc" | "endAtUtc" | "assignedAtUtc" | "status";
type SortDir = "asc" | "desc";

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function isNowBetween(startIso: string, endIso: string) {
  const now = Date.now();
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  if (Number.isNaN(s) || Number.isNaN(e)) return true;
  return now >= s && now <= e;
}

function StatusPills({ s }: { s: AssignedSurvey }) {
  const canFill =
    s.isActive && !s.isCompleted && isNowBetween(s.startAtUtc, s.endAtUtc);

  const fillLabel = s.isCompleted ? "Dolduruldu" : canFill ? "Doldurulabilir" : "Kapalı";

  return (
    <div className="flex flex-wrap gap-2">
      <span
        className={`rounded-full px-2 py-0.5 text-xs ${
          s.isActive
            ? "bg-green-50 text-green-700 ring-1 ring-green-100"
            : "bg-gray-50 text-gray-700 ring-1 ring-gray-100"
        }`}
      >
        {s.isActive ? "Aktif" : "Pasif"}
      </span>

      <span
        className={`rounded-full px-2 py-0.5 text-xs ${
          s.isCompleted
            ? "bg-blue-50 text-blue-700 ring-1 ring-blue-100"
            : "bg-yellow-50 text-yellow-800 ring-1 ring-yellow-100"
        }`}
      >
        {s.isCompleted ? "Dolduruldu" : "Bekliyor"}
      </span>

      <span
        className={`rounded-full px-2 py-0.5 text-xs ${
          canFill
            ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100"
            : "bg-gray-50 text-gray-600 ring-1 ring-gray-100"
        }`}
      >
        {fillLabel}
      </span>
    </div>
  );
}

export default function AssignedSurveysPage() {
  const [items, setItems] = useState<AssignedSurvey[]>([]);
  const [loading, setLoading] = useState(true);

  // UI state
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [sortKey, setSortKey] = useState<SortKey>("assignedAtUtc");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  useEffect(() => {
    getAssignedSurveys()
      .then(setItems)
      .catch((err: unknown) => {
        const e = err as {
          response?: { data?: { message?: string }; status?: number };
          api?: { message?: string };
          message?: string;
        };

        const msg =
          e.response?.data?.message ??
          e.api?.message ??
          e.message ??
          "Anketler alınamadı";

        toast.error(msg);
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const total = items.length;
    const completed = items.filter((x) => x.isCompleted).length;
    const active = items.filter(
      (x) =>
        x.isActive && !x.isCompleted && isNowBetween(x.startAtUtc, x.endAtUtc)
    ).length;

    return { total, active, completed };
  }, [items]);

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();

    let data = items;

    if (filter === "active") {
      data = data.filter(
        (x) =>
          x.isActive && !x.isCompleted && isNowBetween(x.startAtUtc, x.endAtUtc)
      );
    } else if (filter === "completed") {
      data = data.filter((x) => x.isCompleted);
    }

    if (query) {
      data = data.filter((x) => {
        const t = (x.title ?? "").toLowerCase();
        const d = (x.description ?? "").toLowerCase();
        return t.includes(query) || d.includes(query);
      });
    }

    const dir = sortDir === "asc" ? 1 : -1;

    function statusRank(x: AssignedSurvey) {
      // sıralama için: doldurulabilir > bekliyor > dolduruldu > pasif
      const canFill =
        x.isActive && !x.isCompleted && isNowBetween(x.startAtUtc, x.endAtUtc);

      if (canFill) return 4;
      if (x.isActive && !x.isCompleted) return 3;
      if (x.isCompleted) return 2;
      return 1;
    }

    return [...data].sort((a, b) => {
      switch (sortKey) {
        case "title":
          return (a.title ?? "").localeCompare(b.title ?? "") * dir;

        case "startAtUtc":
          return (
            (new Date(a.startAtUtc).getTime() -
              new Date(b.startAtUtc).getTime()) *
            dir
          );

        case "endAtUtc":
          return (
            (new Date(a.endAtUtc).getTime() - new Date(b.endAtUtc).getTime()) *
            dir
          );

        case "assignedAtUtc":
          return (
            (new Date(a.assignedAtUtc).getTime() -
              new Date(b.assignedAtUtc).getTime()) *
            dir
          );

        case "status":
          return (statusRank(a) - statusRank(b)) * dir;

        default:
          return 0;
      }
    });
  }, [items, q, filter, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir("asc");
      return;
    }
    setSortDir((d) => (d === "asc" ? "desc" : "asc"));
  }

  const SortIcon = ({ active }: { active: boolean }) => (
    <span className={active ? "text-gray-600" : "text-gray-300"}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
        <path
          d="M8 10l4-4 4 4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M16 14l-4 4-4-4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );

  if (loading) return <div className="text-sm text-gray-600">Yükleniyor...</div>;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Atanan Anketler</h1>
          <p className="mt-1 text-sm text-gray-600">
            Toplam: <span className="font-medium">{stats.total}</span> · Aktif:{" "}
            <span className="font-medium">{stats.active}</span> · Bitirilen:{" "}
            <span className="font-medium">{stats.completed}</span>
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-gray-200/60 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`rounded-lg px-3 py-2 text-sm ${
                filter === "all"
                  ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100"
                  : "bg-white text-gray-700 hover:bg-gray-50 ring-1 ring-gray-100"
              }`}
            >
              Tümü
            </button>
            <button
              type="button"
              onClick={() => setFilter("active")}
              className={`rounded-lg px-3 py-2 text-sm ${
                filter === "active"
                  ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100"
                  : "bg-white text-gray-700 hover:bg-gray-50 ring-1 ring-gray-100"
              }`}
            >
              Aktif
            </button>
            <button
              type="button"
              onClick={() => setFilter("completed")}
              className={`rounded-lg px-3 py-2 text-sm ${
                filter === "completed"
                  ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100"
                  : "bg-white text-gray-700 hover:bg-gray-50 ring-1 ring-gray-100"
              }`}
            >
              Bitirilen
            </button>
          </div>

          <div className="relative w-full sm:w-80">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ara: başlık / açıklama"
              className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200/60 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr className="border-b border-gray-200/60">
                <th className="px-4 py-3 text-left font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort("title")}
                    className="inline-flex items-center gap-2 hover:text-gray-900"
                  >
                    Anket
                    <SortIcon active={sortKey === "title"} />
                  </button>
                </th>

                <th className="px-4 py-3 text-left font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort("startAtUtc")}
                    className="inline-flex items-center gap-2 hover:text-gray-900"
                  >
                    Başlangıç
                    <SortIcon active={sortKey === "startAtUtc"} />
                  </button>
                </th>

                <th className="px-4 py-3 text-left font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort("endAtUtc")}
                    className="inline-flex items-center gap-2 hover:text-gray-900"
                  >
                    Bitiş
                    <SortIcon active={sortKey === "endAtUtc"} />
                  </button>
                </th>

                <th className="px-4 py-3 text-left font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort("status")}
                    className="inline-flex items-center gap-2 hover:text-gray-900"
                  >
                    Durum
                    <SortIcon active={sortKey === "status"} />
                  </button>
                </th>

                <th className="px-4 py-3 text-right font-medium">İşlem</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200/60">
              {rows.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-gray-600" colSpan={5}>
                    Kriterlere uygun anket bulunamadı.
                  </td>
                </tr>
              ) : (
                rows.map((s) => {
                  const canFill =
                    s.isActive &&
                    !s.isCompleted &&
                    isNowBetween(s.startAtUtc, s.endAtUtc);

                  return (
                    <tr key={s.id} className="hover:bg-gray-50/60">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{s.title}</div>
                        {s.description && (
                          <div className="mt-1 text-xs text-gray-500">{s.description}</div>
                        )}
                      </td>

                      <td className="px-4 py-3 text-gray-700">{formatDate(s.startAtUtc)}</td>
                      <td className="px-4 py-3 text-gray-700">{formatDate(s.endAtUtc)}</td>

                      <td className="px-4 py-3">
                        <StatusPills s={s} />
                      </td>

                      <td className="px-4 py-3 text-right">
                        {canFill ? (
                          <Link
                            to={`/surveys/${s.id}/fill`}
                            className="inline-flex items-center rounded-lg bg-gray-900 px-3 py-2 text-sm text-white hover:bg-gray-800"
                          >
                            Doldur
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center rounded-lg bg-gray-200 px-3 py-2 text-sm text-gray-600"
                          >
                            Kapalı
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-xs text-gray-500">
        Not: “Doldurulabilir” durumu = Aktif + tamamlanmamış + tarih aralığında.
      </div>
    </div>
  );
}
