import { AppShell } from "@/components/app-shell";
import { EventCard } from "@/components/event-card";
import { StateView } from "@/components/state-view";
import { parseDemoState } from "@/lib/demo-state";
import { events, sortByDate } from "@/lib/events";

export const metadata = { title: "Афиша — Ракурс" };

export default async function AfishaPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string | string[] }>;
}) {
  const { state } = await searchParams;
  return (
    <AppShell active="afisha">
      <h1 className="text-display font-bold text-ink">Афиша</h1>
      <p className="mt-1 text-body text-secondary">У каждого концерта есть вид с места</p>
      <div className="mt-6">
        <StateView
          state={parseDemoState(state)}
          loadingLabel="Загружаем афишу…"
          skeletons={3}
          empty={{
            title: "Концертов пока нет",
            text: "Новые концерты появятся здесь. Обновите афишу чуть позже.",
            action: { label: "Обновить афишу", href: "/afisha?state=success" },
          }}
          error={{
            title: "Не удалось загрузить афишу",
            text: "Проверьте интернет и попробуйте ещё раз.",
            retryHref: "/afisha?state=success",
          }}
        >
          <ul aria-label="Концерты" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sortByDate(events).map((event) => (
              <li key={event.id} className="min-w-0">
                <EventCard event={event} />
              </li>
            ))}
          </ul>
        </StateView>
      </div>
    </AppShell>
  );
}
