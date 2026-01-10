import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import {
  createUser,
  getUser,
  updateUser,
  type CreateUserRequest,
  type UpdateUserRequest,
} from "../../app/admin.users.api";

type Role = "Admin" | "User";

type FieldErrors = Record<string, string[]>;

function getApiError(err: unknown): {
  message?: string;
  code?: string;
  errors?: FieldErrors;
  status?: number;
} {
  const e = err as {
    response?: { status?: number; data?: { message?: string; code?: string; errors?: FieldErrors } };
    api?: { message?: string; code?: string; errors?: FieldErrors };
    message?: string;
  };

  const status = e.response?.status;
  const data = e.response?.data;

  return {
    status,
    message: data?.message ?? e.api?.message ?? e.message,
    code: data?.code ?? e.api?.code,
    errors: data?.errors ?? e.api?.errors,
  };
}

function firstError(errors: FieldErrors | undefined, field: string): string | null {
  const arr = errors?.[field];
  if (!arr || arr.length === 0) return null;
  return arr[0] ?? null;
}

export default function AdminUserFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const mode = useMemo<"create" | "edit">(() => (id ? "edit" : "create"), [id]);

  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("User");
  const [password, setPassword] = useState("");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (mode !== "edit" || !id) return;

    setLoading(true);
    getUser(id)
      .then((u) => {
        setEmail(u.email);
        setRole(u.role);
        setPassword(""); // edit’te şifre boş başlar (opsiyonel)
      })
      .catch((err: unknown) => {
        const apiErr = getApiError(err);
        toast.error(apiErr.message ?? "Kullanıcı yüklenemedi");
        navigate("/admin/users", { replace: true });
      })
      .finally(() => setLoading(false));
  }, [mode, id, navigate]);

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});

    // frontend minimum kontrol (backend zaten kontrol ediyor ama UX için)
    if (!email.trim()) {
      setFieldErrors({ email: ["Email zorunludur."] });
      return;
    }
    if (mode === "create" && password.trim().length < 6) {
      setFieldErrors({ password: ["Şifre en az 6 karakter olmalı."] });
      return;
    }

    try {
      setSaving(true);

      if (mode === "create") {
        const payload: CreateUserRequest = {
          email: email.trim(),
          password: password,
          role,
        };

        await createUser(payload);
        toast.success("Kullanıcı oluşturuldu");
        navigate("/admin/users", { replace: true });
        return;
      }

      // edit
      if (!id) return;

      const payload: UpdateUserRequest = {
        email: email.trim(),
        role,
        // password boşsa göndermeyelim (backend opsiyonel)
        ...(password.trim().length > 0 ? { password } : {}),
      };

      await updateUser(id, payload);
      toast.success("Kullanıcı güncellendi");
      navigate("/admin/users", { replace: true });
    } catch (err: unknown) {
      const apiErr = getApiError(err);

      // validation hataları
      if (apiErr.code === "ValidationError" && apiErr.errors) {
        setFieldErrors(apiErr.errors);
        // ilk hatayı toast olarak da göstermek istersen:
        const firstField = Object.keys(apiErr.errors)[0];
        const msg = firstField ? apiErr.errors[firstField]?.[0] : undefined;
        if (msg) toast.error(msg);
        return;
      }

      toast.error(apiErr.message ?? "İşlem başarısız");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="text-sm text-gray-600">Yükleniyor...</div>;

  const emailErr = firstError(fieldErrors, "email");
  const roleErr = firstError(fieldErrors, "role");
  const passErr = firstError(fieldErrors, "password");

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            {mode === "create" ? "Yeni Kullanıcı" : "Kullanıcı Düzenle"}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            {mode === "create"
              ? "Yeni kullanıcı oluştur."
              : "Email / rol güncelle, istersen şifreyi değiştir."}
          </p>
        </div>

        <Link
          to="/admin/users"
          className="rounded-lg bg-white px-3 py-2 text-sm text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
        >
          Geri
        </Link>
      </div>

      {/* Form */}
      <div className="rounded-2xl border border-gray-200/60 bg-white p-5 shadow-sm">
        <form onSubmit={onSubmit} className="space-y-5">
          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-900">
              Email
            </label>
            <div className="mt-2">
              <input
                id="email"
                type="email"
                value={email}
                onChange={(ev) => {
                  setEmail(ev.target.value);
                  clearFieldError("email");
                }}
                className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none ${
                  emailErr ? "border-red-300 focus:border-red-400" : "border-gray-200/60 focus:border-indigo-300"
                }`}
                placeholder="ornek@site.com"
                autoComplete="email"
              />
            </div>
            {emailErr && <p className="mt-2 text-xs text-red-600">{emailErr}</p>}
          </div>

          {/* Role */}
          <div>
            <label htmlFor="role" className="block text-sm font-medium text-gray-900">
              Role
            </label>
            <div className="mt-2">
              <select
                id="role"
                value={role}
                onChange={(ev) => {
                  setRole(ev.target.value as Role);
                  clearFieldError("role");
                }}
                className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none ${
                  roleErr ? "border-red-300 focus:border-red-400" : "border-gray-200/60 focus:border-indigo-300"
                }`}
              >
                <option value="User">User</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            {roleErr && <p className="mt-2 text-xs text-red-600">{roleErr}</p>}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-900">
              {mode === "create" ? "Şifre" : "Yeni Şifre (opsiyonel)"}
            </label>
            <div className="mt-2">
              <input
                id="password"
                type="password"
                value={password}
                onChange={(ev) => {
                  setPassword(ev.target.value);
                  clearFieldError("password");
                }}
                className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none ${
                  passErr ? "border-red-300 focus:border-red-400" : "border-gray-200/60 focus:border-indigo-300"
                }`}
                placeholder={mode === "create" ? "En az 6 karakter" : "Boş bırakırsan değişmez"}
                autoComplete={mode === "create" ? "new-password" : "new-password"}
              />
            </div>
            {passErr ? (
              <p className="mt-2 text-xs text-red-600">{passErr}</p>
            ) : mode === "edit" ? (
              <p className="mt-2 text-xs text-gray-500">Boş bırakırsan şifre değişmez.</p>
            ) : null}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2">
            <Link
              to="/admin/users"
              className="rounded-lg bg-white px-4 py-2 text-sm text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
            >
              İptal
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-800 disabled:opacity-40"
            >
              {saving ? "Kaydediliyor..." : mode === "create" ? "Oluştur" : "Kaydet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
