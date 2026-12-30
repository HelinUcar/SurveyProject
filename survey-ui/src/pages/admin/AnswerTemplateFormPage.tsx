import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";

import { createAnswerTemplate, getAnswerTemplate, updateAnswerTemplate } from "../../app/adminAnswerTemplates.api";
import { BackLink, FormActions, FormField } from "../../components/controls";
import { PageHeader, PageSkeleton } from "../../components/ui";
import { apiError, errorMessage, firstErrorMessage } from "../../lib/errors";
import { button, field, iconButton } from "../../lib/styles";

const LIST = "/admin/answer-templates";
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 4;

export default function AnswerTemplateFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!id) return;
    getAnswerTemplate(id)
      .then((t) => {
        setName(t.name);
        setOptions([...t.options].sort((a, b) => a.order - b.order).map((o) => o.text));
      })
      .catch((err: unknown) => {
        toast.error(errorMessage(err, "Şablon yüklenemedi"));
        navigate(LIST, { replace: true });
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  function moveOption(from: number, to: number) {
    setOptions((prev) => {
      const next = [...prev];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const payload = { name: name.trim(), options: options.map((o) => o.trim()) };
    const next: Record<string, string[]> = {};
    if (!payload.name) next.name = ["Şablon adı zorunlu."];
    if (payload.options.some((o) => !o)) next.options = ["Boş şık bırakma."];
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      setSaving(true);
      if (id) await updateAnswerTemplate(id, payload);
      else await createAnswerTemplate(payload);
      toast.success(id ? "Şablon güncellendi" : "Şablon eklendi");
      navigate(LIST, { replace: true });
    } catch (err: unknown) {
      setErrors(apiError(err)?.errors ?? {});
      toast.error(firstErrorMessage(err, "Şablon kaydedilemedi"));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageSkeleton />;

  return (
    <div className="max-w-xl">
      <BackLink to={LIST}>Cevap şablonları</BackLink>
      <PageHeader title={id ? "Şablonu düzenle" : "Yeni şablon"} />

      <form onSubmit={onSubmit} onChange={() => setErrors({})} noValidate className="mt-8 space-y-6">
        <FormField label="Şablon adı" htmlFor="name" error={errors.name?.[0]}>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Memnuniyet"
            className={field}
          />
        </FormField>

        <fieldset>
          <legend className="text-sm font-medium">Şıklar</legend>
          <p className="mt-1 text-sm text-muted">
            {MIN_OPTIONS}–{MAX_OPTIONS} şık. Ankette bu sırayla görünür.
          </p>
          <ol className="mt-3 space-y-2">
            {options.map((option, i) => (
              <li key={i} className="flex items-center gap-1">
                <span className="w-6 shrink-0 text-sm text-muted">{i + 1}.</span>
                <input
                  aria-label={`${i + 1}. şık`}
                  value={option}
                  onChange={(e) => setOptions((prev) => prev.map((o, j) => (j === i ? e.target.value : o)))}
                  className={`mr-1 min-w-0 flex-1 ${field}`}
                />
                <button
                  type="button"
                  className={`${iconButton} w-8 sm:w-10`}
                  aria-label={`${i + 1}. şıkkı yukarı taşı`}
                  disabled={i === 0}
                  onClick={() => moveOption(i, i - 1)}
                >
                  <ArrowUpIcon className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  className={`${iconButton} w-8 sm:w-10`}
                  aria-label={`${i + 1}. şıkkı aşağı taşı`}
                  disabled={i === options.length - 1}
                  onClick={() => moveOption(i, i + 1)}
                >
                  <ArrowDownIcon className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  className={`${iconButton} w-8 sm:w-10`}
                  aria-label={`${i + 1}. şıkkı sil`}
                  disabled={options.length <= MIN_OPTIONS}
                  onClick={() => setOptions((prev) => prev.filter((_, j) => j !== i))}
                >
                  <TrashIcon className="h-4.5 w-4.5" />
                </button>
              </li>
            ))}
          </ol>
          {errors.options?.[0] ? (
            <p role="alert" className="mt-2 text-sm text-danger">
              {errors.options[0]}
            </p>
          ) : null}
          {options.length < MAX_OPTIONS ? (
            <button
              type="button"
              className={`mt-3 ${button.secondary}`}
              onClick={() => setOptions((prev) => [...prev, ""])}
            >
              <PlusIcon className="h-4 w-4" />
              Şık ekle
            </button>
          ) : null}
        </fieldset>

        <FormActions cancelTo={LIST} saving={saving} />
      </form>
    </div>
  );
}
