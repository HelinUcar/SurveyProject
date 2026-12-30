import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import { api } from "../../app/api";
import { BackLink } from "../../components/controls";
import { EmptyState, Meter, PageHeader, PageSkeleton } from "../../components/ui";
import { errorMessage, firstErrorMessage } from "../../lib/errors";
import { formatDate } from "../../lib/format";
import { button } from "../../lib/styles";

type Option = { id: string; text: string; order: number };
type Question = { questionId: string; order: number; text: string; options: Option[] };
type SurveyDetail = {
  id: string;
  title: string;
  description?: string | null;
  endAtUtc: string;
  questions: Question[];
};

export default function SurveyFillPage() {
  const { surveyId = "" } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [survey, setSurvey] = useState<SurveyDetail | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({}); // questionId -> optionId
  const [showMissing, setShowMissing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get<SurveyDetail>(`/user/surveys/${surveyId}`)
      .then(({ data }) =>
        setSurvey({ ...data, questions: [...data.questions].sort((a, b) => a.order - b.order) })
      )
      .catch((err: unknown) => toast.error(errorMessage(err, "Anket yüklenemedi")))
      .finally(() => setLoading(false));
  }, [surveyId]);

  if (loading) return <PageSkeleton />;

  if (!survey) {
    return (
      <>
        <BackLink to="/surveys">Anketlerim</BackLink>
        <EmptyState>Bu anket şu an doldurulamıyor.</EmptyState>
      </>
    );
  }

  const { questions } = survey;
  const answered = questions.filter((q) => answers[q.questionId]).length;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const missing = questions.find((q) => !answers[q.questionId]);
    if (missing) {
      setShowMissing(true);
      const el = document.getElementById(missing.questionId);
      el?.scrollIntoView({ block: "center" });
      el?.querySelector("input")?.focus({ preventScroll: true });
      return;
    }

    try {
      setSubmitting(true);
      await api.post(`/user/surveys/${surveyId}/submit`, {
        answers: questions.map((q) => ({ questionId: q.questionId, selectedOptionId: answers[q.questionId] })),
      });
      toast.success("Cevapların gönderildi. Teşekkürler!");
      navigate("/surveys", { replace: true });
    } catch (err: unknown) {
      toast.error(firstErrorMessage(err, "Cevaplar gönderilemedi"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-2xl">
      <BackLink to="/surveys">Anketlerim</BackLink>
      <PageHeader title={survey.title} description={survey.description} />
      <p className="mt-2 text-sm text-muted">
        {questions.length} soru · Bitiş {formatDate(survey.endAtUtc)}
      </p>

      <div className="mt-10 space-y-10">
        {questions.map((q, i) => {
          const missing = showMissing && !answers[q.questionId];
          return (
            <fieldset key={q.questionId} id={q.questionId}>
              <legend className="mb-3 text-lg leading-snug font-medium break-words">
                <span className="mr-2 text-muted">{i + 1}.</span>
                {q.text}
              </legend>
              {missing ? (
                <p role="alert" className="mb-3 text-sm text-danger">
                  Bu soruyu cevaplaman gerekiyor.
                </p>
              ) : null}
              <div className="space-y-2">
                {[...q.options]
                  .sort((a, b) => a.order - b.order)
                  .map((o) => (
                    <label
                      key={o.id}
                      className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 py-2.5 transition-colors hover:bg-soft has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
                        missing ? "border-danger" : "border-line"
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.questionId}
                        checked={answers[q.questionId] === o.id}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.questionId]: o.id }))}
                        className="h-4.5 w-4.5 shrink-0 focus-visible:outline-none"
                      />
                      <span className="min-w-0 break-words">{o.text}</span>
                    </label>
                  ))}
              </div>
            </fieldset>
          );
        })}
      </div>

      <div className="sticky bottom-0 mt-10 flex items-center gap-5 border-t border-line bg-white py-4">
        <div className="flex-1">
          <div className="mb-1.5 text-sm text-muted" aria-live="polite">
            {answered} / {questions.length} cevaplandı
          </div>
          <Meter percent={(answered / Math.max(1, questions.length)) * 100} />
        </div>
        <button type="submit" disabled={submitting} className={button.primary}>
          {submitting ? "Gönderiliyor…" : "Gönder"}
        </button>
      </div>
    </form>
  );
}
