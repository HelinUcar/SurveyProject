import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import {
  createQuestion,
  getQuestion,
  updateQuestion,
  type CreateQuestionRequest,
  type UpdateQuestionRequest,
} from "../../app/adminQuestions.api";
import { listAnswerTemplates, type AnswerTemplateDto } from "../../app/adminAnswerTemplates.api";

type ApiError = {
  code?: string;
  message?: string;
  errors?: Record<string, string[]>;
};

function getApiError(err: unknown): ApiError | null {
  const e = err as { response?: { data?: ApiError } };
  return e?.response?.data ?? null;
}

function firstFieldMessage(errors?: Record<string, string[]>) {
  if (!errors) return null;
  const k = Object.keys(errors)[0];
  return k ? errors[k]?.[0] ?? null : null;
}

export default function QuestionFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const isCreate = useMemo(() => !id || id === "new", [id]);
  const questionId = useMemo(() => (id && id !== "new" ? id : null), [id]);

  const [loading, setLoading] = useState(!isCreate);
  const [saving, setSaving] = useState(false);

  const [templates, setTemplates] = useState<AnswerTemplateDto[]>([]);
  const [text, setText] = useState("");
  const [answerTemplateId, setAnswerTemplateId] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    (async () => {
      try {
        const ts = await listAnswerTemplates();
        setTemplates(ts);

        // create modunda default template seç
        if (isCreate && ts.length > 0) setAnswerTemplateId(ts[0].id);
      } catch (err: unknown) {
        toast.error(getApiError(err)?.message ?? "Şablonlar alınamadı");
      }
    })();
  }, [isCreate]);

  useEffect(() => {
    if (!questionId) return;

    (async () => {
      try {
        setLoading(true);
        const q = await getQuestion(questionId);
        setText(q.text ?? "");
        setAnswerTemplateId(q.template?.id ?? "");
      } catch (err: unknown) {
        toast.error(getApiError(err)?.message ?? "Soru yüklenemedi");
        navigate("/admin/questions", { replace: true });
      } finally {
        setLoading(false);
      }
    })();
  }, [questionId, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});

    const payloadText = text.trim();
    const payloadTemplateId = answerTemplateId;

    if (!payloadText) {
      toast.error("Soru metni zorunludur.");
      return;
    }
    if (!payloadTemplateId) {
      toast.error("Cevap şablonu seçilmelidir.");
      return;
    }

    try {
      setSaving(true);

      if (isCreate) {
        const payload: CreateQuestionRequest = {
          text: payloadText,
          answerTemplateId: payloadTemplateId,
        };
        await createQuestion(payload);
        toast.success("Soru oluşturuldu");
      } else if (questionId) {
        const payload: UpdateQuestionRequest = {
          text: payloadText,
          answerTemplateId: payloadTemplateId,
        };
        await updateQuestion(questionId, payload);
        toast.success("Soru güncellendi");
      }

      navigate("/admin/questions", { replace: true });
    } catch (err: unknown) {
      const apiErr = getApiError(err);

      if (apiErr?.code === "ValidationError" && apiErr.errors) {
        setFieldErrors(apiErr.errors);
        toast.error(firstFieldMessage(apiErr.errors) ?? apiErr.message ?? "Validasyon hatası");
        return;
      }

      if (apiErr?.code === "Conflict") {
        toast.error(apiErr.message ?? "Bu işlem yapılamaz (Conflict).");
        return;
      }

      toast.error(apiErr?.message ?? "İşlem başarısız");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="text-sm text-gray-600">Yükleniyor...</div>;

  const selectedTemplate = templates.find((t) => t.id === answerTemplateId);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            {isCreate ? "Yeni Soru" : "Soru Düzenle"}
          </h1>
          <p className="mt-1 text-sm text-gray-600">Soru metni ve cevap şablonu.</p>
        </div>

        <Link
          to="/admin/questions"
          className="rounded-lg bg-white px-3 py-2 text-sm text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50"
        >
          Geri
        </Link>
      </div>

      <div className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm">
        <form onSubmit={onSubmit} className="space-y-5">
          {/* Text */}
          <div>
            <label htmlFor="text" className="block text-sm font-medium text-gray-900">
              Soru Metni
            </label>
            <textarea
              id="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              className="mt-2 w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
              placeholder="Örn: Hizmetten memnun kaldınız mı?"
            />
            {fieldErrors.text?.[0] ? (
              <div className="mt-1 text-xs text-red-600">{fieldErrors.text[0]}</div>
            ) : null}
          </div>

          {/* Template select */}
          <div>
            <label htmlFor="tpl" className="block text-sm font-medium text-gray-900">
              Cevap Şablonu
            </label>
            <select
              id="tpl"
              value={answerTemplateId}
              onChange={(e) => setAnswerTemplateId(e.target.value)}
              className="mt-2 w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
            >
              {templates.length === 0 ? <option value="">Şablon yok</option> : null}
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            {fieldErrors.answerTemplateId?.[0] ? (
              <div className="mt-1 text-xs text-red-600">{fieldErrors.answerTemplateId[0]}</div>
            ) : null}

            {/* Preview */}
            {selectedTemplate ? (
              <div className="mt-3 rounded-xl border border-gray-200/60 bg-gray-50 p-3">
                <div className="text-xs font-medium text-gray-700">Şık Önizleme</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedTemplate.options
                    .slice()
                    .sort((a, b) => a.order - b.order)
                    .map((o) => (
                      <span
                        key={o.id}
                        className="rounded-full bg-white px-2 py-0.5 text-xs text-gray-700 ring-1 ring-gray-200"
                      >
                        {o.order}. {o.text}
                      </span>
                    ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2">
            <Link
              to="/admin/questions"
              className="rounded-lg bg-white px-4 py-2 text-sm text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50"
            >
              İptal
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-800 disabled:opacity-40"
            >
              {saving ? "Kaydediliyor..." : "Kaydet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
