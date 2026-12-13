import { AfishaList } from "@/components/afisha-list";
import { AppShell } from "@/components/app-shell";
import { forcedState } from "@/lib/demo-state";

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
        <AfishaList forced={forcedState(state)} />
      </div>
    </AppShell>
  );
}
