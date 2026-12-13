// Все запросы к базе Supabase. Права проверяет сама база (RLS, триггеры, grant),
// поэтому здесь нет «секретных» проверок — только запросы и перевод полей в удобный вид.
import { getSupabase } from "@/lib/supabase";
import type { EventItem } from "@/lib/events";
import type { Seat } from "@/lib/hall";

type EventRow = {
  id: string;
  title: string;
  venue: string;
  starts_at: string;
  price_from: number;
  description: string;
};

const EVENT_FIELDS = "id, title, venue, starts_at, price_from, description";

function toEventItem(row: EventRow): EventItem {
  return {
    id: row.id,
    title: row.title,
    venue: row.venue,
    startsAt: row.starts_at,
    priceFrom: row.price_from,
    description: row.description,
  };
}

/** Предстоящие концерты для афиши, ближайший первым */
export async function fetchUpcomingEvents(): Promise<EventItem[]> {
  const { data, error } = await getSupabase()
    .from("events")
    .select(EVENT_FIELDS)
    .gte("starts_at", new Date().toISOString())
    .order("starts_at");
  if (error) throw error;
  return (data as EventRow[]).map(toEventItem);
}

export async function fetchEvent(id: string): Promise<EventItem | null> {
  const { data, error } = await getSupabase().from("events").select(EVENT_FIELDS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toEventItem(data as EventRow) : null;
}

/** Места концерта и отметка «занято» — без информации о том, кто бронировал */
export async function fetchHall(eventId: string): Promise<Seat[]> {
  const sb = getSupabase();
  const [seatsRes, takenRes] = await Promise.all([
    sb.from("seats").select("id, seat_row, seat_number, price, partial").eq("event_id", eventId).order("seat_row").order("seat_number"),
    sb.rpc("taken_seats", { p_event_id: eventId }),
  ]);
  if (seatsRes.error) throw seatsRes.error;
  if (takenRes.error) throw takenRes.error;
  // setof uuid приходит массивом строк; на всякий случай поддерживаем и вид [{ taken_seats: "…" }]
  const taken = new Set(
    ((takenRes.data ?? []) as unknown[]).map((v) =>
      typeof v === "string" ? v : String(Object.values(v as Record<string, unknown>)[0]),
    ),
  );
  return (seatsRes.data as { id: string; seat_row: number; seat_number: number; price: number; partial: boolean }[]).map(
    (s) => ({ id: s.id, row: s.seat_row, number: s.seat_number, price: s.price, partial: s.partial, taken: taken.has(s.id) }),
  );
}

export type BookingView = {
  id: string;
  createdAt: string;
  seatId: string;
  row: number;
  number: number;
  price: number;
  event: { id: string; title: string; venue: string; startsAt: string };
};

const BOOKING_FIELDS =
  "id, created_at, seat:seats(id, seat_row, seat_number, price), event:events(id, title, venue, starts_at)";

type BookingRow = {
  id: string;
  created_at: string;
  seat: { id: string; seat_row: number; seat_number: number; price: number };
  event: { id: string; title: string; venue: string; starts_at: string };
};

function toBookingView(row: BookingRow): BookingView {
  return {
    id: row.id,
    createdAt: row.created_at,
    seatId: row.seat.id,
    row: row.seat.seat_row,
    number: row.seat.seat_number,
    price: row.seat.price,
    event: { id: row.event.id, title: row.event.title, venue: row.event.venue, startsAt: row.event.starts_at },
  };
}

/** Брони текущего зрителя. Фильтр по user_id — для удобства; чужие строки и так не отдаст RLS */
export async function fetchMyBookings(userId: string): Promise<BookingView[]> {
  const { data, error } = await getSupabase()
    .from("bookings")
    .select(BOOKING_FIELDS)
    .eq("user_id", userId)
    .order("created_at");
  if (error) throw error;
  return (data as unknown as BookingRow[]).map(toBookingView);
}

/** Все брони — RLS отдаёт их только организатору; личных данных зрителей здесь нет */
export async function fetchAllBookings(): Promise<BookingView[]> {
  const { data, error } = await getSupabase().from("bookings").select(BOOKING_FIELDS).order("created_at");
  if (error) throw error;
  return (data as unknown as BookingRow[]).map(toBookingView);
}

export async function createBooking(seatId: string): Promise<void> {
  const { error } = await getSupabase().from("bookings").insert({ seat_id: seatId });
  if (error) throw error;
}

export async function moveBooking(bookingId: string, seatId: string): Promise<void> {
  const { data, error } = await getSupabase().from("bookings").update({ seat_id: seatId }).eq("id", bookingId).select("id");
  if (error) throw error;
  if (!data?.length) throw { message: "NOT_FOUND" };
}

export async function cancelBooking(bookingId: string): Promise<void> {
  const { data, error } = await getSupabase().from("bookings").delete().eq("id", bookingId).select("id");
  if (error) throw error;
  if (!data?.length) throw { message: "NOT_FOUND" };
}

export type NewEvent = { title: string; venue: string; startsAt: string; priceFrom: number; description: string };

export async function createEvent(input: NewEvent): Promise<void> {
  const { error } = await getSupabase().from("events").insert({
    title: input.title,
    venue: input.venue,
    starts_at: input.startsAt,
    price_from: input.priceFrom,
    description: input.description,
  });
  if (error) throw error;
}
