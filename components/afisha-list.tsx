"use client";
import { useEffect, useState } from "react";
import { EventCard } from "@/components/event-card";
import { StateView } from "@/components/state-view";
import { fetchUpcomingEvents } from "@/lib/data";
import type { DemoState } from "@/lib/demo-state";
import { loadErrorMessage } from "@/lib/errors";
import { reportError } from "@/lib/monitoring";
import type { EventItem } from "@/lib/events";

// Список концертов из базы. Состояние берётся из настоящего ответа;
// forced (из ?state=) нужен только для демонстрации и скриншотов.
export function AfishaList({ forced }: { forced: DemoState | null }) {
  const [load, setLoad] = useState<"loading" | "error" | "success">("loading");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [errorText, setErrorText] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchUpcomingEvents()
      .then((list) => {
        if (cancelled) return;
        setEvents(list);
        setLoad("success");
      })
      .catch((e) => {
        if (cancelled) return;
        reportError(e, "load", { screen: "afisha" });
        setErrorText(loadErrorMessage(e));
        setLoad("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const state: DemoState = forced ?? (load === "success" && events.length === 0 ? "empty" : load);

  return (
    <StateView
      state={state}
      loadingLabel="Загружаем афишу…"
      skeletons={3}
      empty={{
        title: "Концертов пока нет",
        text: "Новые концерты появятся здесь. Обновите афишу чуть позже.",
        action: { label: "Обновить афишу", href: forced ? "/afisha?state=success" : "/afisha" },
      }}
      error={{
        title: "Не удалось загрузить афишу",
        text: forced ? "Проверьте интернет и попробуйте ещё раз." : errorText,
        retryHref: forced ? "/afisha?state=success" : "/afisha",
      }}
    >
      <ul aria-label="Концерты" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <li key={event.id} className="min-w-0">
            <EventCard event={event} />
          </li>
        ))}
      </ul>
    </StateView>
  );
}
