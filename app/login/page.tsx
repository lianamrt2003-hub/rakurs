import { AppShell } from "@/components/app-shell";
import { LoginForm, type AuthMode } from "@/components/login-form";

export const metadata = { title: "Вход — Ракурс" };

// Разрешаем возврат только на свои страницы (/…), чтобы ссылкой нельзя было увести на чужой сайт.
function safeNext(value: string | string[] | undefined): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/afisha";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; state?: string | string[]; mode?: string | string[] }>;
}) {
  const { next, state, mode } = await searchParams;
  const forced = state === "error" || state === "success" ? state : null;
  const authMode: AuthMode = mode === "signup" ? "signup" : "signin";
  return (
    <AppShell active="login">
      <h1 className="text-display font-bold text-ink">{authMode === "signup" ? "Регистрация" : "Вход"}</h1>
      <p className="mt-1 text-body text-secondary">
        {authMode === "signup"
          ? "Аккаунт нужен, чтобы билеты не потерялись и открывались с любого устройства."
          : "Войдите по почте и паролю, чтобы видеть свои билеты на любом устройстве."}
      </p>
      <div className="mt-6">
        <LoginForm next={safeNext(next)} forced={forced} mode={authMode} />
      </div>
    </AppShell>
  );
}
