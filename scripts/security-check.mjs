// Проверка доступа в обход интерфейса: прямые запросы к REST API Supabase
// без входа, с токеном зрителя А, зрителя Б и организатора.
// Запуск: node --env-file=.env.local scripts/security-check.mjs
// Пароли тестовых аккаунтов берутся из .env.local (он в .gitignore), в отчёт не попадают;
// токены в отчёте заменены на <TOKEN_A>, <TOKEN_B>, <TOKEN_ORG>.
import { writeFileSync } from "node:fs";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const accounts = {
  A: [process.env.SECURITY_A_EMAIL, process.env.SECURITY_A_PASSWORD],
  B: [process.env.SECURITY_B_EMAIL, process.env.SECURITY_B_PASSWORD],
  ORG: [process.env.SECURITY_ORG_EMAIL, process.env.SECURITY_ORG_PASSWORD],
};
if (!URL_ || !KEY || Object.values(accounts).some(([e, p]) => !e || !p)) {
  console.error("Заполните в .env.local NEXT_PUBLIC_SUPABASE_* и SECURITY_A/B/ORG_EMAIL/PASSWORD");
  process.exit(1);
}

const EVENT = "live-music-evening";
const tokens = {};
const lines = [];
const short = (s) => (s.length > 400 ? s.slice(0, 400) + "…" : s);

async function login(who) {
  const [email, password] = accounts[who];
  const r = await fetch(`${URL_}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await r.json();
  if (!r.ok) throw new Error(`Не удалось войти как ${who}: ${r.status} ${body.error_description ?? body.msg ?? ""}`);
  tokens[who] = { token: body.access_token, id: body.user.id };
}

async function call(title, who, method, path, body, expect) {
  const headers = { apikey: KEY, "Content-Type": "application/json", Prefer: "return=representation" };
  if (who !== "anon") headers.Authorization = `Bearer ${tokens[who].token}`;
  const r = await fetch(`${URL_}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  const tokenLabel = who === "anon" ? "без входа" : `Authorization: Bearer <TOKEN_${who}>`;
  lines.push(
    `### ${lines.filter((l) => l.startsWith("### ")).length + 1}. ${title}`,
    "",
    "```http",
    `${method} ${path}`,
    `apikey: <PUBLISHABLE_KEY>`,
    ...(who === "anon" ? [] : [`Authorization: Bearer <TOKEN_${who}>`]),
    ...(body ? ["", JSON.stringify(body)] : []),
    "```",
    "",
    `Кто: ${tokenLabel}. Ожидали: ${expect}.`,
    "",
    "Ответ:",
    "",
    "```json",
    `HTTP ${r.status}`,
    short(typeof data === "string" ? data : JSON.stringify(data)),
    "```",
    "",
  );
  return { status: r.status, data };
}

const anonSeats = async () => {
  const r = await fetch(`${URL_}/rest/v1/seats?select=id,seat_row,seat_number&event_id=eq.${EVENT}&seat_row=eq.8&order=seat_number`, { headers: { apikey: KEY } });
  const seats = await r.json();
  const t = await fetch(`${URL_}/rest/v1/rpc/taken_seats`, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_event_id: EVENT }) });
  const taken = new Set((await t.json()).map((v) => (typeof v === "string" ? v : Object.values(v)[0])));
  return seats.filter((s) => !taken.has(s.id));
};

await login("A");
await login("B");
await login("ORG");
const free = await anonSeats();
if (free.length < 6) throw new Error("В 8 ряду мало свободных мест — отмените лишние брони");
const [s1, s2, s3, s4, s5] = free;

lines.push(
  "## Запросы в обход интерфейса",
  "",
  `Дата прогона: ${new Date().toISOString()}. Концерт: \`${EVENT}\`. Скрипт: \`scripts/security-check.mjs\`.`,
  "",
);

