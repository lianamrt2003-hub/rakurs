import Link from "next/link";
import { formatEventDate } from "@/lib/events";
import type { Ticket } from "@/lib/tickets";

// Карточка билета (ticket-list-item из UI-кита). Предстоящий билет ведёт на экран концерта.
export function TicketCard({ ticket, past }: { ticket: Ticket; past: boolean }) {
  const card = (
    <article className="rounded-card border border-line bg-ticket p-4 transition-colors hover:border-line-control">
      <h2 className="text-body font-semibold text-ink">{ticket.title}</h2>
      <p className="mt-1 text-caption text-secondary">
        {formatEventDate(ticket.startsAt)}, {ticket.venue}
      </p>
      <p className="mt-3 inline-flex rounded-tag bg-control px-3 py-1 text-caption text-ink">
        Ряд {ticket.row}, место {ticket.number}
      </p>
      {past && <p className="mt-2 text-small text-secondary">Концерт прошёл</p>}
    </article>
  );
  if (past) return card;
  return (
    <Link href={`/events/${ticket.eventId}`} className="block rounded-card">
      {card}
    </Link>
  );
}
