// Схема зала «Ракурса» на моках: 8 рядов по 12 мест, 4 ценовые зоны, колонны у краёв.
// На КТ-3 места и брони переедут в базу.

export type Seat = {
  id: string;
  row: number;
  number: number;
  /** Цена билета, ₽ */
  price: number;
  taken: boolean;
  /** «Видно не всё»: колонна закрывает часть сцены */
  partial: boolean;
};

export const ROWS = 8;
export const SEATS_PER_ROW = 12;
/** Сервисный сбор из макета: 15 % от цены билета */
export const SERVICE_FEE_RATE = 0.15;

// Зоны из макета «2. Схема зала»: ряды 1–2 дороже всего, 7–8 дешевле.
export const ZONES = [
  { rows: [1, 2], price: 6000, label: "Ряды 1–2" },
  { rows: [3, 4], price: 4800, label: "Ряды 3–4" },
  { rows: [5, 6], price: 3000, label: "Ряды 5–6" },
  { rows: [7, 8], price: 1500, label: "Ряды 7–8" },
] as const;

/** Колонны стоят между 4 и 5 рядом у краёв зала, поэтому крайние места рядов 5–8 видят не всё */
export function isPartialView(row: number, number: number): boolean {
  return row >= 5 && (number === 1 || number === SEATS_PER_ROW);
}

// Простой детерминированный «хеш»: у каждого концерта своя, но всегда одинаковая занятость.
function isTakenMock(eventId: string, row: number, number: number): boolean {
  if (row === 3 && number === 7) return false; // место из макета всегда свободно для демонстрации
  let h = row * 31 + number * 17;
  for (const ch of eventId) h = (h * 33 + ch.charCodeAt(0)) % 1009;
  return h % 3 === 0;
}

export function getHall(eventId: string): Seat[] {
  const seats: Seat[] = [];
  for (const zone of ZONES) {
    for (const row of zone.rows) {
      for (let number = 1; number <= SEATS_PER_ROW; number++) {
        seats.push({
          id: `${row}-${number}`,
          row,
          number,
          price: zone.price,
          taken: isTakenMock(eventId, row, number),
          partial: isPartialView(row, number),
        });
      }
    }
  }
  return seats;
}

/** Билет, сбор 15 % и итого — как в карточке места в макете */
export function priceBreakdown(price: number) {
  const fee = Math.round(price * SERVICE_FEE_RATE);
  return { price, fee, total: price + fee };
}

/** 4800 → "4 800 ₽" (неразрывные пробелы) */
export function formatRub(rub: number): string {
  return `${String(rub).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ₽`;
}
