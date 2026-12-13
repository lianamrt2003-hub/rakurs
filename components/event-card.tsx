import { formatEventDate, formatPriceFrom, type EventItem } from "@/lib/events";

// Карточка одного концерта на афише. Стили — только токены из app/globals.css.
export function EventCard({ event }: { event: EventItem }) {
  return (
    <article className="rounded-card border border-line bg-surface p-6 shadow-card">
      <h2 className="text-title font-semibold">{event.title}</h2>
      <p className="mt-2 text-caption text-secondary">
        {formatEventDate(event.startsAt)}, {event.venue}
      </p>
      <p className="mt-4 text-body font-semibold">{formatPriceFrom(event.priceFrom)}</p>
    </article>
  );
}
