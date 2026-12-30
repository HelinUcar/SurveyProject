import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { getReportQuestionStats, listReportSurveys, listSurveySubmissions } from "../../app/admin.reports.api";
import { listUsers } from "../../app/admin.users.api";
import { listAnswerTemplates } from "../../app/adminAnswerTemplates.api";
import { listQuestions } from "../../app/adminQuestions.api";
import {
  EmptyState,
  LoadError,
  OptionBars,
  PageHeader,
  Skeleton,
  StatStrip,
  SurveyResultRow,
  type Stat,
} from "../../components/ui";
import { errorMessage } from "../../lib/errors";
import { dayKey, formatDay, lastDays } from "../../lib/format";
import { button, select } from "../../lib/styles";
import type { ReportQuestionStatsDto, ReportSurveyListItemDto } from "../../types/report.types";

type DayCount = { day: string; count: number };
type Detail = { surveyId: string; questions: ReportQuestionStatsDto[]; days: DayCount[] };

const RECENT_SURVEYS = 5;

function total(label: string, to: string, items: Array<{ createdAtUtc?: string }>): Stat {
  const week = new Set(lastDays(7));
  const added = items.filter((x) => x.createdAtUtc && week.has(dayKey(x.createdAtUtc))).length;
  return { label, to, value: items.length, hint: added > 0 ? `Bu hafta +${added}` : "Bu hafta yeni yok" };
}

/** API sayfa başına en çok 200 kayıt verir; hepsi toplanana kadar istenir */
async function submissionDates(surveyId: string) {
  const dates: string[] = [];
  for (let page = 1; ; page += 1) {
    const { items, total } = await listSurveySubmissions(surveyId, { page, pageSize: 200 });
    dates.push(...items.map((x) => x.submittedAtUtc));
    if (items.length === 0 || dates.length >= total) return dates;
  }
}

function DayTooltip({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ payload?: DayCount }> }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-sm shadow-sm">
      <span className="font-semibold">{row.count} cevap</span> <span className="text-muted">{formatDay(row.day)}</span>
    </div>
  );
}

