import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { TicketsScreen } from "@/components/tickets-screen";
import { forcedState } from "@/lib/demo-state";

export const metadata = { title: "Мои билеты | Ракурс" };

type TicketTab = "upcoming" | "past";
const tabs: { id: TicketTab; label: string; href: string }[] = [
  { id: "upcoming", label: "Предстоящие", href: "/tickets" },
  { id: "past", label: "Прошедшие", href: "/tickets?tab=past" },
];

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string | string[]; tab?: string | string[]; done?: string | string[] }>;
}) {
  const { state, tab, done } = await searchParams;
  const activeTab: TicketTab = tab === "past" ? "past" : "upcoming";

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
        <TicketsScreen forced={forcedState(state)} tab={activeTab} done={typeof done === "string" ? done : null} />
      </div>
    </AppShell>
  );
}
