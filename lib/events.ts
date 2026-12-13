// Концерты пока записаны здесь (моки). На КТ-3 их заменит база Supabase.
export type EventItem = {
  id: string;
  title: string;
  venue: string;
  /** Время площадки (Москва) в формате ISO со смещением +03:00 */
  startsAt: string;
  /** Минимальная цена билета, ₽ */
  priceFrom: number;
  /** Короткое описание для экрана «Мероприятие» */
  description: string;
};

// Концерты из макета «Ракурс», кадр «0а. Афиша» на странице «Курсовая».
export const events: EventItem[] = [
  {
    id: "live-music-evening",
    title: "Вечер живой музыки",
    venue: "Концертный зал «Останкино»",
    startsAt: "2026-12-26T21:00:00+03:00",
    priceFrom: 1500,
    description: "Кавер-группа играет русские и зарубежные песни, которые все знают наизусть. Два часа без антракта.",
  },
  {
    id: "new-year-jazz",
    title: "Новогодний джаз",
    venue: "Московский дом музыки",
    startsAt: "2026-12-25T20:00:00+03:00",
    priceFrom: 2000,
    description: "Джазовый квинтет и праздничная программа: стандарты, новогодние песни и импровизации.",
  },
  {
    id: "film-music-orchestra",
    title: "Камерный оркестр. Музыка из кино",
    venue: "Концертный зал «Зарядье»",
    startsAt: "2026-12-24T19:30:00+03:00",
    priceFrom: 1800,
    description: "Камерный оркестр исполняет музыку из известных фильмов — от классики до саундтреков последних лет.",
  },
];

const WEEKDAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const MONTHS = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

/**
 * "2026-12-26T21:00:00+03:00" → "Сб, 26 декабря, 21:00".
 * Дата и время берутся прямо из строки, поэтому результат
 * не зависит от часового пояса сервера или браузера.
 */
export function formatEventDate(iso: string): string {
  const [date, time] = iso.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday}, ${day} ${MONTHS[month - 1]}, ${time.slice(0, 5)}`;
}

/** 1500 → "от 1 500 ₽" (с неразрывными пробелами, чтобы цена не переносилась) */
export function formatPriceFrom(rub: number): string {
  const digits = String(rub).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `от ${digits} ₽`;
}

/** Концерты по возрастанию даты: ближайший первым */
export function sortByDate(items: EventItem[]): EventItem[] {
  return [...items].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/** Концерт по id из адреса /events/<id>; undefined, если такого нет */
export function getEvent(id: string): EventItem | undefined {
  return events.find((event) => event.id === id);
}
