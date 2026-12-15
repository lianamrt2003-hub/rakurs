"use client";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { formatRub } from "@/lib/hall";
import { reportError } from "@/lib/monitoring";
import { MAX_REQUEST_LENGTH, type PickResult } from "@/lib/seat-picker";

export type LlmState = "loading" | "error" | "timeout" | "empty";
type Status = "idle" | LlmState | "success";

const EXAMPLES = ["Хочу видеть сцену целиком, до 3000 ₽", "Два места рядом, подешевле", "Самые лучшие места, цена не важна"];
const CLIENT_TIMEOUT_MS = 20000;

const ERROR_TEXT: Record<string, string> = {
  timeout: "ИИ не успел ответить за 15 секунд.",
  rate_limit: "Слишком много запросов подряд. Подождите минуту и попробуйте снова.",
  not_found: "Концерт не найден. Обновите страницу.",
  bad_request: "Опишите пожелание словами: от 3 до 300 символов.",
};

// Подбор мест словами: ИИ (GigaChat) советует 1–3 свободных места, бронирует зритель сам.
// Если ИИ не ответил, всегда остаётся ручной путь — схема зала ниже.
// forced — демонстрационное состояние из адреса: ?llm=loading|error|timeout|empty
export function SeatPicker({ eventId, forced, onPick }: { eventId: string; forced: LlmState | null; onPick: (seatId: string) => void }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>(forced ?? "idle");
  const [errorText, setErrorText] = useState(forced === "timeout" ? ERROR_TEXT.timeout : "Подбор сейчас не работает.");
  const [result, setResult] = useState<PickResult | null>(
    forced === "empty" ? { summary: "Под эти условия свободных мест нет: самый дешёвый билет стоит 1 500 ₽.", suggestions: [], dropped: 0 } : null,
  );

  async function ask(request: string) {
    const value = request.trim();
    if (value.length < 3) {
      setStatus("error");
      setErrorText(ERROR_TEXT.bad_request);
      return;
    }
    setStatus("loading");
    setResult(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
    try {
      const res = await fetch("/api/seat-picker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, request: value }),
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => ({}))) as Partial<PickResult> & { error?: string };
      if (!res.ok) {
        reportError({ code: String(res.status), message: `LLM_${data.error ?? "unknown"}` }, "llm", { eventId });
        setErrorText(ERROR_TEXT[data.error ?? ""] ?? "Подбор сейчас не работает.");
        setStatus(data.error === "timeout" ? "timeout" : "error");
        return;
      }
      const picked: PickResult = { summary: data.summary ?? "", suggestions: data.suggestions ?? [], dropped: data.dropped ?? 0 };
      setResult(picked);
      setStatus(picked.suggestions.length ? "success" : "empty");
    } catch (e) {
      const aborted = (e as { name?: string }).name === "AbortError";
      reportError(e, "llm", { eventId, aborted: aborted ? 1 : 0 });
      setErrorText(aborted ? ERROR_TEXT.timeout : "Нет связи с сервером. Проверьте интернет.");
      setStatus(aborted ? "timeout" : "error");
    } finally {
      clearTimeout(timer);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void ask(text);
  }

  return (
    <section aria-label="Подбор мест словами" className="mb-6 rounded-panel bg-surface p-4">
      <h2 className="text-title font-bold text-ink">Подобрать место словами</h2>
      <p className="mt-1 text-caption text-secondary">Опишите, что важно, и ИИ предложит до 3 свободных мест. Бронируете вы сами.</p>
      <form onSubmit={onSubmit} className="mt-3 space-y-3">
        <label htmlFor="seat-request" className="sr-only">Пожелание к месту</label>
        <textarea
          id="seat-request"
          rows={2}
          maxLength={MAX_REQUEST_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Например: хочу видеть сцену целиком, бюджет до 3000"
          className="w-full rounded-control border border-line-control bg-control p-3 text-body text-ink"
        />
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" onClick={() => setText(ex)}
              className="min-h-11 rounded-chip border border-line px-3 text-caption text-secondary hover:text-ink">
              {ex}
            </button>
          ))}
        </div>
        <Button type="submit" disabled={status === "loading"} className="w-full sm:w-auto">
          {status === "loading" ? "Подбираем…" : "Подобрать места"}
        </Button>
      </form>

      <div aria-live="polite" className="mt-4">
        {status === "loading" && (
          <p role="status" className="text-body text-secondary">Подбираем места… Обычно это занимает до 10 секунд.</p>
        )}
        {(status === "error" || status === "timeout") && (
          <div role="alert" className="space-y-3">
            <p className="text-body text-danger">{errorText}</p>
            <p className="text-caption text-secondary">Выберите место на схеме ниже, это работает всегда.</p>
            {text.trim().length >= 3 && (
              <Button type="button" variant="outline" size="sm" onClick={() => void ask(text)}>Попробовать ещё раз</Button>
            )}
          </div>
        )}
        {status === "empty" && result && (
          <div className="space-y-2">
            <p className="text-body text-ink">{result.summary || "Подходящих свободных мест не нашлось."}</p>
            <p className="text-caption text-secondary">Попробуйте смягчить условия или выберите место на схеме ниже.</p>
          </div>
        )}
        {status === "success" && result && (
          <div className="space-y-3">
            {result.summary && <p className="text-body text-ink">{result.summary}</p>}
            <ul aria-label="Предложенные места" className="grid gap-3 sm:grid-cols-3">
              {result.suggestions.map((s) => (
                <li key={s.seatId} className="rounded-card border border-line bg-ticket p-3">
                  <p className="text-body font-semibold text-ink">Ряд {s.row}, место {s.number}</p>
                  <p className="text-caption text-secondary">
                    {formatRub(s.price)}
                    {s.partial ? ", видно не всё" : ""}
                  </p>
                  <p className="mt-2 text-caption text-ink">{s.reason}</p>
                  <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => onPick(s.seatId)}>
                    Показать на схеме
                  </Button>
                </li>
              ))}
            </ul>
            <p className="text-small text-secondary">ИИ только советует и может ошибаться. Проверьте вид с места перед бронью.</p>
          </div>
        )}
      </div>
    </section>
  );
}
