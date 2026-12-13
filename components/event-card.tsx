import Link from "next/link";
import { formatEventDate, formatPriceFrom, type EventItem } from "@/lib/events";

// Карточка одного концерта на афише; ведёт на экран «Мероприятие». Стили — только токены.
export function EventCard({ event }: { event: EventItem }) {
  return (
    <Link href={`/events/${event.id}`} className="block rounded-card">
      <article className="rounded-card border border-line bg-surface p-4 transition-colors hover:border-line-control">
        <h2 className="text-body font-semibold text-ink">{event.title}</h2>
        <p className="mt-1 text-caption text-secondary">
          {formatEventDate(event.startsAt)}, {event.venue}
        </p>
        <p className="mt-3 text-body font-semibold text-ink">{formatPriceFrom(event.priceFrom)}</p>
      </article>
    </Link>
  );
}
