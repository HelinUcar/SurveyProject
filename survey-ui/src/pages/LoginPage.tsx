import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { api } from "../app/api";
import { useAuthStore } from "../auth/auth.store";
import type { AuthUser } from "../auth/auth.types";
import { FormField } from "../components/controls";
import Logo from "../components/Logo";
import { apiError } from "../lib/errors";
import { button, field } from "../lib/styles";

type LoginResponse = {
  token: string;
  user: AuthUser;
};

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFieldErrors({});

    try {
      const { data } = await api.post<LoginResponse>("/auth/login", {
        email,
        password,
      });
      setAuth(data.token, data.user);
      navigate("/", { replace: true });
    } catch (err: unknown) {
      const error = apiError(err);

      if (error?.code === "ValidationError") {
        setFieldErrors(error.errors ?? {});
        toast.error(error.message ?? "Bilgileri kontrol et");
        return;
      }

      toast.error(error?.message ?? "Giriş başarısız");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-full items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm">
        <Logo />
        <h1 className="mt-10 text-[26px] leading-tight font-semibold tracking-tight">Giriş yap</h1>
        <p className="mt-1.5 text-sm text-muted">Sana verilen e-posta ve şifreyi kullan.</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <FormField label="E-posta" htmlFor="email" error={fieldErrors.email?.[0]}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={field}
            />
          </FormField>
          <FormField label="Şifre" htmlFor="password" error={fieldErrors.password?.[0]}>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={field}
            />
          </FormField>
          <button type="submit" disabled={loading} className={`w-full ${button.primary}`}>
            {loading ? "Giriş yapılıyor…" : "Giriş yap"}
          </button>
        </form>
      </div>
    </main>
  );
}
