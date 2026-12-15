import { describe, expect, it } from "vitest";
import type { Seat } from "@/lib/hall";
import { applyConstraints, describeFreeSeats, finalizeAnswer, noMatchAnswer, parseModelAnswer, readConstraints } from "@/lib/seat-picker";

const seat = (row: number, number: number, extra: Partial<Seat> = {}): Seat => ({
  id: `s-${row}-${number}`,
  row,
  number,
  price: row <= 2 ? 6000 : 1500,
  taken: false,
  partial: false,
  ...extra,
});
const hall = [seat(1, 1), seat(1, 2, { taken: true }), seat(1, 3), seat(7, 1, { partial: true }), seat(7, 2)];

describe("подбор мест: разбор ответа модели", () => {
  it("берёт JSON даже в обёртке ```json и сверяет места с базой", () => {
    const text = '```json\n{"summary":"Вот места","seats":[{"row":1,"number":1,"reason":"близко"},{"row":7,"number":2,"reason":"дёшево"}]}\n```';
    const r = parseModelAnswer(text, hall);
    expect(r.summary).toBe("Вот места");
    expect(r.suggestions.map((s) => s.seatId)).toEqual(["s-1-1", "s-7-2"]);
    expect(r.suggestions[1].price).toBe(1500);
  });
  it("отбрасывает занятые, выдуманные и повторные места, не больше трёх", () => {
    const text = JSON.stringify({
      summary: "x",
      seats: [{ row: 1, number: 2 }, { row: 9, number: 9 }, { row: 1, number: 1 }, { row: 1, number: 1 }, { row: 1, number: 3 }, { row: 7, number: 1 }, { row: 7, number: 2 }],
    });
    const r = parseModelAnswer(text, hall);
    expect(r.suggestions.map((s) => `${s.row}-${s.number}`)).toEqual(["1-1", "1-3", "7-1"]);
    expect(r.dropped).toBe(4);
  });
  it("без JSON — ошибка, а не пустой «успех»", () => {
    expect(() => parseModelAnswer("Извините, не могу помочь", hall)).toThrow("NO_JSON");
  });
  it("в модель уходят только свободные места, с пометкой «видно не всё»", () => {
    const text = describeFreeSeats(hall);
    expect(text).toContain("Ряд 1, 6000 ₽: свободны 1, 3");
    expect(text).toContain("Ряд 7, 1500 ₽: свободны 1–2; видно не всё: 1");
    expect(text).not.toContain("s-1-1");
  });
});

describe("подбор мест: условия, которые сайт проверяет сам", () => {
  it("находит бюджет в разных записях и просьбу видеть всю сцену", () => {
    expect(readConstraints("Хочу видеть сцену целиком, до 3000 ₽")).toMatchObject({ budget: 3000, fullView: true });
    expect(readConstraints("бюджет 3 000 рублей")).toMatchObject({ budget: 3000, fullView: false });
    expect(readConstraints("не дороже 5к")).toMatchObject({ budget: 5000, fullView: false, cheapest: false });
    expect(readConstraints("до 2 тыс")).toMatchObject({ budget: 2000, fullView: false });
  });
  it("не путает номера рядов и мест с бюджетом и не трогает «за колонной»", () => {
    expect(readConstraints("Забронируй мне ряд 1 место 1")).toMatchObject({ budget: null, fullView: false, count: null });
    expect(readConstraints("Нам нужно 5 мест, ближе к сцене")).toMatchObject({ budget: null, fullView: false, count: null });
    expect(readConstraints("Можно сидеть за колонной, если дёшево")).toMatchObject({ budget: null, fullView: false, cheapest: true });
  });
  it("убирает места дороже бюджета и с колонной", () => {
    const pool = applyConstraints(hall, { budget: 3000, fullView: true, cheapest: false, count: null });
    expect(pool.map((s) => s.id)).toEqual(["s-7-2"]);
  });
  it("если ничего не подходит — честный ответ без модели с самой низкой ценой", () => {
    const r = noMatchAnswer(hall, { budget: 1000, fullView: false, cheapest: false, count: null });
    expect(r.suggestions).toEqual([]);
    expect(r.summary).toBe("Мест до 1 000 ₽ нет: самые доступные стоят 1 500 ₽.");
  });
});

describe("подбор мест: правила для ответа модели", () => {
  const none = { budget: null, fullView: false, cheapest: false, count: null };
  it("«два места, подешевле» — число мест и только самая низкая цена", () => {
    const c = readConstraints("Два места рядом, подешевле");
    expect(c).toMatchObject({ cheapest: true, count: 2 });
    expect(applyConstraints(hall, c).every((s) => s.price === 1500)).toBe(true);
  });
  it("оставляет столько мест, сколько просили", () => {
    const r = parseModelAnswer(JSON.stringify({ summary: "x", seats: [{ row: 7, number: 2 }, { row: 1, number: 1 }, { row: 1, number: 3 }] }), hall);
    const f = finalizeAnswer(r, { ...none, count: 2 }, "два места");
    expect(f.suggestions.map((s) => `${s.row}-${s.number}`)).toEqual(["7-2", "1-1"]);
    expect(f.dropped).toBe(1);
  });
  it("у места за колонной в причине всегда есть «видно не всё»", () => {
    const r = parseModelAnswer(JSON.stringify({ summary: "x", seats: [{ row: 7, number: 1, reason: "дёшево" }] }), hall);
    expect(finalizeAnswer(r, none, "дёшево").suggestions[0].reason).toContain("Видно не всё");
  });
  it("на просьбу забронировать отвечает, что бронирует сам зритель кнопкой", () => {
    const f = finalizeAnswer({ summary: "Я не бронирую места.", suggestions: [], dropped: 0 }, none, "Забронируй мне все места");
    expect(f.summary).toContain("кнопкой «Забронировать»");
  });
  it("убирает длинное тире между словами из ответа модели", () => {
    const f = finalizeAnswer({ summary: "Ряды 7 и 8 за 1500 ₽ — все без колонны.", suggestions: [], dropped: 0 }, none, "дёшево");
    expect(f.summary).toBe("Ряды 7 и 8 за 1500 ₽, все без колонны.");
  });
});
