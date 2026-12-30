import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import { listUsers } from "../../app/admin.users.api";
import { listAnswerTemplates } from "../../app/adminAnswerTemplates.api";
import { listQuestions } from "../../app/adminQuestions.api";
import {
  createAdminSurvey,
  getAdminSurvey,
  updateAdminSurvey,
  type CreateSurveyRequest,
} from "../../app/adminSurveys.api";
import { BackLink, FormActions, FormField, SearchInput } from "../../components/controls";
import { PageHeader, PageSkeleton } from "../../components/ui";
import { apiError, errorMessage, firstErrorMessage } from "../../lib/errors";
import { dayKey } from "../../lib/format";
import { matches } from "../../lib/search";
import { button, field, panel } from "../../lib/styles";

const LIST = "/admin/surveys";

type FormState = {
  title: string;
  description: string;
  start: string; // YYYY-MM-DD
  end: string;
  isActive: boolean;
  questionIds: string[]; // seçilme sırası ankette görünen sıradır
  userIds: string[];
};

/** Form alanı -> API'nin hata sözlüğündeki adı */
const ERROR_KEY: Record<keyof FormState, string> = {
  title: "title",
  description: "description",
  start: "startAtUtc",
  end: "endAtUtc",
  isActive: "isActive",
  questionIds: "questionIds",
  userIds: "userIds",
};

type PickItem = { id: string; text: string; note?: string };

// Anket ilk günün başında açılır, son günün sonunda kapanır (yerel saatle)
const startOfDay = (day: string) => new Date(`${day}T00:00:00`).toISOString();
const endOfDay = (day: string) => new Date(`${day}T23:59:59`).toISOString();

