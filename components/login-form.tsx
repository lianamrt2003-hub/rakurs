"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { roleLabel, useAuth } from "@/lib/auth";

export type AuthMode = "signin" | "signup";
type Props = { next: string; forced: "error" | "success" | null; mode: AuthMode };

// Вход и регистрация по почте и паролю (Supabase Auth). Поля проверяются в форме,
// ответ сервера показывается на языке интерфейса. Гость без регистрации тоже видит форму:
// так он может завести настоящий аккаунт.
export function LoginForm({ next, forced, mode }: Props) {
  const { status, profile, isAnonymous, signIn, signUp, signOut } = useAuth();
  const router = useRouter();
  const signup = mode === "signup";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string; repeat?: string }>({});
  const [serverError, setServerError] = useState<string | null>(
    forced === "error" ? "Неверная почта или пароль. Проверьте их и попробуйте снова." : null,
  );
  const [success, setSuccess] = useState(forced === "success");
  const [checkMail, setCheckMail] = useState(false);
  const [busy, setBusy] = useState(false);

  const otherMode = `/login?${signup ? "" : "mode=signup&"}next=${encodeURIComponent(next)}`;

  function validate() {
    const errs: { email?: string; password?: string; repeat?: string } = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = "Введите почту в виде name@example.com.";
    if (password.length < 6) errs.password = "Пароль: не короче 6 символов.";
    if (signup && repeat !== password) errs.repeat = "Пароли не совпадают.";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;
    setBusy(true);
    if (signup) {
      const res = await signUp(email.trim(), password);
      setBusy(false);
      if (res.error) {
        setServerError(res.error);
        return;
      }
      if (res.needsConfirm) {
        setCheckMail(true);
        return;
      }
    } else {
      const err = await signIn(email.trim(), password);
      setBusy(false);
      if (err) {
        setServerError(err);
        return;
      }
    }
    setSuccess(true);
    router.push(next);
  }

  if (checkMail) {
    return (
      <section aria-label="Подтвердите почту" className="max-w-md space-y-4">
        <p role="status" className="rounded-card bg-control p-3 text-body text-ink">
          Мы отправили письмо на {email.trim()}. Откройте его и нажмите на ссылку, чтобы подтвердить аккаунт.
        </p>
      </section>
    );
  }

  if (success) {
    return (
      <section aria-label="Вход выполнен" className="max-w-md space-y-4">
        <p role="status" className="rounded-card bg-control p-3 text-body text-ink">
          {signup ? "Аккаунт создан. Открываем страницу…" : "Вы вошли. Открываем страницу…"}
        </p>
        <Button asChild>
          <Link href={next}>Продолжить</Link>
        </Button>
      </section>
    );
  }

  if (!forced && status === "signed-in" && !isAnonymous) {
    return (
      <section aria-label="Вы уже вошли" className="max-w-md space-y-4">
        <p className="text-body text-ink">
          Вы вошли как {profile?.display_name}, {roleLabel(profile?.role)}.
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
    <div className="max-w-md space-y-6">
      {isAnonymous && !forced && (
        <p className="rounded-card bg-control p-3 text-caption text-secondary">
          Сейчас вы бронируете без регистрации: билеты хранятся только в этом браузере.
          {signup ? " Новый аккаунт начнётся с пустого списка билетов." : " После входа откроются билеты вашего аккаунта."}
        </p>
      )}
      <form noValidate onSubmit={onSubmit} className="space-y-4" aria-label={signup ? "Регистрация" : "Вход"}>
        <div className="space-y-2">
          <label htmlFor="email" className="text-caption text-secondary">Почта</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? "email-error" : undefined} />
          {fieldErrors.email && <p id="email-error" className="text-caption text-danger">{fieldErrors.email}</p>}
        </div>
        <div className="space-y-2">
          <label htmlFor="password" className="text-caption text-secondary">Пароль</label>
          <input id="password" type="password" autoComplete={signup ? "new-password" : "current-password"} value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? "password-error" : undefined} />
          {fieldErrors.password && <p id="password-error" className="text-caption text-danger">{fieldErrors.password}</p>}
        </div>
        {signup && (
          <div className="space-y-2">
            <label htmlFor="repeat" className="text-caption text-secondary">Повторите пароль</label>
            <input id="repeat" type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)}
              aria-invalid={Boolean(fieldErrors.repeat)} aria-describedby={fieldErrors.repeat ? "repeat-error" : undefined} />
            {fieldErrors.repeat && <p id="repeat-error" className="text-caption text-danger">{fieldErrors.repeat}</p>}
          </div>
        )}
        {serverError && <p role="alert" className="text-caption text-danger">{serverError}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? (signup ? "Создаём аккаунт…" : "Входим…") : signup ? "Зарегистрироваться" : "Войти"}
        </Button>
      </form>
      <p className="text-body text-secondary">
        {signup ? "Уже есть аккаунт? " : "Нет аккаунта? "}
        <Link href={otherMode} className="text-ink underline">
          {signup ? "Войти" : "Зарегистрироваться"}
        </Link>
      </p>
    </div>
  );
}
