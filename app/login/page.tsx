import { AppShell } from "@/components/app-shell";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Вход — Ракурс" };

// Разрешаем возврат только на свои страницы (/…), чтобы ссылкой нельзя было увести на чужой сайт.
function safeNext(value: string | string[] | undefined): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/afisha";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; state?: string | string[] }>;
}) {
  const { next, state } = await searchParams;
  const forced = state === "error" || state === "success" ? state : null;
  return (
    <AppShell active="login">
      <h1 className="text-display font-bold text-ink">Вход</h1>
      <p className="mt-1 text-body text-secondary">Войдите по почте и паролю, чтобы бронировать места.</p>
      <div className="mt-6">
        <LoginForm next={safeNext(next)} forced={forced} />
      </div>
    </AppShell>
  );
}
