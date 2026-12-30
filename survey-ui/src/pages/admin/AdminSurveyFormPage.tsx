import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import {
  createAdminSurvey,
  getAdminSurvey,
  updateAdminSurvey,
  type CreateSurveyRequest,
  type SurveyDetailDto,
} from "../../app/adminSurveys.api";

import {
  listQuestions,
  type AdminQuestionDto,
} from "../../app/adminQuestions.api";
import { listUsers, type AdminUserDto } from "../../app/admin.users.api";

type FormState = {
  title: string;
  description: string;
  startAtUtc: string; // YYYY-MM-DD
  endAtUtc: string; // YYYY-MM-DD
  isActive: boolean;
  questionIds: string[];
  userIds: string[];
};

function toDateInputValue(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dateInputToUtcIso(dateStr: string) {
  if (!dateStr) return "";
  return `${dateStr}T00:00:00Z`;
}

function clampPage(page: number, totalPages: number) {
  if (totalPages <= 1) return 1;
  if (page < 1) return 1;
  if (page > totalPages) return totalPages;
  return page;
}

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="text-xs text-gray-500">
        Sayfa <span className="font-medium">{page}</span> /{" "}
        <span className="font-medium">{totalPages}</span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(1)}
          disabled={page === 1}
          className="rounded-lg bg-white px-3 py-1.5 text-xs text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40"
        >
          İlk
        </button>
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          className="rounded-lg bg-white px-3 py-1.5 text-xs text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40"
        >
          Önceki
        </button>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page === totalPages}
          className="rounded-lg bg-white px-3 py-1.5 text-xs text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40"
        >
          Sonraki
        </button>
        <button
          type="button"
          onClick={() => onChange(totalPages)}
          disabled={page === totalPages}
          className="rounded-lg bg-white px-3 py-1.5 text-xs text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40"
        >
          Son
        </button>
      </div>
    </div>
  );
}

