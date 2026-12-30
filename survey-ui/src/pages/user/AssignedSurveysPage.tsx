import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { getAssignedSurveys } from "../../app/surveys.api";
import { FilterTabs, SearchInput, SortHeader } from "../../components/controls";
import { EmptyState, LoadError, PageHeader, PageSkeleton, StatusBadge, Table } from "../../components/ui";
import { errorMessage } from "../../lib/errors";
import { formatDate, timeOf } from "../../lib/format";
import { matches } from "../../lib/search";
import { button } from "../../lib/styles";
import { surveyStatus } from "../../lib/survey-status";
import type { AssignedSurvey } from "../../types/survey.types";

type SortKey = "assigned" | "title" | "start" | "end" | "status";
type Filter = "all" | "open" | "done";

const statusOf = (s: AssignedSurvey) => (s.isCompleted ? "done" : surveyStatus(s));

const STATUS_ORDER = { open: 0, upcoming: 1, done: 2, ended: 3, passive: 4 };

const COMPARE: Record<SortKey, (a: AssignedSurvey, b: AssignedSurvey) => number> = {
  assigned: (a, b) => timeOf(b.assignedAtUtc) - timeOf(a.assignedAtUtc),
  title: (a, b) => a.title.localeCompare(b.title, "tr"),
  start: (a, b) => timeOf(a.startAtUtc) - timeOf(b.startAtUtc),
  end: (a, b) => timeOf(a.endAtUtc) - timeOf(b.endAtUtc),
  status: (a, b) => STATUS_ORDER[statusOf(a)] - STATUS_ORDER[statusOf(b)],
};

export default function AssignedSurveysPage() {
  const [items, setItems] = useState<AssignedSurvey[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<{ key: SortKey; direction: "asc" | "desc" }>({ key: "assigned", direction: "asc" });

  useEffect(() => {
    getAssignedSurveys()
      .then(setItems)
      .catch((err: unknown) => {
        setFailed(true);
        toast.error(errorMessage(err, "Anketler alınamadı"));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (failed) return <LoadError />;

  const count = (status: Filter) => items.filter((s) => statusOf(s) === status).length;
  const rows = items
    .filter((s) => (filter === "all" || statusOf(s) === filter) && matches(search, s.title, s.description))
    .sort((a, b) => COMPARE[sort.key](a, b) * (sort.direction === "asc" ? 1 : -1));

  function sortProps(key: SortKey) {
    const active = sort.key === key;
    return {
      direction: active ? sort.direction : undefined,
      onClick: () => setSort({ key, direction: active && sort.direction === "asc" ? "desc" : "asc" }),
    } as const;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Anketlerim" description="Sana atanan anketler." />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          label="Duruma göre süz"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Tümü", count: items.length },
            { value: "open", label: "Açık", count: count("open") },
            { value: "done", label: "Doldurulan", count: count("done") },
          ]}
        />
        <SearchInput label="Anket ara" value={search} onChange={setSearch} />
      </div>

      {rows.length === 0 ? (
        <EmptyState>{items.length === 0 ? "Sana atanmış anket yok." : "Aramana uyan anket yok."}</EmptyState>
      ) : (
        <Table
          head={
            <>
              <SortHeader {...sortProps("title")}>Anket</SortHeader>
              <SortHeader {...sortProps("start")}>Başlangıç</SortHeader>
              <SortHeader {...sortProps("end")}>Bitiş</SortHeader>
              <SortHeader {...sortProps("status")}>Durum</SortHeader>
              <th>
                <span className="sr-only">İşlem</span>
              </th>
            </>
          }
        >
          {rows.map((s) => {
            const status = statusOf(s);
            return (
              <tr key={s.id}>
                <td>
                  <div className="font-medium break-words">{s.title}</div>
                  {s.description ? <div className="mt-0.5 break-words text-muted">{s.description}</div> : null}
                  <div className="mt-1 text-xs text-muted sm:hidden">
                    {formatDate(s.startAtUtc)} – {formatDate(s.endAtUtc)}
                  </div>
                </td>
                <td className="hidden whitespace-nowrap sm:table-cell">{formatDate(s.startAtUtc)}</td>
                <td className="hidden whitespace-nowrap sm:table-cell">{formatDate(s.endAtUtc)}</td>
                <td className="hidden sm:table-cell">
                  <StatusBadge status={status} />
                </td>
                <td className="text-right">
                  {status === "open" ? (
                    <Link to={`/surveys/${s.id}/fill`} className={button.primary}>
                      Doldur
                    </Link>
                  ) : (
                    <span className="sm:hidden">
                      <StatusBadge status={status} />
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </Table>
      )}
    </div>
  );
}