function DailyAnswers({ days }: { days: DayCount[] }) {
  const sum = days.reduce((n, d) => n + d.count, 0);
  const tick = { fill: "var(--color-muted)", fontSize: 12 };
  return (
    <div className="min-w-0">
      <h3 className="text-sm font-medium">Günlük cevap</h3>
      <p className="mt-0.5 text-sm text-muted">
        {sum > 0 ? `Son 14 günde ${sum} cevap geldi.` : "Son 14 günde cevap gelmedi."}
      </p>
      <div className="mt-5 h-56">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
          <BarChart data={days} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis dataKey="day" tickFormatter={formatDay} tick={tick} tickLine={false} axisLine={false} minTickGap={28} />
            <YAxis width={24} allowDecimals={false} tick={tick} tickLine={false} axisLine={false} />
            <Tooltip content={DayTooltip} cursor={{ fill: "var(--color-soft)" }} />
            <Bar dataKey="count" name="Cevap" fill="var(--color-accent)" radius={[4, 4, 0, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function AnswerDistribution({ questions }: { questions: ReportQuestionStatsDto[] }) {
  const [questionId, setQuestionId] = useState("");
  const question = questions.find((q) => q.questionId === questionId) ?? questions[0];

  return (
    <div className="min-w-0">
      <h3 className="text-sm font-medium">Cevap dağılımı</h3>
      {question ? (
        <>
          <select
            aria-label="Soru seç"
            value={question.questionId}
            onChange={(e) => setQuestionId(e.target.value)}
            className={`mt-2 ${select}`}
          >
            {questions.map((q) => (
              <option key={q.questionId} value={q.questionId}>
                {q.questionText}
              </option>
            ))}
          </select>
          <div className="mt-5">
            <OptionBars options={question.options} />
          </div>
        </>
      ) : (
        <p className="mt-0.5 text-sm text-muted">Bu ankete henüz cevap gelmedi.</p>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [totals, setTotals] = useState<Stat[] | null>(null);
  const [surveys, setSurveys] = useState<ReportSurveyListItemDto[] | null>(null);
  const [surveyId, setSurveyId] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [failed, setFailed] = useState(false);
  const [failedSurveyId, setFailedSurveyId] = useState("");

  useEffect(() => {
    let ignore = false;
    Promise.all([listReportSurveys({}), listQuestions(), listAnswerTemplates(), listUsers()])
      .then(([surveyList, questions, templates, users]) => {
        if (ignore) return;
        setSurveys(surveyList);
        // Grafikler boş açılmasın: cevabı olan en yeni anket
        setSurveyId((surveyList.find((s) => s.submittedCount > 0) ?? surveyList[0])?.id ?? "");
        setTotals([
          total("Anket", "/admin/surveys", surveyList),
          total("Soru", "/admin/questions", questions),
          total("Cevap şablonu", "/admin/answer-templates", templates),
          total("Kullanıcı", "/admin/users", users),
        ]);
      })
      .catch((err: unknown) => {
        if (ignore) return;
        setFailed(true);
        toast.error(errorMessage(err, "Genel bakış yüklenemedi"));
      });
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!surveyId) return;
    let ignore = false;
    Promise.all([getReportQuestionStats(surveyId), submissionDates(surveyId)])
      .then(([questions, dates]) => {
        if (ignore) return;
        const counts = new Map<string, number>();
        for (const date of dates) {
          const key = dayKey(date);
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
        setDetail({
          surveyId,
          questions: questions.filter((q) => q.totalAnswers > 0),
          days: lastDays(14).map((day) => ({ day, count: counts.get(day) ?? 0 })),
        });
      })
      .catch((err: unknown) => {
        if (ignore) return;
        setFailedSurveyId(surveyId);
        toast.error(errorMessage(err, "Anketin ayrıntısı alınamadı"));
      });
    return () => {
      ignore = true;
    };
  }, [surveyId]);

  if (failed) return <LoadError />;

  return (
    <div className="space-y-10">
      <PageHeader
        title="Genel bakış"
        description="Anketlerin durumu ve gelen cevaplar."
        action={
          <Link to="/admin/surveys/new" className={button.primary}>
            Yeni anket
          </Link>
        }
      />

      {totals ? <StatStrip stats={totals} columns="grid-cols-2 sm:grid-cols-4" /> : <Skeleton className="h-28" />}

      <section>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight">Son anketler</h2>
          <Link to="/admin/reports" className="text-sm font-medium text-accent hover:text-accent-strong hover:underline">
            Tüm sonuçlar
          </Link>
        </div>
        {!surveys ? (
          <Skeleton className="h-80" />
        ) : surveys.length === 0 ? (
          <EmptyState>Henüz anket yok.</EmptyState>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {surveys.slice(0, RECENT_SURVEYS).map((s) => (
              <SurveyResultRow key={s.id} survey={s} />
            ))}
          </ul>
        )}
      </section>

      {surveys && surveys.length > 0 ? (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight">Ankete yakından bak</h2>
            <select
              aria-label="Anket seç"
              value={surveyId}
              onChange={(e) => setSurveyId(e.target.value)}
              className={`sm:max-w-80 ${select}`}
            >
              {surveys.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
          <div className="rounded-xl border border-line p-5 sm:p-6">
            {detail?.surveyId === surveyId ? (
              <div className="grid gap-10 md:grid-cols-2">
                <DailyAnswers days={detail.days} />
                <AnswerDistribution key={surveyId} questions={detail.questions} />
              </div>
            ) : failedSurveyId === surveyId ? (
              <p className="text-sm text-muted">Bu anketin ayrıntısı alınamadı.</p>
            ) : (
              <Skeleton className="h-72" />
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