export default function SurveyFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [questions, setQuestions] = useState<AdminQuestionDto[]>([]);
  const [users, setUsers] = useState<AdminUserDto[]>([]);
  const [detail, setDetail] = useState<SurveyDetailDto | null>(null);

  const [form, setForm] = useState<FormState>({
    title: "",
    description: "",
    startAtUtc: "",
    endAtUtc: "",
    isActive: true,
    questionIds: [],
    userIds: [],
  });

  // search + pagination UI state
  const [qSearch, setQSearch] = useState("");
  const [uSearch, setUSearch] = useState("");

  const [qPage, setQPage] = useState(1);
  const [uPage, setUPage] = useState(1);

  const qPageSize = 8;
  const uPageSize = 8;

  const userCandidates = useMemo(
    () => users.filter((u) => u.role === "User"),
    [users]
  );

  // load lookups
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [qs, us] = await Promise.all([listQuestions(), listUsers()]);
        setQuestions(qs);
        setUsers(us);
      } catch (err: unknown) {
        toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Veriler alınamadı");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // load detail for edit
  useEffect(() => {
    if (!isEdit || !id) return;

    (async () => {
      try {
        const d = await getAdminSurvey(id);
        setDetail(d);

        setForm({
          title: d.title ?? "",
          description: d.description ?? "",
          startAtUtc: toDateInputValue(d.startAtUtc),
          endAtUtc: toDateInputValue(d.endAtUtc),
          isActive: Boolean(d.isActive),
          questionIds: (d.questions ?? []).map((x) => x.questionId),
          userIds: d.assignedUserIds ?? [],
        });
      } catch (err: unknown) {
        toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Anket bulunamadı");
      }
    })();
  }, [isEdit, id]);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleId(key: "questionIds" | "userIds", value: string) {
    setForm((prev) => {
      const curr = prev[key];
      const exists = curr.includes(value);
      const next = exists ? curr.filter((x) => x !== value) : [...curr, value];
      return { ...prev, [key]: next };
    });
  }

  // ---- QUESTIONS: filter + paginate
  const filteredQuestions = useMemo(() => {
    const query = qSearch.trim().toLowerCase();
    if (!query) return questions;
    return questions.filter((x) =>
      (x.text ?? "").toLowerCase().includes(query)
    );
  }, [questions, qSearch]);

  const qTotalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredQuestions.length / qPageSize)),
    [filteredQuestions.length]
  );

  useEffect(() => {
    setQPage((p) => clampPage(p, qTotalPages));
  }, [qTotalPages]);

  const qPageRows = useMemo(() => {
    const start = (qPage - 1) * qPageSize;
    return filteredQuestions.slice(start, start + qPageSize);
  }, [filteredQuestions, qPage]);

  // ---- USERS: filter + paginate (only User role)
  const filteredUsers = useMemo(() => {
    const query = uSearch.trim().toLowerCase();
    let data = userCandidates;
    if (query) {
      data = data.filter((x) => (x.email ?? "").toLowerCase().includes(query));
    }
    return data;
  }, [userCandidates, uSearch]);

  const uTotalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredUsers.length / uPageSize)),
    [filteredUsers.length]
  );

  useEffect(() => {
    setUPage((p) => clampPage(p, uTotalPages));
  }, [uTotalPages]);

  const uPageRows = useMemo(() => {
    const start = (uPage - 1) * uPageSize;
    return filteredUsers.slice(start, start + uPageSize);
  }, [filteredUsers, uPage]);

  // select all (current page)
  function selectAllQuestionsOnPage() {
    setForm((prev) => {
      const set = new Set(prev.questionIds);
      for (const r of qPageRows) set.add(r.id);
      return { ...prev, questionIds: Array.from(set) };
    });
  }

  function clearAllQuestionsOnPage() {
    const pageIds = new Set(qPageRows.map((x) => x.id));
    setForm((prev) => ({
      ...prev,
      questionIds: prev.questionIds.filter((id) => !pageIds.has(id)),
    }));
  }

  function selectAllUsersOnPage() {
    setForm((prev) => {
      const set = new Set(prev.userIds);
      for (const r of uPageRows) set.add(r.id);
      return { ...prev, userIds: Array.from(set) };
    });
  }

  function clearAllUsersOnPage() {
    const pageIds = new Set(uPageRows.map((x) => x.id));
    setForm((prev) => ({
      ...prev,
      userIds: prev.userIds.filter((uid) => !pageIds.has(uid)),
    }));
  }

  function validateLocal(): string | null {
    if (!form.title.trim()) return "Başlık zorunlu";
    if (!form.startAtUtc) return "Başlangıç tarihi zorunlu";
    if (!form.endAtUtc) return "Bitiş tarihi zorunlu";
    if (form.questionIds.length === 0) return "En az 1 soru seçmelisin";
    if (form.userIds.length === 0) return "En az 1 kullanıcı seçmelisin";

    const start = new Date(`${form.startAtUtc}T00:00:00Z`).getTime();
    const end = new Date(`${form.endAtUtc}T00:00:00Z`).getTime();
    if (!Number.isNaN(start) && !Number.isNaN(end) && end <= start) {
      return "Bitiş tarihi başlangıçtan büyük olmalı";
    }

    // ekstra güvenlik: seçilen userlar gerçekten User rolü mü?
    const allowed = new Set(userCandidates.map((u) => u.id));
    const invalid = form.userIds.some((uid) => !allowed.has(uid));
    if (invalid) return "Sadece User rolündeki kullanıcılar atanabilir.";

    return null;
  }

  async function onSubmit() {
    const msg = validateLocal();
    if (msg) {
      toast.error(msg);
      return;
    }

    const payload: CreateSurveyRequest = {
      title: form.title.trim(),
      description: form.description.trim() ? form.description.trim() : null,
      startAtUtc: dateInputToUtcIso(form.startAtUtc),
      endAtUtc: dateInputToUtcIso(form.endAtUtc),
      isActive: form.isActive,
      questionIds: form.questionIds,
      userIds: form.userIds,
    };

    try {
      setSaving(true);

      if (isEdit && id) {
        await updateAdminSurvey(id, payload);
        toast.success("Güncellendi");
        navigate("/admin/surveys", { replace: true });
        return;
      }

      await createAdminSurvey(payload);
      toast.success("Oluşturuldu");
      navigate(`/admin/surveys`, { replace: true });
    } catch (err: unknown) {
      const data = (err as {
        response?: { data?: { message?: string; errors?: Record<string, string[]> } };
      })?.response?.data;
      const firstFieldError =
        data?.errors && typeof data.errors === "object"
          ? (Object.values(data.errors)[0] as string[] | undefined)?.[0]
          : undefined;

      toast.error(firstFieldError ?? data?.message ?? "Kaydetme başarısız");
    } finally {
      setSaving(false);
    }
  }

  if (loading)
    return <div className="text-sm text-gray-600">Yükleniyor...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            {isEdit ? "Anketi Düzenle" : "Yeni Anket"}
          </h1>
          {isEdit && detail && (
            <p className="mt-1 text-sm text-gray-600">
              ID: <span className="font-mono text-xs">{detail.id}</span>
            </p>
          )}
        </div>

        <Link
          to="/admin/surveys"
          className="rounded-lg bg-white px-3 py-2 text-sm text-gray-900 ring-1 ring-gray-200 hover:bg-gray-50"
        >
          Geri
        </Link>
      </div>

      {/* Basic info */}
      <div className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-900">
              Başlık
            </label>
            <input
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
              placeholder="Anket başlığı"
            />
          </div>

          <div className="flex items-end gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setField("isActive", e.target.checked)}
              />
              Aktif
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900">
              Başlangıç
            </label>
            <input
              type="date"
              value={form.startAtUtc}
              onChange={(e) => setField("startAtUtc", e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900">
              Bitiş
            </label>
            <input
              type="date"
              value={form.endAtUtc}
              onChange={(e) => setField("endAtUtc", e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-900">
              Açıklama
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
              placeholder="(opsiyonel)"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => void onSubmit()}
            disabled={saving}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-800 disabled:opacity-40"
          >
            {saving ? "Kaydediliyor..." : "Kaydet"}
          </button>
        </div>
      </div>

      {/* Tables */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Questions table */}
        <div className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-gray-900">Sorular</div>
              <div className="mt-1 text-xs text-gray-500">
                Seçili:{" "}
                <span className="font-medium">{form.questionIds.length}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectAllQuestionsOnPage}
                className="rounded-lg bg-white px-3 py-1.5 text-xs text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50"
              >
                Hepsini seç
              </button>
              <button
                type="button"
                onClick={clearAllQuestionsOnPage}
                className="rounded-lg bg-white px-3 py-1.5 text-xs text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50"
              >
                Hepsini kaldır
              </button>
            </div>
          </div>

          <input
            value={qSearch}
            onChange={(e) => {
              setQSearch(e.target.value);
              setQPage(1);
            }}
            placeholder="Ara: soru metni"
            className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
          />

          <div className="overflow-hidden rounded-xl border border-gray-200/60">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr className="border-b border-gray-200/60">
                    <th className="w-10 px-3 py-2 text-left font-medium">
                      Seç
                    </th>
                    <th className="px-3 py-2 text-left font-medium">Soru</th>
                    <th className="px-3 py-2 text-left font-medium">
                      TemplateId
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200/60">
                  {qPageRows.length === 0 ? (
                    <tr>
                      <td className="px-3 py-4 text-gray-600" colSpan={3}>
                        Sonuç yok.
                      </td>
                    </tr>
                  ) : (
                    qPageRows.map((r) => {
                      const checked = form.questionIds.includes(r.id);
                      return (
                        <tr key={r.id} className="hover:bg-gray-50/60">
                          <td className="px-3 py-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleId("questionIds", r.id)}
                            />
                          </td>
                          <td className="px-3 py-2">
                            <div className="text-gray-900">{r.text}</div>
                            <div className="mt-1 text-[11px] text-gray-500 font-mono truncate">
                              {r.id}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-[11px] font-mono text-gray-600">
                            {r.answerTemplateId}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-3">
              <Pagination
                page={qPage}
                totalPages={qTotalPages}
                onChange={setQPage}
              />
            </div>
          </div>
        </div>

        {/* Users table */}
        <div className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-gray-900">
                Kullanıcılar
              </div>
              <div className="mt-1 text-xs text-gray-500">
                Seçili:{" "}
                <span className="font-medium">{form.userIds.length}</span>{" "}
                (sadece User)
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectAllUsersOnPage}
                className="rounded-lg bg-white px-3 py-1.5 text-xs text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50"
              >
                Hepsini seç
              </button>
              <button
                type="button"
                onClick={clearAllUsersOnPage}
                className="rounded-lg bg-white px-3 py-1.5 text-xs text-gray-800 ring-1 ring-gray-200 hover:bg-gray-50"
              >
                Hepsini kaldır
              </button>
            </div>
          </div>

          <input
            value={uSearch}
            onChange={(e) => {
              setUSearch(e.target.value);
              setUPage(1);
            }}
            placeholder="Ara: email"
            className="w-full rounded-lg border border-gray-200/60 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-300"
          />

          <div className="overflow-hidden rounded-xl border border-gray-200/60">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr className="border-b border-gray-200/60">
                    <th className="w-10 px-3 py-2 text-left font-medium">
                      Seç
                    </th>
                    <th className="px-3 py-2 text-left font-medium">Email</th>
                    <th className="px-3 py-2 text-left font-medium">Role</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200/60">
                  {uPageRows.length === 0 ? (
                    <tr>
                      <td className="px-3 py-4 text-gray-600" colSpan={3}>
                        Sonuç yok.
                      </td>
                    </tr>
                  ) : (
                    uPageRows.map((u) => {
                      const checked = form.userIds.includes(u.id);
                      return (
                        <tr key={u.id} className="hover:bg-gray-50/60">
                          <td className="px-3 py-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleId("userIds", u.id)}
                            />
                          </td>
                          <td className="px-3 py-2">
                            <div className="text-gray-900">{u.email}</div>
                            <div className="mt-1 text-[11px] text-gray-500 font-mono truncate">
                              {u.id}
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700 ring-1 ring-indigo-100">
                              {u.role}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-3">
              <Pagination
                page={uPage}
                totalPages={uTotalPages}
                onChange={setUPage}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Selected summary */}
      <div className="text-xs text-gray-500">
        Seçim ipucu: “Bu sayfayı seç” ile hızlı seçim yapabilirsin. Arama +
        sayfa değişince seçimler kaybolmaz (ID listesinde tutulur).
      </div>
    </div>
  );
}
