import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import {
  createAnswerTemplate,
  getAnswerTemplate,
  updateAnswerTemplate,
  type AnswerTemplateDto,
  type CreateAnswerTemplateRequest,
  type UpdateAnswerTemplateRequest,
} from "../../app/adminAnswerTemplates.api";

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
  const key = Object.keys(errors)[0];
  const msg = key ? errors[key]?.[0] : null;
  return msg ?? null;
}

export default function AnswerTemplateFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const isCreate = useMemo(() => !id || id === "new", [id]);
  const templateId = useMemo(() => (id && id !== "new" ? id : null), [id]);

  const [loading, setLoading] = useState(!isCreate);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]); // min 2

  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!templateId) return;

    (async () => {
      try {
        setLoading(true);

        const dto: AnswerTemplateDto = await getAnswerTemplate(templateId);

        setName(dto.name ?? "");

        const ordered = (dto.options ?? [])
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((o) => o.text ?? "");

        setOptions(ordered.length >= 2 ? ordered : ["", ""]);
      } catch (err: unknown) {
        const apiErr = getApiError(err);
        toast.error(apiErr?.message ?? "Şablon yüklenemedi");
        navigate("/admin/answer-templates", { replace: true });
      } finally {
        setLoading(false);
      }
    })();
  }, [templateId, navigate]);

  function setOption(i: number, value: string) {
    setOptions((prev) => prev.map((x, idx) => (idx === i ? value : x)));
  }

  function addOption() {
    setOptions((prev) => {
      if (prev.length >= 4) return prev;
      return [...prev, ""];
    });
  }

  function removeOption(i: number) {
    setOptions((prev) => {
      if (prev.length <= 2) return prev;
      return prev.filter((_, idx) => idx !== i);
    });
  }

  function moveOption(i: number, dir: -1 | 1) {
    setOptions((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;

      const next = [...prev];
      const tmp = next[i];
      next[i] = next[j];
      next[j] = tmp;
      return next;
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});

    const trimmedName = name.trim();
    const trimmedOptions = options.map((x) => x.trim());

    // UX için küçük kontroller (asıl doğrulama backend’de)
    if (!trimmedName) {
      toast.error("Şablon adı zorunludur.");
      return;
    }
    if (trimmedOptions.length < 2 || trimmedOptions.length > 4) {
      toast.error("Şık sayısı 2 ile 4 arasında olmalıdır.");
      return;
    }
    if (trimmedOptions.some((x) => x.length === 0)) {
      toast.error("Şık metinleri boş olamaz.");
      return;
    }

    try {
      setSaving(true);

      if (isCreate) {
        const payload: CreateAnswerTemplateRequest = {
          name: trimmedName,
          options: trimmedOptions,
        };

        await createAnswerTemplate(payload);
        toast.success("Şablon oluşturuldu");
      } else if (templateId) {
        const payload: UpdateAnswerTemplateRequest = {
          name: trimmedName,
          options: trimmedOptions,
        };

        await updateAnswerTemplate(templateId, payload);
        toast.success("Şablon güncellendi");
      }

      navigate("/admin/answer-templates", { replace: true });
    } catch (err: unknown) {
      const apiErr = getApiError(err);

      // ValidationError => fieldErrors
      if (apiErr?.code === "ValidationError" && apiErr.errors) {
        setFieldErrors(apiErr.errors);
        toast.error(firstFieldMessage(apiErr.errors) ?? apiErr.message ?? "Validasyon hatası");
        return;
      }

      // Conflict => kilitli template vs.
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

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            {isCreate ? "Yeni Cevap Şablonu" : "Cevap Şablonu Düzenle"}
          </h1>
          <p className="mt-1 text-sm text-gray-600">Şık sayısı 2–4 arası olmalı.</p>
        </div>

        <Link
          to="/admin/answer-templates"
          className="rounded-lg bg-white px-3 py-2 text-sm text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50"
        >
          Geri
        </Link>
      </div>

      {/* Form */}
      <div className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm">
        <form onSubmit={onSubmit} className="space-y-5">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-900" htmlFor="name">
              Şablon Adı
            </label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
              placeholder="Örn: Memnuniyet Şablonu"
            />
            {fieldErrors.name?.[0] ? (
              <div className="mt-1 text-xs text-red-600">{fieldErrors.name[0]}</div>
            ) : null}
          </div>

          {/* Options */}
          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-gray-900">Şıklar</div>
                <div className="mt-1 text-xs text-gray-500">
                  Sıra önemlidir (1,2,3,4). ↑↓ ile sıralayabilirsin.
                </div>
              </div>

              <button
                type="button"
                onClick={addOption}
                disabled={options.length >= 4}
                className="rounded-lg bg-gray-900 px-3 py-2 text-sm text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Şık Ekle
              </button>
            </div>

            {fieldErrors.options?.[0] ? (
              <div className="mt-2 text-xs text-red-600">{fieldErrors.options[0]}</div>
            ) : null}

            <div className="mt-3 space-y-2">
              {options.map((opt, i) => (
                <div
                  key={`opt-${i}`}
                  className="flex flex-col gap-2 rounded-xl border border-gray-200/60 bg-white p-3 sm:flex-row sm:items-center"
                >
                  <div className="flex flex-1 items-center gap-2">
                    <span className="w-8 text-xs font-medium text-gray-500">{i + 1}.</span>

                    <input
                      value={opt}
                      onChange={(e) => setOption(i, e.target.value)}
                      className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
                      placeholder="Şık metni"
                    />
                  </div>

                  <div className="flex gap-2 sm:ml-auto">
                    <button
                      type="button"
                      onClick={() => moveOption(i, -1)}
                      disabled={i === 0}
                      className="rounded-lg bg-white px-3 py-2 text-sm text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveOption(i, 1)}
                      disabled={i === options.length - 1}
                      className="rounded-lg bg-white px-3 py-2 text-sm text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => removeOption(i)}
                      disabled={options.length <= 2}
                      className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-100 hover:bg-red-100 disabled:opacity-40"
                    >
                      Sil
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Backend bazen alan bazlı dönebilir (ör: options[0]) */}
            {Object.entries(fieldErrors)
              .filter(([k]) => k !== "name" && k !== "options")
              .map(([k, v]) => (
                <div key={k} className="mt-2 text-xs text-red-600">
                  {k}: {v?.[0]}
                </div>
              ))}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2">
            <Link
              to="/admin/answer-templates"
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
