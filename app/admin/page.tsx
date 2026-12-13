import { AdminScreen } from "@/components/admin-screen";
import { AppShell } from "@/components/app-shell";
import { forcedState } from "@/lib/demo-state";

export const metadata = { title: "Админка — Ракурс" };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string | string[] }>;
}) {
  const { state } = await searchParams;
  return (
    <AppShell active="admin">
      <h1 className="text-display font-bold text-ink">Админка</h1>
      <p className="mt-1 text-body text-secondary">Брони без личных данных зрителей и добавление концертов</p>
      <div className="mt-6">
        <AdminScreen forced={forcedState(state)} />
      </div>
    </AppShell>
  );
}
