# Стартовый проект · Техническая грамотность

Это содержимое GitHub template для индивидуального проекта по силлабусу. Работает без базы и ключей. Здесь намеренно нет готовой фичи, авторизации и LLM: их вы создаёте на занятиях.

## Первые пять минут
Node 24 LTS и git. Нажмите Use this template → создайте свой репозиторий. Склонируйте его, перейдите в папку:

```text
npm ci
npm run dev
```

Откройте адрес из терминала (обычно http://localhost:3000). PowerShell: при блокировке npm.ps1 используйте npm.cmd. Для Git откройте второй терминал. Измените заголовок в app/page.tsx и цвет --color-primary в app/globals.css руками.

## Проверки
```text
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

CI запускает эти же проверки на push/PR. E2E поднимает свой сервер на 3100. Smoke-тест — пример инструмента, не закрывает будущий сценарий КТ-4.

## Карта
- app/page.tsx — старт; app/api/health/route.ts — серверный маршрут для Network.
- components/course-card.tsx — компонент с props для МЗ-2, не button.tsx.
- components/ui/button.tsx — локальная адаптация shadcn/ui на Radix с asChild.
- app/globals.css — токены Tailwind 4 через @theme.
- PRODUCT.md, CLAUDE.md, DESIGN.md, DECISIONS.md — заполнить под свой продукт.
- tests/unit и tests/e2e, .github/workflows/ci.yml — работающие примеры проверок.
- docs и supabase/migrations — заготовки следующей работы.

Не коммитить реальные .env, ключи и тестовые пароли. .env.example содержит только имена. Публикация репозитория на GitHub не заменяет деплой на Vercel. Баллы и сроки — по выданному силлабусу.

[Карта пяти пар](docs/course-map.md) · [Результат проверки исходной заготовки](docs/verification.md).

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

Форм с отправкой на этих экранах пока нет: кнопка «Забронировать» заработает на КТ-3, тогда появятся состояния «ошибка» и «успех» отправки.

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

