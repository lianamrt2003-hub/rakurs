"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { roleLabel, useAuth } from "@/lib/auth";

type Props = { next: string; forced: "error" | "success" | null };

// Вход по почте и паролю (Supabase Auth). Поля проверяются в форме,
// а ответ сервера показывается на языке интерфейса.
export function LoginForm({ next, forced }: Props) {
  const { status, profile, signIn, signOut } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(
    forced === "error" ? "Неверная почта или пароль. Проверьте их и попробуйте снова." : null,
  );
  const [success, setSuccess] = useState(forced === "success");
  const [busy, setBusy] = useState(false);

  function validate() {
    const errs: { email?: string; password?: string } = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = "Введите почту в виде name@example.com.";
    if (password.length < 6) errs.password = "Пароль — не короче 6 символов.";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;
    setBusy(true);
    const err = await signIn(email.trim(), password);
    setBusy(false);
    if (err) {
      setServerError(err);
      return;
    }
    setSuccess(true);
    router.push(next);
  }

  if (success) {
    return (
      <section aria-label="Вход выполнен" className="max-w-md space-y-4">
        <p role="status" className="rounded-card bg-control p-3 text-body text-ink">Вы вошли. Открываем страницу…</p>
        <Button asChild>
          <Link href={next}>Продолжить</Link>
        </Button>
      </section>
    );
  }

  if (!forced && status === "signed-in") {
    return (
      <section aria-label="Вы уже вошли" className="max-w-md space-y-4">
        <p className="text-body text-ink">
          Вы вошли как {profile?.display_name} · {roleLabel(profile?.role)}.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={next}>Продолжить</Link>
          </Button>
          <Button type="button" variant="ghost" onClick={() => void signOut()}>Выйти</Button>
        </div>
      </section>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="max-w-md space-y-4" aria-label="Вход">
      <div className="space-y-2">
        <label htmlFor="email" className="text-caption text-secondary">Почта</label>
        <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? "email-error" : undefined} />
        {fieldErrors.email && <p id="email-error" className="text-caption text-danger">{fieldErrors.email}</p>}
      </div>
      <div className="space-y-2">
        <label htmlFor="password" className="text-caption text-secondary">Пароль</label>
        <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? "password-error" : undefined} />
        {fieldErrors.password && <p id="password-error" className="text-caption text-danger">{fieldErrors.password}</p>}
      </div>
      {serverError && <p role="alert" className="text-caption text-danger">{serverError}</p>}
      <Button type="submit" className="w-full" disabled={busy}>{busy ? "Входим…" : "Войти"}</Button>
    </form>
  );
}
