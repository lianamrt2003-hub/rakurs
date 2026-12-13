// Билеты (брони) зрителя на моках, как в кадре «6. Мои билеты». На КТ-3 их заменит таблица броней в базе.
export type Ticket = {
  id: string;
  eventId: string;
  title: string;
  venue: string;
  /** Время площадки (Москва), ISO со смещением +03:00 */
  startsAt: string;
  row: number;
  number: number;
};

export const tickets: Ticket[] = [
  {
    id: "t1",
    eventId: "live-music-evening",
    title: "Вечер живой музыки",
    venue: "Концертный зал «Останкино»",
    startsAt: "2026-12-26T21:00:00+03:00",
    row: 8,
    number: 12,
  },
  {
    id: "t2",
    eventId: "new-year-jazz",
    title: "Новогодний джаз",
    venue: "Московский дом музыки",
    startsAt: "2026-12-25T20:00:00+03:00",
    row: 3,
    number: 7,
  },
  {
    id: "t3",
    eventId: "autumn-rock",
    title: "Осенний рок-вечер",
    venue: "Концертный зал «Зарядье»",
    startsAt: "2026-11-14T19:00:00+03:00",
    row: 5,
    number: 4,
  },
];

export type TicketTab = "upcoming" | "past";

export function parseTab(value: string | string[] | undefined): TicketTab {
  return value === "past" ? "past" : "upcoming";
}

/** Предстоящие — по возрастанию даты, прошедшие — сначала самые недавние */
export function ticketsFor(tab: TicketTab, now: Date = new Date()): Ticket[] {
  const isPast = (t: Ticket) => new Date(t.startsAt).getTime() < now.getTime();
  const list = tickets.filter((t) => (tab === "past" ? isPast(t) : !isPast(t)));
  return list.sort((a, b) =>
    tab === "past" ? b.startsAt.localeCompare(a.startsAt) : a.startsAt.localeCompare(b.startsAt),
  );
}
