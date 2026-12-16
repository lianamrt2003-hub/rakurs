# Ракурс

Сервис брони билетов на концерт: перед бронью видно, как с выбранного места выглядит сцена, а места за колонной отмечены «видно не всё». Есть подбор места словами через GigaChat. Подробно о продукте — [PRODUCT.md](PRODUCT.md).

- Сайт: https://rakurs-0f9g.netlify.app
- Стек: Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Supabase (база, вход, RLS), GigaChat, Vitest и Playwright. Версии и команды — в [CLAUDE.md](CLAUDE.md).

## Как поднять проект с нуля

Нужны Node.js 24 и Git. Коротко:

```text
git clone https://github.com/lianamrt2003-hub/rakurs.git
cd rakurs
npm ci
copy .env.example .env.local
npm run dev
```

Без базы сайт откроется, но афиша покажет ошибку загрузки. Чтобы всё заработало, нужна своя база Supabase: создать проект, применить миграции, завести тестовых пользователей двух ролей — пошагово в разделе [«Своя база Supabase»](#своя-база-supabase-кт-3). Подбор мест словами включается ключом GigaChat — раздел [«Подбор мест словами»](#подбор-мест-словами-gigachat).

## Проверки

```text
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm test` — unit-тесты (Vitest), `npm run test:e2e` — сценарий брони, подбор мест и скриншоты экранов (Playwright, сервер на порту 3100, модель не вызывается: `LLM_MODE=fixture`). Для e2e брони в `.env.local` нужны `E2E_EMAIL` и `E2E_PASSWORD` тестового зрителя. CI в GitHub Actions запускает эти проверки на каждый push и pull request.

## Переменные окружения

Значения хранятся только в `.env.local` (он не попадает в git) и в настройках Netlify. Здесь только имена.

| Переменная | Где нужна | Что это |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | сайт, браузер | адрес проекта Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | сайт, браузер | publishable key Supabase, не секретный |
| `GIGACHAT_API_KEY` | сервер | секретный ключ GigaChat для подбора мест, без `NEXT_PUBLIC_` |
| `GIGACHAT_MODEL` | сервер, необязательно | модель GigaChat, по умолчанию `GigaChat-4-37B-A4B` |
| `LLM_MODE` | тесты | `fixture`: подбор мест работает без вызова модели |
| `NEXT_PUBLIC_DISABLE_MONITORING` | сайт, необязательно | выключает отправку ошибок в GlitchTip |
| `E2E_EMAIL`, `E2E_PASSWORD` | e2e-тесты | тестовый зритель |
| `SECURITY_A_EMAIL`, `SECURITY_A_PASSWORD`, `SECURITY_B_EMAIL`, `SECURITY_B_PASSWORD`, `SECURITY_ORG_EMAIL`, `SECURITY_ORG_PASSWORD` | `scripts/security-check.mjs` | тестовые зрители А и Б и организатор |
| `CI` | GitHub Actions | ставится автоматически |

## Где что лежит

- `app/` — страницы: афиша (`/afisha`), концерт (`/events/[id]`), мои билеты (`/tickets`), вход (`/login`), админка (`/admin`); серверный маршрут подбора мест — `app/api/seat-picker/route.ts`.
- `components/` — экраны и компоненты: схема зала (`hall-map.tsx`), вид со сцены (`seat-view.tsx`), подбор мест (`seat-picker.tsx`).
- `lib/` — работа с базой (`data.ts`, `supabase.ts`), вход (`auth.tsx`), тексты ошибок (`errors.ts`), промпт и проверки подбора мест (`seat-picker.ts`), мониторинг (`monitoring.ts`).
- `supabase/migrations/` — схема базы, права (RLS) и три концерта.
- `tests/unit`, `tests/e2e` — тесты; `scripts/llm-evals.mts` — прогон тест-набора модели.
- `docs/` — критерии приёмки, журнал бага, схема базы, безопасность, тест-набор модели (`llm-evals.md`), скриншоты экранов.
- PRODUCT.md, DESIGN.md, CLAUDE.md, DECISIONS.md — продукт, дизайн, правила агента, решения.

## Что понадобилось при первом запуске (Windows)

1. Установить Node.js 24 LTS (версия указана в `.nvmrc`) и Git. Проверка: `node --version` должен показать `v24…`.
2. Скачать проект: `git clone https://github.com/lianamrt2003-hub/rakurs.git`, затем `cd rakurs`.
3. Открыть папку в VS Code и на вопрос о доверии нажать **Trust**. Без этого VS Code работает в Restricted Mode.
4. Установить библиотеки командой `npm ci` (не `npm install`). Сообщение о новой версии npm можно пропустить, обновлять npm не нужно.
5. Запустить `npm run dev`, дождаться строки **Ready** и открыть http://localhost:3000.
6. Для команд Git открыть второй терминал (кнопка **+** на панели терминала): первый занят сервером.
7. Перед первым коммитом один раз указать имя и почту: `git config --global user.name "Имя"` и `git config --global user.email "почта"`.

## Экраны и состояния

Адреса — после `npm run dev` (http://localhost:3000). Скриншоты всех строк лежат в `docs/screens/<экран>-<состояние>-<ширина>.png`; их заново делает `npm run test:e2e`.

| Экран | Состояние | Адрес | Что видно и что можно сделать |
| --- | --- | --- | --- |
| Афиша (главный) | успех | `/afisha` | Три концерта по дате; нажатие ведёт на концерт |
| Афиша (главный) | загрузка | `/afisha?state=loading` | Три заглушки карточек и «Загружаем афишу…» |
| Афиша (главный) | пусто | `/afisha?state=empty` | «Концертов пока нет» и кнопка «Обновить афишу» |
| Афиша (главный) | ошибка | `/afisha?state=error` | «Не удалось загрузить афишу» и кнопка «Повторить» |
| Мероприятие | успех | `/events/live-music-evening` | Схема зала; нажатие на место показывает вид на сцену и цену |
| Мероприятие | загрузка | `/events/live-music-evening?state=loading` | Заглушки и «Загружаем схему зала…» |
| Мероприятие | пусто | `/events/live-music-evening?state=empty` | «Свободных мест нет» и кнопка «К афише» |
| Мероприятие | ошибка | `/events/live-music-evening?state=error` | «Схема зала не загрузилась» и кнопка «Повторить» |
| Мои билеты | успех | `/tickets` (прошедшие — `/tickets?tab=past`) | Билеты с рядом и местом; вкладки «Предстоящие / Прошедшие» |
| Мои билеты | загрузка | `/tickets?state=loading` | Заглушки и «Загружаем ваши билеты…» |
| Мои билеты | пусто | `/tickets?state=empty` | «У вас пока нет билетов» и кнопка «Выбрать концерт» |
| Мои билеты | ошибка | `/tickets?state=error` | «Не удалось загрузить билеты» и кнопка «Повторить» |

Состояния подбора мест словами на странице концерта: `?llm=loading`, `?llm=error`, `?llm=timeout`, `?llm=empty`.

## Своя база Supabase (КТ-3)

Без базы стартовая сборка запускается, но афиша покажет ошибку загрузки. Чтобы поднять проект целиком:

1. Зарегистрируйтесь на https://supabase.com (Continue with GitHub) и создайте проект: **New project**, регион Europe, пароль базы сохраните в менеджере паролей. Галочку «Grant API access to new tables automatically» не ставьте — права выдаёт миграция.
2. Скопируйте `.env.example` в `.env.local` (`copy .env.example .env.local` в PowerShell) и заполните `NEXT_PUBLIC_SUPABASE_URL` (Project URL) и `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Project Settings → API Keys → Publishable key, `sb_publishable_…`). Secret key не нужен.
3. Примените миграции (Project Ref — часть адреса панели после `/project/`):

   ```text
   npx supabase login
   npx supabase link --project-ref ВАШ_PROJECT_REF
   npx supabase db push --remote --dry-run
   npx supabase db push --remote --yes
   ```

   Создадутся таблицы `profiles`, `events`, `seats`, `bookings`, правила RLS и три концерта по 96 мест (см. `docs/schema.md`).
4. Тестовые пользователи: Authentication → Users → **Add user → Create new user**, галочка **Auto Confirm User**. Нужны три: `viewer.a@example.com`, `viewer.b@example.com` (зрители) и `organizer@example.com`.
5. Роль организатора — в SQL Editor панели Supabase:

   ```sql
   update public.profiles set role = 'organizer'
   where id = (select id from auth.users where email = 'organizer@example.com');
   ```

6. `npm run dev` → http://localhost:3000, войдите под любым из аккаунтов.
7. Проверка доступа в обход интерфейса: допишите в `.env.local` строки `SECURITY_A_EMAIL`, `SECURITY_A_PASSWORD`, `SECURITY_B_…`, `SECURITY_ORG_…` (пароли — в двойных кавычках) и запустите `node --env-file=.env.local scripts/security-check.mjs`; протокол появится в `docs/security-requests.md`.

## Подбор мест словами (GigaChat)

На странице концерта блок «Подобрать место словами»: зритель пишет пожелание, сервер отправляет в GigaChat список свободных мест и просьбу, модель советует до 3 мест. Бронирует зритель сам.

1. Получите API-ключ в GigaPlatform AI Studio: https://aistudio.giga.chat/api-keys (вход через Сбер ID).
2. Добавьте в `.env.local` строку `GIGACHAT_API_KEY=<ключ>`; необязательно — `GIGACHAT_MODEL` (по умолчанию `GigaChat-4-37B-A4B`).
3. Для сайта на Netlify добавьте ту же переменную в Project configuration → Environment variables, отметив её как секретную.
4. Состояния без обращения к модели: `/events/live-music-evening?llm=loading`, `?llm=error`, `?llm=timeout`, `?llm=empty`.
5. Проверка качества: `node scripts/llm-evals.mts`, критерии и результаты — `docs/llm-evals.md`.

Без ключа сайт работает: блок подбора показывает «Подбор сейчас не работает» и ручной путь — схему зала.

## Где сайт

- Продакшен: https://rakurs-0f9g.netlify.app (Netlify; почему не Vercel — в DECISIONS.md)
- Мониторинг ошибок: GlitchTip, проект `rakurs` в организации `rakurs-study`

