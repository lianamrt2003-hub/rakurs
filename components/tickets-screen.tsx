"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { StateView } from "@/components/state-view";
import { TicketCard } from "@/components/ticket-card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { cancelBooking, fetchMyBookings, type BookingView } from "@/lib/data";
import type { DemoState } from "@/lib/demo-state";
import { bookingErrorMessage, loadErrorMessage } from "@/lib/errors";
import { reportError } from "@/lib/monitoring";

type Props = { forced: DemoState | null; tab: "upcoming" | "past"; done: string | null };

// «Мои билеты»: чтение своих броней (select), перенос — ссылка на схему зала (update),
// отмена с подтверждением (delete). Чужие брони сюда не попадут: их не отдаст RLS.
export function TicketsScreen({ forced, tab, done }: Props) {
  const { status, session, isAnonymous } = useAuth();
  const userId = session?.user.id ?? null;
  const [load, setLoad] = useState<"loading" | "error" | "success">("loading");
  const [list, setList] = useState<BookingView[]>([]);
  const [errorText, setErrorText] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    done === "booked" ? "Бронь создана — билет ниже." : done === "moved" ? "Место изменено — билет ниже." : null,
  );

  useEffect(() => {
    if (status !== "signed-in" || !userId) return;
    let cancelled = false;
    fetchMyBookings(userId)
      .then((rows) => {
        if (cancelled) return;
        setList(rows);
        setLoad("success");
      })
      .catch((e) => {
        if (cancelled) return;
        reportError(e, "load", { screen: "tickets" });
        setErrorText(loadErrorMessage(e));
        setLoad("error");
      });
    return () => {
      cancelled = true;
    };
  }, [status, userId]);

  async function cancel(id: string) {
    setBusyId(id);
    setActionError(null);
    try {
      await cancelBooking(id);
      setList((rows) => rows.filter((b) => b.id !== id));
      setNotice("Бронь отменена — место снова свободно.");
    } catch (e) {
      reportError(e, "booking", { action: "cancel" });
      setActionError(bookingErrorMessage(e as { code?: string; message?: string }));
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  }

  if (!forced && status === "guest") {
    return (
      <section aria-label="Нужен вход" className="max-w-xl space-y-4 py-6">
        <h2 className="text-title font-semibold text-ink">Войдите, чтобы увидеть свои билеты</h2>
        <p className="text-body text-secondary">
          Брони хранятся в вашем аккаунте. После входа они появятся здесь. А забронировать можно и без регистрации — прямо со схемы зала.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/login?next=%2Ftickets">Войти</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/afisha">К афише</Link>
          </Button>
        </div>
      </section>
    );
  }

  const now = Date.now();
  const isPast = (b: BookingView) => new Date(b.event.startsAt).getTime() < now;
  const shown = list
    .filter((b) => (tab === "past" ? isPast(b) : !isPast(b)))
    .sort((a, b) =>
      tab === "past" ? b.event.startsAt.localeCompare(a.event.startsAt) : a.event.startsAt.localeCompare(b.event.startsAt),
    );

  const state: DemoState =
    forced ?? (status === "loading" || load === "loading" ? "loading" : load === "error" ? "error" : shown.length === 0 ? "empty" : "success");

  return (
    <>
      {notice && !forced && (
        <p role="status" className="mb-4 rounded-card bg-control p-3 text-body text-ink">{notice}</p>
      )}
      {actionError && <p role="alert" className="mb-4 text-caption text-danger">{actionError}</p>}
      {isAnonymous && !forced && (
        <p className="mb-4 rounded-card border border-line p-3 text-caption text-secondary">
          Вы бронируете без регистрации: билеты сохранены только в этом браузере. Не очищайте его до концерта.
        </p>
      )}
      <StateView
        state={state}
        loadingLabel="Загружаем ваши билеты…"
        skeletons={2}
        empty={
          tab === "past"
            ? { title: "Прошедших концертов пока нет", text: "Здесь появятся билеты на концерты, которые уже прошли.", action: { label: "К предстоящим", href: "/tickets" } }
            : { title: "У вас пока нет билетов", text: "Выберите концерт в афише и забронируйте место — билет появится здесь.", action: { label: "Выбрать концерт", href: "/afisha" } }
        }
        error={{
          title: "Не удалось загрузить билеты",
          text: forced ? "Проверьте интернет и попробуйте ещё раз." : errorText,
          retryHref: forced ? "/tickets?state=success" : tab === "past" ? "/tickets?tab=past" : "/tickets",
        }}
      >
        <ul aria-label="Билеты" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((b) => (
            <li key={b.id} className="min-w-0">
              <TicketCard booking={b} past={tab === "past"}>
                {tab === "upcoming" && (
                  <>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/events/${b.event.id}?move=${b.id}`}>Сменить место</Link>
                    </Button>
                    {confirmId === b.id ? (
                      <>
                        <Button type="button" variant="destructive" size="sm" disabled={busyId === b.id} onClick={() => cancel(b.id)}>
                          {busyId === b.id ? "Отменяем…" : "Да, отменить"}
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmId(null)}>
                          Нет
                        </Button>
                      </>
                    ) : (
                      <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmId(b.id)}>
                        Отменить бронь
                      </Button>
                    )}
                  </>
                )}
              </TicketCard>
            </li>
          ))}
        </ul>
      </StateView>
    </>
  );
}
