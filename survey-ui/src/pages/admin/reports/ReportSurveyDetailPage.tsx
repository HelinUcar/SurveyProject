import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";

import {
  getReportQuestionStats,
  getReportSurveyStats,
  getReportUserAnswers,
  listSurveySubmissions,
} from "../../../app/admin.reports.api";
import { BackLink, Modal, Pagination, SearchInput } from "../../../components/controls";
import { EmptyState, OptionBars, PageHeader, PageSkeleton, Skeleton, StatStrip, Table } from "../../../components/ui";
import { errorMessage } from "../../../lib/errors";
import { formatDate, formatDateTime, formatDay, toPercent } from "../../../lib/format";
import { button, panel } from "../../../lib/styles";
import type {
  PagedResult,
  ReportQuestionStatsDto,
  ReportSubmissionListItemDto,
  ReportSurveyStatsDto,
  ReportUserAnswersDto,
} from "../../../types/report.types";

const PAGE_SIZE = 10;

function AnswersModal({
  surveyId,
  person,
  onClose,
}: {
  surveyId: string;
  person: ReportSubmissionListItemDto;
  onClose: () => void;
}) {
  const [data, setData] = useState<ReportUserAnswersDto | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getReportUserAnswers(surveyId, person.userId)
      .then(setData)
      .catch((err: unknown) => {
        setFailed(true);
        toast.error(errorMessage(err, "Cevaplar alınamadı"));
      });
  }, [surveyId, person.userId]);

  return (
    <Modal title={person.email} onClose={onClose}>
      <p className="-mt-3 mb-5 text-sm text-muted">{formatDateTime(person.submittedAtUtc)}</p>
      {data ? (
        <dl className="divide-y divide-line border-y border-line">
          {data.answers.map((a) => (
            <div key={a.questionId} className="py-3">
              <dt className="text-sm text-muted">{a.questionText}</dt>
              <dd className="mt-0.5 font-medium">{a.selectedOptionText}</dd>
            </div>
          ))}
        </dl>
      ) : failed ? (
        <p className="text-sm text-muted">Cevaplar alınamadı.</p>
      ) : (
        <Skeleton className="h-48" />
      )}
      <div className="mt-6 flex justify-end">
        <button type="button" className={button.secondary} onClick={onClose}>
          Kapat
        </button>
      </div>
    </Modal>
  );
}

export default function ReportSurveyDetailPage() {
  const { surveyId = "" } = useParams();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<ReportSurveyStatsDto | null>(null);
  const [questions, setQuestions] = useState<ReportQuestionStatsDto[]>([]);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [submissions, setSubmissions] = useState<PagedResult<ReportSubmissionListItemDto> | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [person, setPerson] = useState<ReportSubmissionListItemDto | null>(null);
  const closePerson = useCallback(() => setPerson(null), []);

  useEffect(() => {
    let ignore = false;
    Promise.all([getReportSurveyStats(surveyId), getReportQuestionStats(surveyId)])
      .then(([s, q]) => {
        if (ignore) return;
        setStats(s);
        setQuestions(q);
      })
      .catch((err: unknown) => {
        if (!ignore) toast.error(errorMessage(err, "Sonuçlar alınamadı"));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [surveyId, refresh]);

  // Yazarken her harfte istek gitmesin diye kısa bir bekleme
  useEffect(() => {
    let ignore = false;
    const timer = window.setTimeout(
      () => {
        listSurveySubmissions(surveyId, { page, pageSize: PAGE_SIZE, q: search.trim() || undefined })
          .then((data) => {
            if (!ignore) setSubmissions(data);
          })
          .catch((err: unknown) => {
            if (!ignore) toast.error(errorMessage(err, "Cevaplayanlar alınamadı"));
          });
      },
      search ? 300 : 0
    );
    return () => {
      ignore = true;
      window.clearTimeout(timer);
    };
  }, [surveyId, page, search, refresh]);

  if (loading) return <PageSkeleton />;

  if (!stats) {
    return (
      <>
        <BackLink to="/admin/reports">Sonuçlar</BackLink>
        <EmptyState>Bu anketin sonuçlarına ulaşılamadı.</EmptyState>
      </>
    );
  }

  const answeredQuestions = questions.filter((q) => q.totalAnswers > 0);

  return (
    <div className="space-y-10">
      <div>
        <BackLink to="/admin/reports">Sonuçlar</BackLink>
        <PageHeader
          title={stats.title}
          description={
            stats.firstSubmittedAtUtc
              ? `İlk cevap ${formatDate(stats.firstSubmittedAtUtc)}, son cevap ${formatDate(stats.lastSubmittedAtUtc)}.`
              : "Henüz cevap gelmedi."
          }
          action={
            <button type="button" onClick={() => setRefresh((n) => n + 1)} className={button.secondary}>
              Yenile
            </button>
          }
        />
      </div>

      <StatStrip
        columns="grid-cols-3"
        stats={[
          { label: "Dönüş", value: `%${toPercent(stats.submissionRate)}` },
          { label: "Cevaplayan", value: stats.submittedCount },
          { label: "Atanan", value: stats.assignedCount },
        ]}
      />

      <section>
        <h2 className="mb-3 text-lg font-semibold tracking-tight">Cevap dağılımı</h2>
        {answeredQuestions.length === 0 ? (
          <EmptyState>Cevaplar geldikçe dağılım burada görünür.</EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {answeredQuestions.map((q) => (
              <article key={q.questionId} className={`p-5 ${panel}`}>
                <h3 className="font-medium break-words">{q.questionText}</h3>
                <p className="mt-0.5 mb-5 text-sm text-muted">{q.totalAnswers} cevap</p>
                <OptionBars options={q.options} />
              </article>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Cevaplayanlar</h2>
          <SearchInput
            label="E-posta ara"
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        </div>
        {!submissions ? (
          <Skeleton className="h-60" />
        ) : submissions.items.length === 0 ? (
          <EmptyState>{search ? "Aramana uyan kişi yok." : "Henüz cevaplayan yok."}</EmptyState>
        ) : (
          <div className="space-y-4">
            <Table
              head={
                <>
                  <th>E-posta</th>
                  <th>Gönderim</th>
                  <th>
                    <span className="sr-only">İşlem</span>
                  </th>
                </>
              }
            >
              {submissions.items.map((r) => (
                <tr key={r.responseId}>
                  <td>
                    <div className="font-medium break-all">{r.email}</div>
                    <div className="mt-0.5 text-xs text-muted sm:hidden">{formatDay(r.submittedAtUtc)}</div>
                  </td>
                  <td className="hidden sm:table-cell">{formatDateTime(r.submittedAtUtc)}</td>
                  <td className="text-right">
                    <button
                      type="button"
                      onClick={() => setPerson(r)}
                      aria-label={`Cevapları gör: ${r.email}`}
                      className="min-h-10 px-2 font-medium whitespace-nowrap text-accent hover:text-accent-strong hover:underline"
                    >
                      Cevapları gör
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
            <Pagination
              page={page}
              totalPages={Math.max(1, Math.ceil(submissions.total / submissions.pageSize))}
              onChange={setPage}
            />
          </div>
        )}
      </section>

      {person ? <AnswersModal surveyId={surveyId} person={person} onClose={closePerson} /> : null}
    </div>
  );
}
