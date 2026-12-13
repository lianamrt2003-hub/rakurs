"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { StateView } from "@/components/state-view";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { cancelBooking, createEvent, fetchAllBookings, fetchUpcomingEvents, type BookingView } from "@/lib/data";
import type { DemoState } from "@/lib/demo-state";
import { bookingErrorMessage, eventErrorMessage, loadErrorMessage } from "@/lib/errors";
import { formatEventDate, type EventItem } from "@/lib/events";
import { formatRub } from "@/lib/hall";

// Админка организатора: все брони по концертам (без почты и имён зрителей) и добавление концерта.
// Скрыть вкладку мало — права организатора проверяют политики RLS в базе.
export function AdminScreen({ forced }: { forced: DemoState | null }) {
  const { status, profile } = useAuth();
  const isOrganizer = profile?.role === "organizer";
  const [load, setLoad] = useState<"loading" | "error" | "success">("loading");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingView[]>([]);
  const [errorText, setErrorText] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [ev, bk] = await Promise.all([fetchUpcomingEvents(), fetchAllBookings()]);
      setEvents(ev);
      setBookings(bk);
      setLoad("success");
    } catch (e) {
      setErrorText(loadErrorMessage(e as { message?: string }));
      setLoad("error");
    }
  }, []);

  useEffect(() => {
    if (isOrganizer) void reload();
  }, [isOrganizer, reload]);

  async function cancel(id: string) {
    setActionError(null);
    try {
      await cancelBooking(id);
      setBookings((rows) => rows.filter((b) => b.id !== id));
    } catch (e) {
      setActionError(bookingErrorMessage(e as { code?: string; message?: string }));
    } finally {
      setConfirmId(null);
    }
  }

  if (!forced && status === "guest") {
    return (
      <section className="max-w-xl space-y-4 py-6">
        <h2 className="text-title font-semibold text-ink">Войдите как организатор</h2>
        <p className="text-body text-secondary">Админка показывает все брони и позволяет добавлять концерты.</p>
        <Button asChild><Link href="/login?next=%2Fadmin">Войти</Link></Button>
      </section>
    );
  }
  if (!forced && status === "signed-in" && !isOrganizer) {
    return (
      <section className="max-w-xl space-y-4 py-6">
        <h2 className="text-title font-semibold text-ink">Админка доступна только организатору</h2>
        <p className="text-body text-secondary">Вы вошли как зритель. Свои брони смотрите в «Моих билетах».</p>
        <Button asChild><Link href="/tickets">К моим билетам</Link></Button>
      </section>
    );
  }

  const state: DemoState =
    forced ?? (status === "loading" || load === "loading" ? "loading" : load === "error" ? "error" : events.length === 0 ? "empty" : "success");

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section aria-label="Брони по концертам" className="min-w-0">
        <h2 className="text-title font-semibold text-ink">Брони по концертам</h2>
        {actionError && <p role="alert" className="mt-2 text-caption text-danger">{actionError}</p>}
        <div className="mt-4">
          <StateView
            state={state}
            loadingLabel="Загружаем брони…"
            skeletons={2}
            empty={{ title: "Концертов пока нет", text: "Добавьте первый концерт в форме справа — он сразу появится в афише.", action: { label: "К афише", href: "/afisha" } }}
            error={{ title: "Не удалось загрузить брони", text: forced ? "Проверьте интернет и попробуйте ещё раз." : errorText, retryHref: forced ? "/admin?state=success" : "/admin" }}
          >
            <ul className="space-y-4">
              {events.map((ev) => {
                const rows = bookings.filter((b) => b.event.id === ev.id).sort((a, b) => a.row - b.row || a.number - b.number);
                return (
                  <li key={ev.id} className="rounded-card border border-line bg-surface p-4">
                    <h3 className="text-body font-semibold text-ink">{ev.title}</h3>
                    <p className="text-caption text-secondary">{formatEventDate(ev.startsAt)} · броней: {rows.length} из 96</p>
                    {rows.length === 0 ? (
                      <p className="mt-2 text-caption text-secondary">Броней пока нет.</p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {rows.map((b) => (
                          <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-control px-3 py-2">
                            <span className="text-caption text-ink">
                              Ряд {b.row}, место {b.number} · {formatRub(b.price)} · бронь {formatEventDate(b.createdAt)}
                            </span>
                            {confirmId === b.id ? (
                              <span className="flex gap-2">
                                <Button type="button" variant="destructive" size="sm" onClick={() => cancel(b.id)}>Да, отменить</Button>
                                <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmId(null)}>Нет</Button>
                              </span>
                            ) : (
                              <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmId(b.id)}>Отменить</Button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </StateView>
        </div>
      </section>

      <section aria-label="Новый концерт" className="min-w-0">
        <h2 className="text-title font-semibold text-ink">Новый концерт</h2>
        <EventForm onCreated={reload} />
      </section>
    </div>
  );
}

type Fields = { title: string; venue: string; startsAt: string; price: string; description: string };
const emptyFields: Fields = { title: "", venue: "", startsAt: "", price: "", description: "" };

function EventForm({ onCreated }: { onCreated: () => Promise<void> }) {
  const [f, setF] = useState<Fields>(emptyFields);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function validate(): boolean {
    const e: Partial<Record<keyof Fields, string>> = {};
    if (!f.title.trim() || f.title.trim().length > 100) e.title = "Название — от 1 до 100 символов.";
    if (!f.venue.trim() || f.venue.trim().length > 100) e.venue = "Площадка — от 1 до 100 символов.";
    const when = Date.parse(`${f.startsAt}:00+03:00`);
    if (!f.startsAt || Number.isNaN(when)) e.startsAt = "Укажите дату и время концерта.";
    else if (when <= Date.now()) e.startsAt = "Концерт должен быть в будущем.";
    const price = Number(f.price);
    if (!Number.isInteger(price) || price < 100 || price > 100000) e.price = "Цена «от» — целое число от 100 до 100 000 ₽.";
    if (f.description.length > 500) e.description = "Описание — не длиннее 500 символов.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setServerError(null);
    setDone(null);
    if (!validate()) return;
    setBusy(true);
    try {
      await createEvent({
        title: f.title.trim(),
        venue: f.venue.trim(),
        startsAt: `${f.startsAt}:00+03:00`,
        priceFrom: Number(f.price),
        description: f.description.trim(),
      });
      setDone(`Концерт «${f.title.trim()}» добавлен — он уже в афише.`);
      setF(emptyFields);
      await onCreated();
    } catch (e) {
      setServerError(eventErrorMessage(e as { code?: string; message?: string }));
    } finally {
      setBusy(false);
    }
  }

  function field(name: keyof Fields, label: string, input: ReactNode) {
    return (
      <div className="space-y-2">
        <label htmlFor={`ev-${name}`} className="text-caption text-secondary">{label}</label>
        {input}
        {errors[name] && <p id={`ev-${name}-error`} className="text-caption text-danger">{errors[name]}</p>}
      </div>
    );
  }
  const common = (name: keyof Fields) => ({
    id: `ev-${name}`,
    value: f[name],
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `ev-${name}-error` : undefined,
  });

  return (
    <form noValidate onSubmit={onSubmit} className="mt-4 space-y-4 rounded-panel bg-surface p-4">
      {field("title", "Название", <input {...common("title")} maxLength={100} onChange={(e) => setF({ ...f, title: e.target.value })} />)}
      {field("venue", "Площадка", <input {...common("venue")} maxLength={100} onChange={(e) => setF({ ...f, venue: e.target.value })} />)}
      {field("startsAt", "Дата и время (по Москве)", <input {...common("startsAt")} type="datetime-local" onChange={(e) => setF({ ...f, startsAt: e.target.value })} />)}
      {field("price", "Цена «от», ₽", <input {...common("price")} type="number" inputMode="numeric" min={100} max={100000} onChange={(e) => setF({ ...f, price: e.target.value })} />)}
      {field("description", "Описание", <textarea {...common("description")} rows={3} maxLength={500} onChange={(e) => setF({ ...f, description: e.target.value })} />)}
      {serverError && <p role="alert" className="text-caption text-danger">{serverError}</p>}
      {done && <p role="status" className="rounded-card bg-control p-3 text-body text-ink">{done}</p>}
      <Button type="submit" variant="outline" className="w-full" disabled={busy}>{busy ? "Сохраняем…" : "Добавить концерт"}</Button>
    </form>
  );
}
