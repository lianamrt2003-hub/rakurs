// Серверный маршрут подбора мест. Ключ GigaChat (GIGACHAT_API_KEY) живёт только здесь, на сервере,
// и никогда не попадает в браузер. Модель только предлагает места — бронирует зритель сам.
import { createClient } from "@supabase/supabase-js";
import type { Seat } from "@/lib/hall";
import {
  MAX_REQUEST_LENGTH,
  applyConstraints,
  buildMessages,
  finalizeAnswer,
  fixtureAnswer,
  noMatchAnswer,
  parseModelAnswer,
  PROMPT_VERSION,
  readConstraints,
} from "@/lib/seat-picker";

export const runtime = "nodejs";

const API_URL = "https://api.aistudio.giga.chat/v1/chat/completions";
const TIMEOUT_MS = 15000;

function fail(status: number, error: "bad_request" | "not_found" | "unavailable" | "timeout" | "rate_limit" | "model_error") {
  return Response.json({ error }, { status });
}

async function loadHall(eventId: string): Promise<{ title: string; seats: Seat[] } | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_ENV_MISSING");
  // Публичный ключ и права гостя: сервер видит ровно то же, что схема зала в браузере
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: event, error: eventError } = await sb.from("events").select("title").eq("id", eventId).maybeSingle();
  if (eventError) throw eventError;
  if (!event) return null;
  const [seatsRes, takenRes] = await Promise.all([
    sb.from("seats").select("id, seat_row, seat_number, price, partial").eq("event_id", eventId),
    sb.rpc("taken_seats", { p_event_id: eventId }),
  ]);
  if (seatsRes.error) throw seatsRes.error;
  if (takenRes.error) throw takenRes.error;
  const taken = new Set(
    ((takenRes.data ?? []) as unknown[]).map((v) => (typeof v === "string" ? v : String(Object.values(v as Record<string, unknown>)[0]))),
  );
  const seats = (seatsRes.data as { id: string; seat_row: number; seat_number: number; price: number; partial: boolean }[]).map((s) => ({
    id: s.id,
    row: s.seat_row,
    number: s.seat_number,
    price: s.price,
    partial: s.partial,
    taken: taken.has(s.id),
  }));
  return { title: (event as { title: string }).title, seats };
}

export async function POST(req: Request) {
  let body: { eventId?: unknown; request?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, "bad_request");
  }
  const eventId = typeof body.eventId === "string" ? body.eventId.trim() : "";
  const request = typeof body.request === "string" ? body.request.trim() : "";
  if (!eventId || eventId.length > 100 || request.length < 3 || request.length > MAX_REQUEST_LENGTH) return fail(400, "bad_request");

  let hall: Awaited<ReturnType<typeof loadHall>>;
  try {
    hall = await loadHall(eventId);
  } catch {
    return fail(503, "unavailable");
  }
  if (!hall) return fail(404, "not_found");

  if (process.env.LLM_MODE === "fixture") return Response.json({ ...fixtureAnswer(hall.seats), model: "fixture", prompt: PROMPT_VERSION });

  // Бюджет и «сцена целиком» сайт проверяет сам: модель видит только подходящие места
  const constraints = readConstraints(request);
  const pool = applyConstraints(hall.seats, constraints);
  if (!pool.some((s) => !s.taken)) return Response.json({ ...noMatchAnswer(hall.seats, constraints), model: "rules", prompt: PROMPT_VERSION });

  const apiKey = process.env.GIGACHAT_API_KEY;
  if (!apiKey) return fail(503, "unavailable");
  const model = process.env.GIGACHAT_MODEL || "GigaChat-4-37B-A4B";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages: buildMessages(hall.title, pool, request, constraints) }),
      signal: controller.signal,
    });
    if (res.status === 429) return fail(429, "rate_limit");
    if (!res.ok) {
      console.error("seat-picker: model HTTP", res.status, (await res.text()).slice(0, 300));
      return fail(502, "model_error");
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content ?? "";
    try {
      return Response.json({ ...finalizeAnswer(parseModelAnswer(text, pool), constraints, request), model, prompt: PROMPT_VERSION });
    } catch {
      console.error("seat-picker: unparsable answer", text.slice(0, 300));
      return fail(502, "model_error");
    }
  } catch (e) {
    if ((e as { name?: string }).name === "AbortError") return fail(504, "timeout");
    console.error("seat-picker: request failed", (e as Error).message, (e as { cause?: unknown }).cause);
    return fail(502, "model_error");
  } finally {
    clearTimeout(timer);
  }
}
