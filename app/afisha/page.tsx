import { EventCard } from "@/components/event-card";
import { events, sortByDate } from "@/lib/events";

export const metadata = { title: "Афиша — Ракурс" };

export default function AfishaPage() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-display font-semibold">Афиша</h1>
      <p className="mt-3 text-body text-secondary">У каждого концерта есть вид с места</p>
      <ul className="mt-8 grid gap-5 sm:grid-cols-2" aria-label="Концерты">
        {sortByDate(events).map((event) => (
          <li key={event.id}>
            <EventCard event={event} />
          </li>
        ))}
      </ul>
    </main>
  );
}
