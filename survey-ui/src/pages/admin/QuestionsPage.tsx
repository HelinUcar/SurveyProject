import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { listAnswerTemplates } from "../../app/adminAnswerTemplates.api";
import { deleteQuestion, listQuestions, type AdminQuestionDto } from "../../app/adminQuestions.api";
import { ConfirmDelete, Pagination, RowActions, SearchInput } from "../../components/controls";
import { EmptyState, LoadError, PageHeader, PageSkeleton, Table } from "../../components/ui";
import { errorMessage } from "../../lib/errors";
import { formatDate } from "../../lib/format";
import { matches } from "../../lib/search";
import { button } from "../../lib/styles";
import { usePaged } from "../../lib/usePaged";

export default function QuestionsPage() {
  const [items, setItems] = useState<AdminQuestionDto[]>([]);
  const [templateNames, setTemplateNames] = useState<Record<string, string>>({}); // id -> ad
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<AdminQuestionDto | null>(null);

  useEffect(() => {
    Promise.all([listQuestions(), listAnswerTemplates()])
      .then(([questions, templates]) => {
        setItems(questions);
        setTemplateNames(Object.fromEntries(templates.map((t) => [t.id, t.name])));
      })
      .catch((err: unknown) => {
        setFailed(true);
        toast.error(errorMessage(err, "Sorular alınamadı"));
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((q) => matches(search, q.text, templateNames[q.answerTemplateId]));
  const { rows, page, totalPages, setPage } = usePaged(filtered);

  async function onDelete(question: AdminQuestionDto) {
    try {
      await deleteQuestion(question.id);
      setItems((prev) => prev.filter((x) => x.id !== question.id));
      toast.success("Soru silindi");
    } catch (err: unknown) {
      toast.error(errorMessage(err, "Soru silinemedi"));
    }
  }

  if (loading) return <PageSkeleton />;
  if (failed) return <LoadError />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sorular"
        description="Bir soruyu birden çok ankette kullanabilirsin."
        action={
          <Link to="/admin/questions/new" className={button.primary}>
            Yeni soru
          </Link>
        }
      />

      <SearchInput
        label="Soru ya da şablon ara"
        value={search}
        onChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
      />

      {rows.length === 0 ? (
        <EmptyState>{items.length === 0 ? "Henüz soru yok." : "Aramana uyan soru yok."}</EmptyState>
      ) : (
        <Table
          head={
            <>
              <th>Soru</th>
              <th>Cevap şablonu</th>
              <th>Eklendi</th>
              <th>
                <span className="sr-only">İşlem</span>
              </th>
            </>
          }
        >
          {rows.map((q) => (
            <tr key={q.id}>
              <td>
                <div className="font-medium break-words">{q.text}</div>
                <div className="mt-0.5 text-xs text-muted sm:hidden">{templateNames[q.answerTemplateId]}</div>
              </td>
              <td className="hidden sm:table-cell">{templateNames[q.answerTemplateId] ?? "–"}</td>
              <td className="hidden whitespace-nowrap sm:table-cell">{formatDate(q.createdAtUtc)}</td>
              <td>
                <RowActions name={q.text} editTo={`/admin/questions/${q.id}`} onDelete={() => setDeleting(q)} />
              </td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      {deleting ? (
        <ConfirmDelete
          title="Soruyu sil"
          name={deleting.text}
          onClose={() => setDeleting(null)}
          onConfirm={() => void onDelete(deleting)}
        />
      ) : null}
    </div>
  );
}
