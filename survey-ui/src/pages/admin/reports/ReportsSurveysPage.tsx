import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { listReportSurveys } from "../../../app/admin.reports.api";
import { FilterTabs, Pagination, SearchInput } from "../../../components/controls";
import { EmptyState, LoadError, PageHeader, PageSkeleton, SurveyResultRow } from "../../../components/ui";
import { errorMessage } from "../../../lib/errors";
import { matches } from "../../../lib/search";
import { usePaged } from "../../../lib/usePaged";
import type { ReportSurveyListItemDto } from "../../../types/report.types";

type Filter = "all" | "active" | "passive";

export default function ReportsSurveysPage() {
  const [items, setItems] = useState<ReportSurveyListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    listReportSurveys({})
      .then(setItems)
      .catch((err: unknown) => {
        setFailed(true);
        toast.error(errorMessage(err, "Sonuçlar alınamadı"));
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter(
    (s) => (filter === "all" || s.isActive === (filter === "active")) && matches(search, s.title)
  );
  const { rows, page, totalPages, setPage } = usePaged(filtered);

  if (loading) return <PageSkeleton />;
  if (failed) return <LoadError />;

  const active = items.filter((s) => s.isActive).length;

  return (
    <div className="space-y-6">
      <PageHeader title="Sonuçlar" description="Her anketi kaç kişinin cevapladığı. Dağılımı görmek için ankete gir." />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          label="Duruma göre süz"
          value={filter}
          onChange={(value) => {
            setFilter(value);
            setPage(1);
          }}
          options={[
            { value: "all", label: "Tümü", count: items.length },
            { value: "active", label: "Aktif", count: active },
            { value: "passive", label: "Pasif", count: items.length - active },
          ]}
        />
        <SearchInput
          label="Anket ara"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState>{items.length === 0 ? "Henüz anket yok." : "Aramana uyan anket yok."}</EmptyState>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
          {rows.map((s) => (
            <SurveyResultRow key={s.id} survey={s} />
          ))}
        </ul>
      )}
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
