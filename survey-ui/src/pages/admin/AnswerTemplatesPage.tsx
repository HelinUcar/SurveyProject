import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import {
  deleteAnswerTemplate,
  listAnswerTemplates,
  type AnswerTemplateDto,
} from "../../app/adminAnswerTemplates.api";
import { ConfirmDelete, Pagination, RowActions, SearchInput } from "../../components/controls";
import { EmptyState, LoadError, PageHeader, PageSkeleton, Table } from "../../components/ui";
import { errorMessage } from "../../lib/errors";
import { formatDate } from "../../lib/format";
import { matches } from "../../lib/search";
import { button } from "../../lib/styles";
import { usePaged } from "../../lib/usePaged";

function optionTexts(t: AnswerTemplateDto) {
  return [...(t.options ?? [])].sort((a, b) => a.order - b.order).map((o) => o.text);
}

export default function AnswerTemplatesPage() {
  const [items, setItems] = useState<AnswerTemplateDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<AnswerTemplateDto | null>(null);

  useEffect(() => {
    listAnswerTemplates()
      .then(setItems)
      .catch((err: unknown) => {
        setFailed(true);
        toast.error(errorMessage(err, "Şablonlar alınamadı"));
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((t) => matches(search, t.name, ...optionTexts(t)));
  const { rows, page, totalPages, setPage } = usePaged(filtered);

  async function onDelete(template: AnswerTemplateDto) {
    try {
      await deleteAnswerTemplate(template.id);
      setItems((prev) => prev.filter((x) => x.id !== template.id));
      toast.success("Şablon silindi");
    } catch (err: unknown) {
      toast.error(errorMessage(err, "Şablon silinemedi"));
    }
  }

  if (loading) return <PageSkeleton />;
  if (failed) return <LoadError />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cevap şablonları"
        description="Sorularda kullanılan hazır şıklar."
        action={
          <Link to="/admin/answer-templates/new" className={button.primary}>
            Yeni şablon
          </Link>
        }
      />

      <SearchInput
        label="Şablon ya da şık ara"
        value={search}
        onChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
      />

      {rows.length === 0 ? (
        <EmptyState>{items.length === 0 ? "Henüz şablon yok." : "Aramana uyan şablon yok."}</EmptyState>
      ) : (
        <Table
          head={
            <>
              <th>Şablon</th>
              <th>Şıklar</th>
              <th>Eklendi</th>
              <th>
                <span className="sr-only">İşlem</span>
              </th>
            </>
          }
        >
          {rows.map((t) => {
            const options = optionTexts(t).join(", ");
            return (
              <tr key={t.id}>
                <td>
                  <div className="font-medium break-words">{t.name}</div>
                  <div className="mt-0.5 text-xs text-muted sm:hidden">{options}</div>
                </td>
                <td className="hidden text-muted sm:table-cell">{options}</td>
                <td className="hidden whitespace-nowrap sm:table-cell">{formatDate(t.createdAtUtc)}</td>
                <td>
                  <RowActions name={t.name} editTo={`/admin/answer-templates/${t.id}`} onDelete={() => setDeleting(t)} />
                </td>
              </tr>
            );
          })}
        </Table>
      )}
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      {deleting ? (
        <ConfirmDelete
          title="Şablonu sil"
          name={deleting.name}
          onClose={() => setDeleting(null)}
          onConfirm={() => void onDelete(deleting)}
        />
      ) : null}
    </div>
  );
}
