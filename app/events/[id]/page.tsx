import { AppShell } from "@/components/app-shell";
import { EventScreen } from "@/components/event-screen";
import { forcedState } from "@/lib/demo-state";

export const metadata = { title: "Концерт — Ракурс" };

const UUID = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

export default async function EventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ state?: string | string[]; move?: string | string[] }>;
}) {
  const { id } = await params;
  const { state, move } = await searchParams;
  // ?move=<id брони> включает перенос; что попало в адрес, проверяется ещё и в базе (RLS)
  const moveId = typeof move === "string" && UUID.test(move) ? move : null;
  return (
    <AppShell active="afisha">
      <EventScreen eventId={id} forced={forcedState(state)} moveId={moveId} />
    </AppShell>
  );
}
