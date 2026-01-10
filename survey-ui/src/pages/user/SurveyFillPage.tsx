import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import { api } from "../../app/api";

type OptionApi = {
  id: string;
  text: string;
  order: number;
};

type QuestionApi = {
  order: number;
  questionId: string;
  text: string;
  options?: OptionApi[];
};

type SurveyDetailApi = {
  id: string;
  title: string;
  description?: string | null;
  startAtUtc?: string;
  endAtUtc?: string;
  isActive: boolean;
  questions: QuestionApi[];
};

type Option = {
  optionId: string;
  text: string;
  order: number;
};

type Question =
  | {
      kind: "SingleChoice";
      order: number;
      questionId: string;
      text: string;
      options: Option[];
    }
  | {
      kind: "Text";
      order: number;
      questionId: string;
      text: string;
    };

type SurveyDetail = {
  surveyId: string;
  title: string;
  description?: string | null;
  startAtUtc?: string;
  endAtUtc?: string;
  isActive: boolean;
  questions: Question[];
};

// Tek seçim sorularında: questionId -> optionId
// Metin sorularında: questionId -> string
type AnswersState = Record<string, string>;

function formatDateOnly(iso?: string) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function normalizeSurvey(dto: SurveyDetailApi): SurveyDetail {
  const questions: Question[] = (dto.questions ?? [])
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((q) => {
      const opts = (q.options ?? []).slice().sort((a, b) => a.order - b.order);
      if (opts.length > 0) {
        return {
          kind: "SingleChoice",
          order: q.order,
          questionId: q.questionId,
          text: q.text,
          options: opts.map((o) => ({
            optionId: o.id,
            text: o.text,
            order: o.order,
          })),
        };
      }

      return {
        kind: "Text",
        order: q.order,
        questionId: q.questionId,
        text: q.text,
      };
    });

  return {
    surveyId: dto.id,
    title: dto.title,
    description: dto.description ?? null,
    startAtUtc: dto.startAtUtc,
    endAtUtc: dto.endAtUtc,
    isActive: dto.isActive,
    questions,
  };
}

export default function SurveyFillPage() {
  const { surveyId } = useParams();
  const navigate = useNavigate();

  const id = useMemo(() => surveyId ?? "", [surveyId]);

  const [loading, setLoading] = useState(true);
  const [survey, setSurvey] = useState<SurveyDetail | null>(null);
  const [answers, setAnswers] = useState<AnswersState>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;

    (async () => {
      try {
        setLoading(true);
        const res = await api.get<SurveyDetailApi>(`/user/surveys/${id}`);
        const model = normalizeSurvey(res.data);

        setSurvey(model);

        // Initial answers
        const initial: AnswersState = {};
        for (const q of model.questions) {
          initial[q.questionId] = "";
        }
        setAnswers(initial);
      } catch (err: unknown) {
        const e = err as {
          response?: { data?: { message?: string }; status?: number };
          message?: string;
        };

        const msg =
          e.response?.data?.message ?? e.message ?? "Anket yüklenemedi";

        toast.error(msg);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  function setText(qid: string, value: string) {
    setAnswers((prev) => ({ ...prev, [qid]: value }));
  }

  function setSingle(qid: string, optionId: string) {
    setAnswers((prev) => ({ ...prev, [qid]: optionId }));
  }

  function validate(): string[] {
    if (!survey) return ["Anket yüklenmedi."];

    const errors: string[] = [];

    for (const q of survey.questions ?? []) {
      const value = answers[q.questionId];

      // SingleChoice: option seçilmemişse
      if (q.kind === "SingleChoice") {
        if (!value || value.trim().length === 0) {
          errors.push(`"${q.text}" sorusu zorunludur.`);
        }
      }

      // Text: boş veya sadece boşluk
      if (q.kind === "Text") {
        if (!value || value.trim().length === 0) {
          errors.push(`"${q.text}" sorusu boş bırakılamaz.`);
        }
      }
    }

    return errors;
  }

  async function onSubmit() {
    if (!survey) return;

    const errs = validate();
    if (errs.length > 0) {
      toast.error(errs[0]);
      return;
    }

    try {
      setSubmitting(true);

      // ⚠️ Submit endpoint ve payload’ı henüz paylaşmadın.
      // En olası payload: questionId + selectedOptionId / text
      const payload = {
        surveyId: survey.surveyId,
        answers: survey.questions.map((q) => {
          const value = answers[q.questionId] ?? "";
          return q.kind === "SingleChoice"
            ? { questionId: q.questionId, optionId: value } // tek seçim
            : { questionId: q.questionId, text: value }; // metin
        }),
      };

      // ⚠️ Bu endpoint’i sende nasıl ise ona göre netleştireceğiz.
      await api.post(`/user/surveys/${survey.surveyId}/submit`, {
        answers: survey.questions.map((q) => ({
          questionId: q.questionId,
          selectedOptionId: answers[q.questionId],
        })),
      });

      toast.success("Cevaplar gönderildi");
      navigate("/surveys", { replace: true });
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };

      toast.error(
        e.response?.data?.message ?? e.message ?? "Gönderim başarısız"
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!id)
    return <div className="text-sm text-gray-600">surveyId bulunamadı.</div>;
  if (loading)
    return <div className="text-sm text-gray-600">Yükleniyor...</div>;
  if (!survey)
    return <div className="text-sm text-gray-600">Anket bulunamadı.</div>;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              {survey.title}
            </h1>

            {survey.description && (
              <p className="mt-1 text-sm text-gray-600">{survey.description}</p>
            )}

            <div className="mt-3 text-xs text-gray-500">
              <span>Başlangıç: {formatDateOnly(survey.startAtUtc)}</span>
              <span className="mx-2">•</span>
              <span>Bitiş: {formatDateOnly(survey.endAtUtc)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onSubmit}
            disabled={submitting}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-800 disabled:opacity-40"
          >
            {submitting ? "Gönderiliyor..." : "Gönder"}
          </button>
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-3">
        {survey.questions.map((q, idx) => (
          <div
            key={q.questionId}
            className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm"
          >
            <div className="text-sm font-medium text-gray-900">
              {idx + 1}. {q.text}
            </div>

            <div className="mt-3">
              {q.kind === "SingleChoice" ? (
                <div className="space-y-2">
                  {q.options.map((opt) => (
                    <label
                      key={opt.optionId}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      <input
                        type="radio"
                        name={q.questionId}
                        checked={(answers[q.questionId] ?? "") === opt.optionId}
                        onChange={() => setSingle(q.questionId, opt.optionId)}
                      />
                      <span className="text-gray-800">{opt.text}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  value={answers[q.questionId] ?? ""}
                  onChange={(e) => setText(q.questionId, e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
                  placeholder="Cevabını yaz..."
                />
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="pb-6" />
    </div>
  );
}
