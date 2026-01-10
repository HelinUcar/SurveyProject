import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import type { ApiError } from "../types/api-error";
import { api } from "../app/api";
import { useAuthStore } from "../auth/auth.store";
import type { AuthUser } from "../auth/auth.types";

type LoginResponse = {
  token: string;
  user: AuthUser;
};

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [email, setEmail] = useState("helinduyguucar@gmail.com");
  const [password, setPassword] = useState("123456");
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
      toast.success("Giriş başarılı");

      navigate("/", { replace: true });
    } catch (err: any) {
      const apiError = err?.response?.data as ApiError | undefined;

      if (apiError?.code === "ValidationError") {
        setFieldErrors(apiError.errors ?? {});
        toast.error(apiError.message ?? "Form hataları var");
        return;
      }

      toast.error(apiError?.message ?? "Giriş başarısız");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col justify-center px-6 py-12 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-sm">
        <img
          alt="SurveyFlow"
          src="/src/assets/logo/logo.png"
          className="mx-auto h-10 w-auto"
        />
        <h2 className="mt-10 text-center text-2xl/9 font-bold tracking-tight text-gray-900">
          SurveyFlow
        </h2>
      </div>

      <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-sm">
        <form onSubmit={onSubmit} className="space-y-6">
          {/* EMAIL */}
          <div>
            <label
              htmlFor="email"
              className="block text-sm/6 font-medium text-gray-900"
            >
              Email 
            </label>
            <div className="mt-2">
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 
                  -outline-offset-1 outline-gray-300 placeholder:text-gray-400 
                  focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-600 sm:text-sm/6"
              />
            </div>
            {fieldErrors.email?.map((msg) => (
              <p key={msg} className="mt-2 text-sm text-red-600">
                {msg}
              </p>
            ))}
          </div>

          {/* PASSWORD */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-sm/6 font-medium text-gray-900"
              >
                Şifre
              </label>
            </div>
            <div className="mt-2">
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 
                  -outline-offset-1 outline-gray-300 placeholder:text-gray-400 
                  focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-600 sm:text-sm/6"
              />
            </div>
            {fieldErrors.password?.map((msg) => (
              <p key={msg} className="mt-2 text-sm text-red-600">
                {msg}
              </p>
            ))}
          </div>

          {/* SUBMIT */}
          <div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full justify-center rounded-md bg-indigo-600 px-3 py-1.5 
                text-sm/6 font-semibold text-white shadow-xs hover:bg-indigo-500 
                focus-visible:outline-2 focus-visible:outline-offset-2 
                focus-visible:outline-indigo-600 disabled:opacity-60"
            >
              {loading ? "Giriş Yapılıyor..." : "Giriş Yap"}
            </button>
          </div>
        </form>

        <p className="mt-10 text-center text-sm/6 text-gray-500">
          SurveyFlow Admin & User Panel
        </p>
      </div>
    </div>
  );
}
