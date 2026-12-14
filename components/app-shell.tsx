"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { roleLabel, useAuth } from "@/lib/auth";

type Tab = "afisha" | "tickets" | "admin" | "login";
type TabItem = { id: Tab; href: string; label: string };

const baseTabs: TabItem[] = [
  { id: "afisha", href: "/afisha", label: "Афиша" },
  { id: "tickets", href: "/tickets", label: "Мои билеты" },
];
const adminTab: TabItem = { id: "admin", href: "/admin", label: "Админка" };

// Иконки из UI-кита (icon/poster, icon/ticket): 24 px, обводка 2, цвет — от текста.
function TabIcon({ id }: { id: Tab }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {id === "afisha" && <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h3" /></>}
      {id === "tickets" && <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 6v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-6Z M14 5v14" />}
      {id === "admin" && <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>}
    </svg>
  );
}

// Каркас экрана: шапка (вход/выход и роль), содержимое и нижнее меню на телефоне.
// Нижнее меню sticky, а не fixed: прилипает к низу экрана, но не перекрывает конец страницы.
// Вкладка «Админка» видна только организатору; права всё равно проверяет база (RLS).
export function AppShell({ active, children }: { active: Tab; children: ReactNode }) {
  const { status, profile, isAnonymous, signOut } = useAuth();
  const router = useRouter();
  const tabs = profile?.role === "organizer" ? [...baseTabs, adminTab] : baseTabs;

  async function handleSignOut() {
    await signOut();
    router.push("/afisha");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 md:px-6">
          <Link href="/afisha" className="text-title font-bold text-ink">Ракурс</Link>
          <div className="flex min-w-0 items-center gap-2">
            <nav aria-label="Основная навигация" className="hidden gap-2 md:flex">
              {tabs.map((tab) => (
                <Link key={tab.id} href={tab.href} aria-current={active === tab.id ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-chip px-4 text-body ${active === tab.id ? "bg-control text-ink" : "text-secondary hover:text-ink"}`}>
                  {tab.label}
                </Link>
              ))}
            </nav>
            {status === "signed-in" && (
              <>
                {isAnonymous ? (
                  <>
                    <span className="hidden text-caption text-secondary sm:inline">Гость · без регистрации</span>
                    <Button asChild variant="ghost" size="sm">
                      <Link href="/login">Войти</Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="hidden truncate text-caption text-secondary sm:inline">
                      {profile?.display_name} · {roleLabel(profile?.role)}
                    </span>
                    <Button type="button" variant="ghost" size="sm" onClick={handleSignOut}>Выйти</Button>
                  </>
                )}
              </>
            )}
            {status === "guest" && (
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Войти</Link>
              </Button>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-8 md:px-6 md:pb-12">{children}</main>
      <nav aria-label="Нижнее меню" className="sticky bottom-0 border-t border-line bg-surface md:hidden">
        <ul className="flex">
          {tabs.map((tab) => (
            <li key={tab.id} className="flex-1">
              <Link href={tab.href} aria-current={active === tab.id ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-small ${active === tab.id ? "text-primary" : "text-secondary"}`}>
                <TabIcon id={tab.id} />
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
