import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { StateView } from "@/components/state-view";
import { TicketCard } from "@/components/ticket-card";
import { parseDemoState } from "@/lib/demo-state";
import { parseTab, ticketsFor, type TicketTab } from "@/lib/tickets";

export const metadata = { title: "Мои билеты — Ракурс" };

const tabs: { id: TicketTab; label: string; href: string }[] = [
  { id: "upcoming", label: "Предстоящие", href: "/tickets" },
  { id: "past", label: "Прошедшие", href: "/tickets?tab=past" },
];

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string | string[]; tab?: string | string[] }>;
}) {
  const { state, tab } = await searchParams;
  const activeTab = parseTab(tab);
  const list = ticketsFor(activeTab);

  return (
    <AppShell active="tickets">
      <h1 className="text-display font-bold text-ink">Мои билеты</h1>

      <nav aria-label="Какие билеты показать" className="mt-4 flex gap-2">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={t.href}
            aria-current={activeTab === t.id ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-chip px-4 text-body ${
              activeTab === t.id ? "bg-control text-ink" : "text-secondary hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        <StateView
          state={parseDemoState(state)}
          loadingLabel="Загружаем ваши билеты…"
          skeletons={2}
          empty={{
            title: "У вас пока нет билетов",
            text: "Выберите концерт в афише и забронируйте место — билет появится здесь.",
            action: { label: "Выбрать концерт", href: "/afisha" },
          }}
          error={{
            title: "Не удалось загрузить билеты",
            text: "Проверьте интернет и попробуйте ещё раз.",
            retryHref: activeTab === "past" ? "/tickets?tab=past&state=success" : "/tickets?state=success",
          }}
        >
          <ul aria-label="Билеты" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((ticket) => (
              <li key={ticket.id} className="min-w-0">
                <TicketCard ticket={ticket} past={activeTab === "past"} />
              </li>
            ))}
          </ul>
        </StateView>
      </div>
    </AppShell>
  );
}
