import Link from "next/link";
import type { ReactNode } from "react";
import { formatEventDate } from "@/lib/events";
import type { BookingView } from "@/lib/data";

// Карточка билета (ticket-list-item из UI-кита). Название ведёт на экран концерта,
// а действия (сменить место, отменить) экран передаёт через children.
export function TicketCard({ booking, past, children }: { booking: BookingView; past: boolean; children?: ReactNode }) {
  return (
    <article className="rounded-card border border-line bg-ticket p-4">
      <h2 className="text-body font-semibold text-ink">
        {past ? booking.event.title : <Link href={`/events/${booking.event.id}`} className="hover:text-secondary">{booking.event.title}</Link>}
      </h2>
      <p className="mt-1 text-caption text-secondary">
        {formatEventDate(booking.event.startsAt)}, {booking.event.venue}
      </p>
      <p className="mt-3 inline-flex rounded-tag bg-control px-3 py-1 text-caption text-ink">
        Ряд {booking.row}, место {booking.number}
      </p>
      {past && <p className="mt-2 text-small text-secondary">Концерт прошёл</p>}
      {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
    </article>
  );
}
