import Link from "next/link";
import type { ReactNode } from "react";
import type { DemoState } from "@/lib/demo-state";
import { Button } from "@/components/ui/button";
import { RetryButton } from "@/components/retry-button";

type Props = {
  state: DemoState;
  /** Текст для экранного диктора при загрузке, например «Загружаем афишу…» */
  loadingLabel: string;
  /** Сколько серых заглушек показать при загрузке */
  skeletons: number;
  empty: { title: string; text: string; action: { label: string; href: string } };
  error: { title: string; text: string; retryHref: string };
  children: ReactNode;
};

// Общие состояния экрана: загрузка, пусто, ошибка. В успехе показывает children.
export function StateView({ state, loadingLabel, skeletons, empty, error, children }: Props) {
  if (state === "success") return children;

  if (state === "loading") {
    return (
      <section aria-label={loadingLabel}>
        <p role="status" className="text-caption text-secondary">{loadingLabel}</p>
        <div aria-hidden="true" className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: skeletons }, (_, i) => (
            <div key={i} data-skeleton className="space-y-3 rounded-card border border-line bg-surface p-4">
              <div className="h-6 w-3/4 rounded-skeleton bg-control" />
              <div className="h-4 w-full rounded-skeleton bg-control" />
              <div className="h-6 w-1/3 rounded-skeleton bg-control" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  const content = state === "error" ? error : empty;
  return (
    <section aria-label={state === "error" ? "Ошибка загрузки" : "Пустой список"} className="max-w-xl space-y-4 py-6">
      <h2 className="text-title font-semibold text-ink">{content.title}</h2>
      <p className="text-body text-secondary">{content.text}</p>
      {state === "error" ? (
        <RetryButton href={error.retryHref} />
      ) : (
        <Button asChild>
          <Link href={empty.action.href}>{empty.action.label}</Link>
        </Button>
      )}
    </section>
  );
}
