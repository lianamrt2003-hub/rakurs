import { formatEventDate, formatPriceFrom, type EventItem } from "@/lib/events";

// Карточка одного концерта на афише. Стили — только токены из app/globals.css.
export function EventCard({ event }: { event: EventItem }) {
  return (
    <article className="rounded-card border border-line bg-surface p-4">
      <h2 className="text-body font-semibold text-ink">{event.title}</h2>
      <p className="mt-1 text-caption text-secondary">
        {formatEventDate(event.startsAt)}, {event.venue}
      </p>
      <p className="mt-3 text-body font-semibold text-ink">{formatPriceFrom(event.priceFrom)}</p>
    </article>
  );
}
