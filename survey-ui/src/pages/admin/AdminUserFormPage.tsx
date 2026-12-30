import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import { createUser, getUser, updateUser, type AdminUserDto } from "../../app/admin.users.api";
import { BackLink, FormActions, FormField } from "../../components/controls";
import { PageHeader, PageSkeleton } from "../../components/ui";
import { apiError, errorMessage, firstErrorMessage } from "../../lib/errors";
import { field, select } from "../../lib/styles";

const LIST = "/admin/users";

export default function AdminUserFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminUserDto["role"]>("User");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!id) return;
    getUser(id)
      .then((u) => {
        setEmail(u.email);
        setRole(u.role);
      })
      .catch((err: unknown) => {
        toast.error(errorMessage(err, "Kullanıcı yüklenemedi"));
        navigate(LIST, { replace: true });
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const next: Record<string, string[]> = {};
    if (!email.trim()) next.email = ["E-posta zorunlu."];
    if ((!id || password) && password.trim().length < 6) next.password = ["Şifre en az 6 karakter olmalı."];
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      setSaving(true);
      if (id) {
        // Şifre boşsa gönderilmez, eskisi kalır
        await updateUser(id, { email: email.trim(), role, ...(password ? { password } : {}) });
        toast.success("Kullanıcı güncellendi");
      } else {
        await createUser({ email: email.trim(), password, role });
        toast.success("Kullanıcı eklendi");
      }
      navigate(LIST, { replace: true });
    } catch (err: unknown) {
      setErrors(apiError(err)?.errors ?? {});
      toast.error(firstErrorMessage(err, "Kullanıcı kaydedilemedi"));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageSkeleton />;

  return (
    <div className="max-w-xl">
      <BackLink to={LIST}>Kullanıcılar</BackLink>
      <PageHeader title={id ? "Kullanıcıyı düzenle" : "Yeni kullanıcı"} />

      <form onSubmit={onSubmit} onChange={() => setErrors({})} noValidate className="mt-8 space-y-6">
        <FormField label="E-posta" htmlFor="email" error={errors.email?.[0]}>
          <input
            id="email"
            type="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={field}
          />
        </FormField>

        <FormField
          label="Rol"
          htmlFor="role"
          error={errors.role?.[0]}
          hint={role === "Admin" ? "Anket hazırlar, sonuçları görür." : "Kendisine atanan anketleri doldurur."}
        >
          <select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value as AdminUserDto["role"])}
            className={select}
          >
            <option value="User">Kullanıcı</option>
            <option value="Admin">Yönetici</option>
          </select>
        </FormField>

        <FormField
          label={id ? "Yeni şifre" : "Şifre"}
          htmlFor="password"
          error={errors.password?.[0]}
          hint={id ? "Boş bırakırsan şifre değişmez." : "En az 6 karakter."}
        >
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={field}
          />
        </FormField>

        <FormActions cancelTo={LIST} saving={saving} />
      </form>
    </div>
  );
}
