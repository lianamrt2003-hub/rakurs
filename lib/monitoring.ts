// Мониторинг ошибок: GlitchTip (сервер, совместимый с Sentry; сам Sentry из России отвечает 403).
// DSN — публичный адрес приёма событий, он и так виден в браузере; секретом не является.
// В события не кладём почту, имена и пароли — только тип ошибки и код ответа базы.
import * as Sentry from "@sentry/nextjs";

export const GLITCHTIP_DSN = "https://5758be14da8b4678bf5c928122f4f8ea@app.glitchtip.com/30547";

type Area = "load" | "booking" | "llm";
type DbError = { code?: string; message?: string } | null | undefined;

// Отказы, которые база выдаёт по правилам продукта: лимит, место заняли, концерт прошёл.
// Это не поломка кода, но их полезно видеть — поэтому уровень warning, а не error.
const EXPECTED = /LIMIT_3|EVENT_PAST|OTHER_EVENT|NOT_FOUND|SEAT_NOT_FOUND/;

export function reportError(err: unknown, area: Area, context: Record<string, string | number | null> = {}) {
  const e = err as DbError;
  const code = e?.code ?? "none";
  const expected = code === "23505" || EXPECTED.test(e?.message ?? "");
  const error = err instanceof Error ? err : new Error(`${area}: ${code} ${e?.message ?? String(err)}`.trim());
  Sentry.captureException(error, {
    level: expected ? "warning" : "error",
    tags: { area, code, expected: String(expected) },
    extra: context,
  });
}
