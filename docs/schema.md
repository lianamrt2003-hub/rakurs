# Схема данных «Ракурса»

Миграции: `supabase/migrations/20261214010000_schema.sql` (таблицы, проверки, RLS, права) и `20261214010100_seed_events.sql` (три концерта из макета). Применяются командой `npx supabase db push`.

| Таблица | Что хранит | Поля и типы | Связи |
| --- | --- | --- | --- |
| `profiles` | Профиль пользователя и его роль (зритель или организатор). | `id uuid` PK, `display_name text`, `role text` (`viewer` / `organizer`), `created_at timestamptz` | `id` → `auth.users.id` (FK, on delete cascade) |
| `events` | Концерты в афише. | `id text` PK, `title text`, `venue text`, `starts_at timestamptz`, `price_from integer`, `description text`, `created_at timestamptz` | — |
| `seats` | Места зала на конкретном концерте: ряд, номер, цена, «видно не всё». | `id uuid` PK, `event_id text`, `seat_row smallint` (1–8), `seat_number smallint` (1–12), `price integer`, `partial boolean`; уникальны (`event_id`, `seat_row`, `seat_number`) | `event_id` → `events.id` (FK) |
| `bookings` | **Брони** — основная сущность: кто забронировал какое место и когда. | `id uuid` PK, `user_id uuid`, `seat_id uuid` (unique — одно место одна бронь), `event_id text`, `created_at timestamptz` | `user_id` → `profiles.id`, `seat_id` → `seats.id`, `event_id` → `events.id` (FK) |

Один профиль имеет много броней; на одном концерте много мест; у места не больше одной брони.

## Где живут правила

- **Триггер `check_booking`** (before insert or update на `bookings`): место существует, концерт ещё не прошёл, перенос — только на место того же концерта, не больше 3 мест на концерт у одного зрителя. `event_id` всегда берётся из места, клиент его не передаёт.
- **Триггер `create_event_seats`**: новый концерт сразу получает 96 мест с ценами зон.
- **Триггер `on_auth_user_created`**: новый пользователь получает профиль с ролью `viewer`.
- **Функция `taken_seats(event_id)`**: id занятых мест без информации о том, кто их занял — так схема зала работает, а чужие брони не видны.
- **Функция `is_organizer()`**: проверка роли для политик RLS.
- **Права**: зритель может передать в бронь только `seat_id`; `user_id` подставляется из сессии (`auth.uid()`). Менять `profiles` через API нельзя никому, поэтому роль сменить себе нельзя.
