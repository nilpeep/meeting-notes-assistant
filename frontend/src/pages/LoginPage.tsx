import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Card } from "../components/ui/Card";
import { useTheme } from "../theme/ThemeProvider";

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login({ email, password });
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(
        err?.response?.data?.detail || "Giriş yapılırken bir hata oluştu."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background-light px-4 text-text-light dark:bg-background-dark dark:text-text-dark">
      <button
        onClick={toggleTheme}
        className="absolute right-4 top-4 text-xs text-neutral-600 dark:text-neutral-300"
      >
        {theme === "light" ? "☾ Koyu tema" : "☀︎ Açık tema"}
      </button>

      <div className="max-w-md flex-1">
        <Card>
          <div className="mb-6 space-y-1">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-2xl border border-border-light text-xs font-semibold dark:border-border-dark">
              MN
            </div>
            <h1 className="text-xl font-semibold tracking-tight">
              Hoş geldin 👋
            </h1>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              Toplantılarını kaydet, otomatik transkript ve özetlerle daha
              düzenli çalış.
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <Input
              label="E-posta"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Şifre"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && <p className="text-xs text-red-500">{error}</p>}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Giriş yapılıyor..." : "Giriş yap"}
            </Button>
          </form>

          <p className="mt-4 text-xs text-neutral-600 dark:text-neutral-400">
            Hesabın yok mu?{" "}
            <Link
              to="/register"
              className="font-medium underline underline-offset-4"
            >
              Kayıt ol
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
};