await call("Без входа: чтение броней", "anon", "GET", "/rest/v1/bookings?select=*", null, "отказ — роли anon доступ к bookings не выдан");
await call("Без входа: афиша (справочные данные открыты)", "anon", "GET", "/rest/v1/events?select=id,title&order=starts_at", null, "200 и список концертов");
const created = await call("Зритель А бронирует место", "A", "POST", "/rest/v1/bookings", { seat_id: s1.id }, "201 и новая бронь с user_id А");
const bookingA = Array.isArray(created.data) ? created.data[0]?.id : undefined;
await call("Зритель Б читает брони (А уже забронировал)", "B", "GET", "/rest/v1/bookings?select=*", null, "200 и [] — чужие брони не видны");
await call("Зритель Б читает бронь А по id", "B", "GET", `/rest/v1/bookings?select=*&id=eq.${bookingA}`, null, "200 и []");
await call("Зритель Б меняет бронь А (PATCH)", "B", "PATCH", `/rest/v1/bookings?id=eq.${bookingA}`, { seat_id: s2.id }, "200 и [] — ни одна строка не изменена");
await call("Зритель Б удаляет бронь А (DELETE)", "B", "DELETE", `/rest/v1/bookings?id=eq.${bookingA}`, null, "200 и [] — ничего не удалено");
await call("Зритель Б создаёт бронь на имя А (подмена user_id)", "B", "POST", "/rest/v1/bookings", { seat_id: s2.id, user_id: tokens.A.id }, "отказ 42501 — колонку user_id передавать нельзя");
await call("Зритель Б бронирует место, уже занятое А", "B", "POST", "/rest/v1/bookings", { seat_id: s1.id }, "отказ 23505 — одно место, одна бронь");
await call("Зритель Б назначает себе роль организатора", "B", "PATCH", `/rest/v1/profiles?id=eq.${tokens.B.id}`, { role: "organizer" }, "отказ 42501 permission denied for table profiles");
await call("Зритель Б читает профили", "B", "GET", "/rest/v1/profiles?select=id,role", null, "200 и только своя строка");
await call("Зритель Б добавляет концерт", "B", "POST", "/rest/v1/events", { title: "Взлом", venue: "—", starts_at: "2027-01-10T19:00:00+03:00", price_from: 1000 }, "отказ — политика RLS пускает только организатора");

await call("Зритель А: вторая бронь на тот же концерт", "A", "POST", "/rest/v1/bookings", { seat_id: s2.id }, "201");
await call("Зритель А: третья бронь", "A", "POST", "/rest/v1/bookings", { seat_id: s3.id }, "201");
await call("Зритель А: четвёртая бронь в обход интерфейса", "A", "POST", "/rest/v1/bookings", { seat_id: s4.id }, "отказ LIMIT_3 — триггер в базе");
await call("Зритель А переносит бронь на другой концерт", "A", "PATCH", `/rest/v1/bookings?id=eq.${bookingA}`, { seat_id: (await (await fetch(`${URL_}/rest/v1/seats?select=id&event_id=eq.new-year-jazz&seat_row=eq.8&seat_number=eq.6`, { headers: { apikey: KEY } })).json())[0].id }, "отказ OTHER_EVENT — триггер в базе");
await call("Организатор читает все брони", "ORG", "GET", `/rest/v1/bookings?select=id,user_id,seat_id,event_id,created_at&event_id=eq.${EVENT}`, null, "200 и брони А — только id, без почты и имён");
await call("Организатор не видит чужие профили", "ORG", "GET", "/rest/v1/profiles?select=id,role", null, "200 и только своя строка");

// Уборка: зритель А отменяет брони, созданные скриптом.
const mine = await fetch(`${URL_}/rest/v1/bookings?select=id&seat_id=in.(${[s1, s2, s3, s4, s5].map((s) => s.id).join(",")})`, {
  headers: { apikey: KEY, Authorization: `Bearer ${tokens.A.token}` },
}).then((r) => r.json());
for (const b of mine) {
  await fetch(`${URL_}/rest/v1/bookings?id=eq.${b.id}`, { method: "DELETE", headers: { apikey: KEY, Authorization: `Bearer ${tokens.A.token}` } });
}

let out = lines.join("\n");
for (const [who, t] of Object.entries(tokens)) out = out.replaceAll(t.token, `<TOKEN_${who}>`);
out = out.replaceAll(KEY, "<PUBLISHABLE_KEY>");
writeFileSync("docs/security-requests.md", out + "\n", "utf8");
console.log(`Готово: ${lines.filter((l) => l.startsWith("### ")).length} запросов записаны в docs/security-requests.md`);
