// Схема зала «Ракурса»: 8 рядов по 12 мест, 4 ценовые зоны, колонны у краёв.
// Сами места и занятость приходят из базы (таблица seats и функция taken_seats).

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

/** Сервисный сбор из макета: 15 % от цены билета */
export const SERVICE_FEE_RATE = 0.15;

// Зоны из макета «2. Схема зала». Цена зоны берётся из мест концерта.
export const ZONES = [
  { rows: [1, 2], label: "Ряды 1 и 2" },
  { rows: [3, 4], label: "Ряды 3 и 4" },
  { rows: [5, 6], label: "Ряды 5 и 6" },
  { rows: [7, 8], label: "Ряды 7 и 8" },
] as const;

/** Билет, сбор 15 % и итого — как в карточке места в макете */
export function priceBreakdown(price: number) {
  const fee = Math.round(price * SERVICE_FEE_RATE);
  return { price, fee, total: price + fee };
}

/** 4800 → "4 800 ₽" (неразрывные пробелы) */
export function formatRub(rub: number): string {
  return `${String(rub).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ₽`;
}
