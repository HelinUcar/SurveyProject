import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { deleteAdminSurvey, listAdminSurveys, type SurveyListItemDto } from "../../app/adminSurveys.api";
import { ConfirmDelete, FilterTabs, Pagination, RowActions, SearchInput } from "../../components/controls";
import { EmptyState, LoadError, PageHeader, PageSkeleton, StatusBadge, Table } from "../../components/ui";
import { errorMessage } from "../../lib/errors";
import { formatDate } from "../../lib/format";
import { matches } from "../../lib/search";
import { button } from "../../lib/styles";
import { surveyStatus } from "../../lib/survey-status";
import { usePaged } from "../../lib/usePaged";

type Filter = "all" | "active" | "passive";

export default function AdminSurveysPage() {
  const [items, setItems] = useState<SurveyListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [deleting, setDeleting] = useState<SurveyListItemDto | null>(null);

  useEffect(() => {
    listAdminSurveys()
      .then(setItems)
      .catch((err: unknown) => {
        setFailed(true);
        toast.error(errorMessage(err, "Anketler alınamadı"));
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter(
    (s) => (filter === "all" || s.isActive === (filter === "active")) && matches(search, s.title)
  );
  const { rows, page, totalPages, setPage } = usePaged(filtered);

  async function onDelete(survey: SurveyListItemDto) {
    try {
      await deleteAdminSurvey(survey.id);
      setItems((prev) => prev.filter((x) => x.id !== survey.id));
      toast.success("Anket silindi");
    } catch (err: unknown) {
      toast.error(errorMessage(err, "Anket silinemedi"));
    }
  }

  if (loading) return <PageSkeleton />;
  if (failed) return <LoadError />;

  const active = items.filter((s) => s.isActive).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Anketler"
        description="Anketleri hazırla, tarih aralığı ver ve kişilere ata."
        action={
          <Link to="/admin/surveys/new" className={button.primary}>
            Yeni anket
          </Link>
        }
      />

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
        <Table
          head={
            <>
              <th>Anket</th>
              <th>Başlangıç</th>
              <th>Bitiş</th>
              <th>Durum</th>
              <th>
                <span className="sr-only">İşlem</span>
              </th>
            </>
          }
        >
          {rows.map((s) => (
            <tr key={s.id}>
              <td>
                <div className="font-medium break-words">{s.title}</div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted sm:hidden">
                  <StatusBadge status={surveyStatus(s)} />
                  <span>
                    {formatDate(s.startAtUtc)} – {formatDate(s.endAtUtc)}
                  </span>
                </div>
              </td>
              <td className="hidden whitespace-nowrap sm:table-cell">{formatDate(s.startAtUtc)}</td>
              <td className="hidden whitespace-nowrap sm:table-cell">{formatDate(s.endAtUtc)}</td>
              <td className="hidden sm:table-cell">
                <StatusBadge status={surveyStatus(s)} />
              </td>
              <td>
                <RowActions name={s.title} editTo={`/admin/surveys/${s.id}`} onDelete={() => setDeleting(s)} />
              </td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      {deleting ? (
        <ConfirmDelete
          title="Anketi sil"
          name={deleting.title}
          onClose={() => setDeleting(null)}
          onConfirm={() => void onDelete(deleting)}
        />
      ) : null}
    </div>
  );
}
