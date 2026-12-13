import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { HallMap } from "@/components/hall-map";
import { StateView } from "@/components/state-view";
import { parseDemoState } from "@/lib/demo-state";
import { formatEventDate, getEvent } from "@/lib/events";
import { getHall } from "@/lib/hall";

export const metadata = { title: "Концерт — Ракурс" };

export default async function EventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ state?: string | string[] }>;
}) {
  const { id } = await params;
  const { state } = await searchParams;
  const event = getEvent(id);
  if (!event) notFound();

  return (
    <AppShell active="afisha">
      <Link href="/afisha" className="inline-flex min-h-11 items-center text-caption text-secondary hover:text-ink">
        ← Афиша
      </Link>
      <h1 className="mt-2 text-display font-bold text-ink">{event.title}</h1>
      <p className="mt-1 text-caption text-secondary">
        {formatEventDate(event.startsAt)}, {event.venue}
      </p>
      <p className="mt-3 max-w-2xl text-body text-ink">{event.description}</p>

      <div className="mt-6">
        <StateView
          state={parseDemoState(state)}
          loadingLabel="Загружаем схему зала…"
          skeletons={2}
          empty={{
            title: "Свободных мест нет",
            text: "На этот концерт все места уже забронированы. Посмотрите другие концерты в афише.",
            action: { label: "К афише", href: "/afisha" },
          }}
          error={{
            title: "Схема зала не загрузилась",
            text: "Проверьте интернет и попробуйте ещё раз.",
            retryHref: `/events/${event.id}?state=success`,
          }}
        >
          <HallMap seats={getHall(event.id)} />
        </StateView>
      </div>
    </AppShell>
  );
}