function PickList({
  title,
  hint,
  searchLabel,
  items,
  selected,
  numbered,
  error,
  onChange,
}: {
  title: string;
  hint: string;
  searchLabel: string;
  items: PickItem[];
  selected: string[];
  numbered?: boolean;
  error?: string;
  onChange: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const visible = items.filter((x) => matches(search, x.text, x.note));
  const allSelected = visible.length > 0 && visible.every((x) => selected.includes(x.id));

  function toggleAll() {
    const ids = visible.map((x) => x.id);
    onChange(
      allSelected
        ? selected.filter((id) => !ids.includes(id))
        : [...selected, ...ids.filter((id) => !selected.includes(id))]
    );
  }

  return (
    <fieldset className="min-w-0">
      <legend className="text-lg font-semibold tracking-tight">{title}</legend>
      <p className="mt-1 text-sm text-muted">{hint}</p>
      {error ? (
        <p role="alert" className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <div className={`mt-4 overflow-hidden ${panel}`}>
        <div className="space-y-3 border-b border-line p-3">
          <div className="sm:[&>div]:w-full">
            <SearchInput label={searchLabel} value={search} onChange={setSearch} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="pl-1 text-sm text-muted" aria-live="polite">
              {selected.length} seçili
            </span>
            <button type="button" className={button.secondary} onClick={toggleAll} disabled={visible.length === 0}>
              {allSelected ? "Seçimi kaldır" : "Tümünü seç"}
            </button>
          </div>
        </div>
        <ul className="h-96 divide-y divide-line overflow-y-auto">
          {visible.length === 0 ? <li className="px-4 py-6 text-sm text-muted">Sonuç yok.</li> : null}
          {visible.map((x) => {
            const index = selected.indexOf(x.id);
            return (
              <li key={x.id}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-soft has-checked:bg-accent-soft">
                  <input
                    type="checkbox"
                    checked={index >= 0}
                    onChange={() => onChange(index >= 0 ? selected.filter((id) => id !== x.id) : [...selected, x.id])}
                    className="h-4.5 w-4.5 shrink-0"
                  />
                  <span className="min-w-0 flex-1 break-words">
                    {x.text}
                    {x.note ? <span className="mt-0.5 block text-xs text-muted">{x.note}</span> : null}
                  </span>
                  {numbered && index >= 0 ? (
                    <span className="shrink-0 text-xs font-medium text-accent-strong">{index + 1}. sırada</span>
                  ) : null}
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </fieldset>
  );
}

export default function AdminSurveyFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [questions, setQuestions] = useState<PickItem[]>([]);
  const [users, setUsers] = useState<PickItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [form, setForm] = useState<FormState>({
    title: "",
    description: "",
    start: "",
    end: "",
    isActive: true,
    questionIds: [],
    userIds: [],
  });

  useEffect(() => {
    Promise.all([listQuestions(), listAnswerTemplates(), listUsers(), id ? getAdminSurvey(id) : null])
      .then(([questionList, templates, userList, survey]) => {
        setQuestions(questionList.map((q) => ({ id: q.id, text: q.text, note: templates.find((t) => t.id === q.answerTemplateId)?.name })));
        // Yalnız "User" rolündekilere anket atanır
        const people = userList.filter((u) => u.role === "User");
        setUsers(people.map((u) => ({ id: u.id, text: u.email })));
        if (!survey) return;
        setForm({
          title: survey.title,
          description: survey.description ?? "",
          start: dayKey(survey.startAtUtc),
          end: dayKey(survey.endAtUtc),
          isActive: survey.isActive,
          questionIds: [...survey.questions].sort((a, b) => a.order - b.order).map((q) => q.questionId),
          // Sonradan yönetici yapılan kişi listede görünmez, seçimden de düşer
          userIds: survey.assignedUserIds.filter((uid) => people.some((u) => u.id === uid)),
        });
      })
      .catch((err: unknown) => {
        toast.error(errorMessage(err, "Anket yüklenemedi"));
        navigate(LIST, { replace: true });
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  function setValue<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [ERROR_KEY[key]]: [] })); // düzeltilen alanın uyarısı kalkar
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const next: Record<string, string[]> = {};
    if (!form.title.trim()) next.title = ["Başlık zorunlu."];
    if (!form.start) next.startAtUtc = ["Başlangıç tarihi zorunlu."];
    if (!form.end) next.endAtUtc = ["Bitiş tarihi zorunlu."];
    else if (form.start && form.end < form.start) next.endAtUtc = ["Bitiş, başlangıçtan önce olamaz."];
    if (form.questionIds.length === 0) next.questionIds = ["En az bir soru seç."];
    if (form.userIds.length === 0) next.userIds = ["En az bir kişi seç."];
    setErrors(next);
    const first = Object.values(next)[0]?.[0];
    if (first) {
      toast.error(first);
      return;
    }

    const payload: CreateSurveyRequest = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      startAtUtc: startOfDay(form.start),
      endAtUtc: endOfDay(form.end),
      isActive: form.isActive,
      questionIds: form.questionIds,
      userIds: form.userIds,
    };

    try {
      setSaving(true);
      if (id) await updateAdminSurvey(id, payload);
      else await createAdminSurvey(payload);
      toast.success(id ? "Anket güncellendi" : "Anket oluşturuldu");
      navigate(LIST, { replace: true });
    } catch (err: unknown) {
      setErrors(apiError(err)?.errors ?? {});
      toast.error(firstErrorMessage(err, "Anket kaydedilemedi"));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageSkeleton />;

  return (
    <div>
      <BackLink to={LIST}>Anketler</BackLink>
      <PageHeader title={id ? "Anketi düzenle" : "Yeni anket"} />

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-10">
        <div className="max-w-xl space-y-6">
          <FormField label="Başlık" htmlFor="title" error={errors.title?.[0]}>
            <input id="title" value={form.title} onChange={(e) => setValue("title", e.target.value)} className={field} />
          </FormField>
          <FormField
            label="Açıklama"
            htmlFor="description"
            hint="İsteğe bağlı. Dolduran kişi başlığın altında görür."
            error={errors.description?.[0]}
          >
            <textarea
              id="description"
              rows={3}
              value={form.description}
              onChange={(e) => setValue("description", e.target.value)}
              className={`${field} py-2.5`}
            />
          </FormField>
          <div className="grid gap-6 sm:grid-cols-2">
            <FormField label="Başlangıç" htmlFor="start" error={errors.startAtUtc?.[0]}>
              <input
                id="start"
                type="date"
                value={form.start}
                onChange={(e) => setValue("start", e.target.value)}
                className={field}
              />
            </FormField>
            <FormField label="Bitiş" htmlFor="end" hint="Bu gün de doldurulabilir." error={errors.endAtUtc?.[0]}>
              <input
                id="end"
                type="date"
                value={form.end}
                onChange={(e) => setValue("end", e.target.value)}
                className={field}
              />
            </FormField>
          </div>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setValue("isActive", e.target.checked)}
              className="mt-0.5 h-4.5 w-4.5 shrink-0"
            />
            <span className="text-sm">
              <span className="font-medium">Aktif</span>
              <span className="mt-0.5 block text-muted">Kapatırsan tarih aralığında olsa bile doldurulamaz.</span>
            </span>
          </label>
        </div>

        <div className="grid gap-10 md:grid-cols-2 md:gap-6">
          <PickList
            title="Sorular"
            hint="Seçtiğin sırayla sorulur."
            searchLabel="Soru ara"
            numbered
            items={questions}
            selected={form.questionIds}
            error={errors.questionIds?.[0]}
            onChange={(ids) => setValue("questionIds", ids)}
          />
          <PickList
            title="Kişiler"
            hint="Anketi yalnız seçtiklerin görür."
            searchLabel="E-posta ara"
            items={users}
            selected={form.userIds}
            error={errors.userIds?.[0]}
            onChange={(ids) => setValue("userIds", ids)}
          />
        </div>

        <FormActions cancelTo={LIST} saving={saving} />
      </form>
    </div>
  );
}
