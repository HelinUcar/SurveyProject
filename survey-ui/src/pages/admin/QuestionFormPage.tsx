import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import { listAnswerTemplates, type AnswerTemplateDto } from "../../app/adminAnswerTemplates.api";
import { createQuestion, getQuestion, updateQuestion } from "../../app/adminQuestions.api";
import { BackLink, FormActions, FormField } from "../../components/controls";
import { PageHeader, PageSkeleton } from "../../components/ui";
import { apiError, errorMessage, firstErrorMessage } from "../../lib/errors";
import { field, select } from "../../lib/styles";

const LIST = "/admin/questions";

export default function QuestionFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [templates, setTemplates] = useState<AnswerTemplateDto[]>([]);
  const [text, setText] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    Promise.all([listAnswerTemplates(), id ? getQuestion(id) : null])
      .then(([list, question]) => {
        setTemplates(list);
        setText(question?.text ?? "");
        setTemplateId(question?.template?.id ?? list[0]?.id ?? "");
      })
      .catch((err: unknown) => {
        toast.error(errorMessage(err, "Soru yüklenemedi"));
        navigate(LIST, { replace: true });
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const next: Record<string, string[]> = {};
    if (!text.trim()) next.text = ["Soru metni zorunlu."];
    if (!templateId) next.answerTemplateId = ["Önce bir cevap şablonu ekle."];
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const payload = { text: text.trim(), answerTemplateId: templateId };
    try {
      setSaving(true);
      if (id) await updateQuestion(id, payload);
      else await createQuestion(payload);
      toast.success(id ? "Soru güncellendi" : "Soru eklendi");
      navigate(LIST, { replace: true });
    } catch (err: unknown) {
      setErrors(apiError(err)?.errors ?? {});
      toast.error(firstErrorMessage(err, "Soru kaydedilemedi"));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageSkeleton />;

  const template = templates.find((t) => t.id === templateId);

  return (
    <div className="max-w-xl">
      <BackLink to={LIST}>Sorular</BackLink>
      <PageHeader title={id ? "Soruyu düzenle" : "Yeni soru"} />

      <form onSubmit={onSubmit} onChange={() => setErrors({})} noValidate className="mt-8 space-y-6">
        <FormField label="Soru metni" htmlFor="text" error={errors.text?.[0]}>
          <textarea
            id="text"
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Hizmetten memnun kaldınız mı?"
            className={`${field} py-2.5`}
          />
        </FormField>

        <FormField label="Cevap şablonu" htmlFor="template" error={errors.answerTemplateId?.[0]}>
          <select id="template" value={templateId} onChange={(e) => setTemplateId(e.target.value)} className={select}>
            {templates.length === 0 ? <option value="">Şablon yok</option> : null}
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </FormField>

        {template ? (
          <div className="rounded-xl bg-soft p-5">
            <div className="mb-3 text-sm text-muted">Dolduran kişi bunu görecek</div>
            <div className="font-medium break-words">{text.trim() || "Soru metni"}</div>
            <ul className="mt-3 space-y-2.5 text-sm">
              {[...template.options]
                .sort((a, b) => a.order - b.order)
                .map((o) => (
                  <li key={o.id} className="flex items-center gap-2.5">
                    <span className="h-4 w-4 shrink-0 rounded-full border border-muted bg-white" aria-hidden="true" />
                    {o.text}
                  </li>
                ))}
            </ul>
          </div>
        ) : null}

        <FormActions cancelTo={LIST} saving={saving} />
      </form>
    </div>
  );
}
