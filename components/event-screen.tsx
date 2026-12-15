"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { HallMap } from "@/components/hall-map";
import { SeatPicker, type LlmState } from "@/components/seat-picker";
import { StateView } from "@/components/state-view";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { createBooking, fetchEvent, fetchHall, moveBooking } from "@/lib/data";
import type { DemoState } from "@/lib/demo-state";
import { bookingErrorMessage, loadErrorMessage } from "@/lib/errors";
import { reportError } from "@/lib/monitoring";
import { formatEventDate, type EventItem } from "@/lib/events";
import type { Seat } from "@/lib/hall";

type Props = { eventId: string; forced: DemoState | null; moveId: string | null; llmForced: LlmState | null };

// Экран концерта: схема зала из базы, бронь (insert) и перенос брони (update).
// Проверки «место свободно», «не больше 3 мест», «концерт не прошёл» делает база;
// здесь мы только показываем её ответ понятными словами.
export function EventScreen({ eventId, forced, moveId, llmForced }: Props) {
  const { status, signInAsGuest } = useAuth();
  const router = useRouter();
  const [load, setLoad] = useState<"loading" | "error" | "missing" | "success">("loading");
  const [event, setEvent] = useState<EventItem | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [errorText, setErrorText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Место из подбора ИИ: выделяем на схеме и прокручиваем к карточке с видом и ценой
  function pickFromAi(seatId: string) {
    setSelectedId(seatId);
    setTimeout(() => document.getElementById("selected-seat")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  const reloadHall = useCallback(async () => {
    setSeats(await fetchHall(eventId));
  }, [eventId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const found = await fetchEvent(eventId);
        if (cancelled) return;
        if (!found) {
          setLoad("missing");
          return;
        }
        setEvent(found);
        const hall = await fetchHall(eventId);
        if (cancelled) return;
        setSeats(hall);
        setLoad("success");
      } catch (e) {
        if (cancelled) return;
        reportError(e, "load", { screen: "event", eventId });
        setErrorText(loadErrorMessage(e as { message?: string }));
        setLoad("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  async function act(seat: Seat, asGuest = false) {
    setBusy(true);
    setMessage(null);
    try {
      // Бронь без регистрации: сначала Supabase создаёт анонимного пользователя,
      // дальше бронь идёт тем же путём и с теми же проверками в базе.
      if (asGuest) {
        const err = await signInAsGuest();
        if (err) {
          setMessage(err);
          setBusy(false);
          return;
        }
      }
      if (moveId) {
        await moveBooking(moveId, seat.id);
        router.push("/tickets?done=moved");
      } else {
        await createBooking(seat.id);
        router.push("/tickets?done=booked");
      }
    } catch (e) {
      reportError(e, "booking", { action: moveId ? "move" : asGuest ? "guest-create" : "create", eventId, seatRow: seat.row, seatNumber: seat.number });
      setMessage(bookingErrorMessage(e as { code?: string; message?: string }));
      try {
        await reloadHall();
      } catch {
        // схему перечитаем при следующей попытке
      }
      setBusy(false);
    }
  }

  function renderAction(seat: Seat) {
    if (status === "loading") {
      return <Button type="button" className="w-full" disabled>Проверяем вход…</Button>;
    }
    if (status === "guest") {
      const back = `/events/${eventId}${moveId ? `?move=${moveId}` : ""}`;
      return (
        <>
          <Button type="button" className="w-full" disabled={busy || seat.taken} onClick={() => act(seat, true)}>
            {busy ? "Сохраняем…" : "Забронировать без регистрации"}
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href={`/login?next=${encodeURIComponent(back)}`}>Войти, чтобы забронировать</Link>
          </Button>
          <p className="text-small text-secondary">
            Без регистрации билет сохранится в этом браузере. С аккаунтом он откроется на любом устройстве.
          </p>
          {message && <p role="alert" className="text-caption text-danger">{message}</p>}
        </>
      );
    }
    return (
      <>
        <Button type="button" className="w-full" disabled={busy || seat.taken} onClick={() => act(seat)}>
          {busy ? "Сохраняем…" : moveId ? "Перенести сюда" : "Забронировать"}
        </Button>
        {message && <p role="alert" className="text-caption text-danger">{message}</p>}
      </>
    );
  }

  const allTaken = seats.length > 0 && seats.every((s) => s.taken);
  const state: DemoState =
    forced ?? (load === "loading" ? "loading" : load === "error" ? "error" : load === "missing" || allTaken ? "empty" : "success");

  return (
    <>
      <Link href="/afisha" className="inline-flex min-h-11 items-center text-caption text-secondary hover:text-ink">
        ← Афиша
      </Link>
      <h1 className="mt-2 text-display font-bold text-ink">{event?.title ?? "Концерт"}</h1>
      {event && (
        <>
          <p className="mt-1 text-caption text-secondary">
            {formatEventDate(event.startsAt)}, {event.venue}
          </p>
          <p className="mt-3 max-w-2xl text-body text-ink">{event.description}</p>
        </>
      )}
      {moveId && (
        <p role="status" className="mt-4 rounded-card bg-control p-3 text-body text-ink">
          Выберите новое место, и бронь перенесётся на него.{" "}
          <Link href="/tickets" className="text-secondary underline">Отменить перенос</Link>
        </p>
      )}

      <div className="mt-6">
        <StateView
          state={state}
          loadingLabel="Загружаем схему зала…"
          skeletons={2}
          empty={
            load === "missing" && !forced
              ? { title: "Концерт не найден", text: "Возможно, его убрали из афиши. Посмотрите другие концерты.", action: { label: "К афише", href: "/afisha" } }
              : { title: "Свободных мест нет", text: "На этот концерт все места уже забронированы. Посмотрите другие концерты в афише.", action: { label: "К афише", href: "/afisha" } }
          }
          error={{
            title: "Схема зала не загрузилась",
            text: forced ? "Проверьте интернет и попробуйте ещё раз." : errorText,
            retryHref: forced ? `/events/${eventId}?state=success` : `/events/${eventId}`,
          }}
        >
          {!moveId && <SeatPicker eventId={eventId} forced={llmForced} onPick={pickFromAi} />}
          <HallMap seats={seats} renderAction={renderAction} selectedId={selectedId} onSelect={setSelectedId} />
        </StateView>
      </div>
    </>
  );
}
