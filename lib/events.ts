// Концерт в виде, удобном экранам. Данные приходят из таблицы events (lib/data.ts).
export type EventItem = {
  id: string;
  title: string;
  venue: string;
  /** Время площадки в формате ISO; показываем по Москве */
  startsAt: string;
  /** Минимальная цена билета, ₽ */
  priceFrom: number;
  /** Короткое описание для экрана «Мероприятие» */
  description: string;
};

const WEEKDAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const MONTHS = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

/**
 * Любая ISO-дата → «Сб, 26 декабря, 21:00» по московскому времени (UTC+3, без перехода
 * на летнее время). Считаем вручную: так результат не зависит от часового пояса
 * сервера или браузера (см. откат в DECISIONS.md).
 */
export function formatEventDate(iso: string): string {
  const moscow = new Date(new Date(iso).getTime() + 3 * 60 * 60 * 1000);
  const day = moscow.getUTCDate();
  const hh = String(moscow.getUTCHours()).padStart(2, "0");
  const mm = String(moscow.getUTCMinutes()).padStart(2, "0");
  return `${WEEKDAYS[moscow.getUTCDay()]}, ${day} ${MONTHS[moscow.getUTCMonth()]}, ${hh}:${mm}`;
}

/** 1500 → "от 1 500 ₽" (с неразрывными пробелами, чтобы цена не переносилась) */
export function formatPriceFrom(rub: number): string {
  const digits = String(rub).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `от ${digits} ₽`;
}
