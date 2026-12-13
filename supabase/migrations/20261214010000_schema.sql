-- «Ракурс»: таблицы, проверки, роли и RLS.
-- Основная сущность — bookings (бронь места на концерт).

begin;

-- ---------- Таблицы ----------

-- Профиль пользователя. Строка создаётся автоматически при регистрации (триггер ниже).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (length(display_name) <= 60),
  role text not null default 'viewer' check (role in ('viewer', 'organizer')),
  created_at timestamptz not null default now()
);

-- Концерты (справочные данные, ведёт организатор).
create table public.events (
  id text primary key
    default ('e-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
    check (id ~ '^[a-z0-9-]{3,60}$'),
  title text not null check (length(trim(title)) between 1 and 100),
  venue text not null check (length(trim(venue)) between 1 and 100),
  starts_at timestamptz not null,
  price_from integer not null check (price_from between 100 and 100000),
  description text not null default '' check (length(description) <= 500),
  created_at timestamptz not null default now()
);

-- Места зала на конкретном концерте: 8 рядов по 12 мест, создаются триггером.
create table public.seats (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references public.events (id) on delete cascade,
  seat_row smallint not null check (seat_row between 1 and 8),
  seat_number smallint not null check (seat_number between 1 and 12),
  price integer not null check (price > 0),
  partial boolean not null default false,
  unique (event_id, seat_row, seat_number)
);

-- Бронь: одно место — не больше одной брони (unique seat_id).
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  seat_id uuid not null unique references public.seats (id) on delete cascade,
  event_id text not null references public.events (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index bookings_user_idx on public.bookings (user_id);
create index bookings_event_idx on public.bookings (event_id);

-- ---------- Функции и триггеры ----------

-- Новый пользователь Supabase Auth → строка в profiles с ролью viewer.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(split_part(new.email, '@', 1), ''));
  return new;
end
$$;
create trigger on_auth_user_created
after insert on auth.users for each row execute function public.handle_new_user();

-- Новый концерт → 96 мест. Цены зон как в макете: ряды 1–2 ×4, 3–4 ×3.2, 5–6 ×2, 7–8 ×1
-- от price_from; крайние места рядов 5–8 стоят за колоннами («видно не всё»).
create function public.create_event_seats() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.seats (event_id, seat_row, seat_number, price, partial)
  select new.id, r, n,
    (round(new.price_from *
      case when r <= 2 then 4 when r <= 4 then 3.2 when r <= 6 then 2 else 1 end
      / 100.0) * 100)::integer,
    (r >= 5 and n in (1, 12))
  from generate_series(1, 8) as r, generate_series(1, 12) as n;
  return new;
end
$$;
create trigger events_create_seats
after insert on public.events for each row execute function public.create_event_seats();

-- Серверная проверка брони. Срабатывает и на прямой запрос к API Supabase:
-- место существует, концерт ещё не прошёл, перенос — только внутри того же концерта,
-- не больше 3 мест на концерт у одного зрителя. event_id всегда берётся из места.
-- security definer: с правами зрителя RLS показала бы только его строки, а здесь нужен
-- точный подсчёт; блокировка по паре «зритель + концерт» не даёт обойти лимит двумя
-- одновременными запросами.
create function public.check_booking() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_event text;
  v_starts timestamptz;
  v_count integer;
begin
  select s.event_id, e.starts_at into v_event, v_starts
  from public.seats s join public.events e on e.id = s.event_id
  where s.id = new.seat_id;

  if v_event is null then raise exception 'SEAT_NOT_FOUND'; end if;
  if v_starts <= now() then raise exception 'EVENT_PAST'; end if;

  if tg_op = 'UPDATE' then
    if new.user_id <> old.user_id then raise exception 'OWNER_CHANGE'; end if;
    if v_event <> old.event_id then raise exception 'OTHER_EVENT'; end if;
  end if;

  new.event_id := v_event;

  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext(new.user_id::text || ':' || v_event));
    select count(*) into v_count
    from public.bookings where user_id = new.user_id and event_id = v_event;
    if v_count >= 3 then raise exception 'LIMIT_3'; end if;
  end if;

  return new;
end
$$;
create trigger bookings_check
before insert or update on public.bookings for each row execute function public.check_booking();

-- Роль организатора. security definer: политика, которая сама читает profiles,
-- ушла бы в бесконечную рекурсию.
create function public.is_organizer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'organizer')
$$;

-- Какие места заняты на концерте — только id мест, без информации о том, кто бронировал.
create function public.taken_seats(p_event_id text) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select seat_id from public.bookings where event_id = p_event_id
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.create_event_seats() from public, anon, authenticated;
revoke all on function public.check_booking() from public, anon, authenticated;
revoke all on function public.is_organizer() from public, anon;
revoke all on function public.taken_seats(text) from public;
grant execute on function public.is_organizer() to authenticated;
grant execute on function public.taken_seats(text) to anon, authenticated;

-- ---------- RLS ----------

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.seats enable row level security;
alter table public.bookings enable row level security;

-- profiles: каждый видит только свою строку; менять профиль через API нельзя (нет grant).
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());

-- events и seats: справочные данные, читают все, в том числе без входа.
create policy events_select_all on public.events
  for select to anon, authenticated using (true);
create policy events_insert_organizer on public.events
  for insert to authenticated with check (public.is_organizer());
create policy events_update_organizer on public.events
  for update to authenticated using (public.is_organizer()) with check (public.is_organizer());
create policy seats_select_all on public.seats
  for select to anon, authenticated using (true);

-- bookings: зритель — только свои строки; организатор читает все и может отменить любую.
create policy bookings_select on public.bookings
  for select to authenticated using (user_id = auth.uid() or public.is_organizer());
create policy bookings_insert_own on public.bookings
  for insert to authenticated with check (user_id = auth.uid());
create policy bookings_update_own on public.bookings
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy bookings_delete on public.bookings
  for delete to authenticated using (user_id = auth.uid() or public.is_organizer());

-- ---------- Явные права для API (Data API без автоматических grant) ----------

grant usage on schema public to anon, authenticated;
grant select on public.events, public.seats to anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (title, venue, starts_at, price_from, description),
      update (title, venue, starts_at, description) on public.events to authenticated;
grant select, delete on public.bookings to authenticated;
grant insert (seat_id), update (seat_id) on public.bookings to authenticated;

notify pgrst, 'reload schema';

commit;
