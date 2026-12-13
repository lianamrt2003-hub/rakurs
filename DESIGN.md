# DESIGN.md — визуальные правила «Ракурса»

**Источник:** UI-кит «Ракурс» в Figma, страница «Курсовая», раздел «UI-кит «Ракурс»» (переменные и текстовые стили, версия на 14 декабря 2026):
https://www.figma.com/design/4oQ7qj8TeGyqaB11LioEtg/?node-id=579-14

Все значения объявлены в `app/globals.css` в блоке `@theme`. Компоненты используют только классы этих токенов: `bg-surface`, `text-ink`, `text-title`, `rounded-card` и т. д.

## Токены

| Токен (класс) | Значение | Стиль / переменная в UI-ките |
| --- | --- | --- |
| `canvas` (`bg-canvas`) | #0B0B0B | bg/page → color/gray-950 |
| `surface` | #161616 | bg/panel → color/gray-900 |
| `control` | #1E1E1E | bg/control → color/gray-850 |
| `elevated` | #262626 | bg/elevated → color/gray-800 |
| `ticket` | #292929 | bg/ticket-card → color/gray-775 |
| `ink` | #F0EEE9 | text/primary → color/gray-50 |
| `secondary` | #97948F | text/secondary → color/gray-400 |
| `disabled` | #6B6B6B | text/disabled → color/gray-500 |
| `on-primary` | #FFFFFF | text/on-accent → color/white |
| `danger` | #FF6B6B | text/error, border/error → color/red-400 |
| `primary` | #D72346 | accent/default → color/burgundy-500 |
| `primary-hover` | #B81D3B | accent/pressed → color/burgundy-600 |
| `line` | #2A2A2A | border/default → color/gray-750 |
| `line-control` | #6B6B6B | border/control → color/gray-500 |
| `seat-free` | #FFFFFF | seat/free |
| `seat-taken` | #1E1E1E | seat/taken |
| `seat-taken-mark` | #97948F | seat/taken-mark |
| `seat-selected` | #D72346 | seat/selected |
| `seat-column` | #97948F | seat/column |
| `text-display` | 26 / 32 px | text/display (Onest Bold) |
| `text-title` | 22 / 28 px | text/title (Onest Bold) |
| `text-body` | 16 / 24 px | text/body, text/body-strong |
| `text-caption` | 14 / 20 px | text/caption, text/caption-strong |
| `text-small` | 12 / 18 px | text/small, text/small-strong |
| `radius-seat` | 5 px | seat/radius |
| `radius-skeleton` | 8 px | skeleton/radius |
| `radius-control` | 12 px | button/radius, field/radius |
| `radius-tag` | 14 px | tag/radius, stage/radius |
| `radius-card` | 16 px | card/radius |
| `radius-dialog` | 20 px | dialog/radius |
| `radius-chip` | 22 px | chip/radius, icon-button/radius |
| `radius-panel` | 24 px | panel/radius |
| шрифт `font-sans` | Onest | text/* (семейство Onest) |
| отступы | шкала Tailwind с шагом 4 px | space/space-2 … space-40 (2, 4, 8, 12, 16, 20, 24, 32, 40) |

Размеры элементов берутся из шкалы отступов: кнопка и поле `min-h-13` = 52 px (button/height, field/height), чип и кнопка-иконка `min-h-11` = 44 px (chip/height, icon-button/size), место на схеме `size-5.5` = 22 px (seat/size), иконка `size-6` = 24 px (icon/size).

## Отличия от UI-кита и почему

- **Ширина экрана.** Макет нарисован под телефон (375 px). На 768 и 1440 px используется тот же дизайн: содержимое ограничено `max-w-6xl`, карточки встают в 2 колонки от 640 px и в 3 от 1024 px, нижнее меню от 768 px переезжает в шапку.
- **Стекло (glass/fill, glass/blur).** Градиенты и размытие фона в коде не переносятся: нижнее меню — сплошной `bg-surface`. Так текст читается на любом фоне, а размытие плохо работает в части браузеров.
- **Тени.** В UI-ките теней нет, поэтому токена тени нет и классы `shadow-*` не используются.
- **Цвет «успех».** В UI-ките его нет, поэтому зелёный из шаблона курса удалён.

## Правила

1. Макет мобильный: сначала верстаем под 375 px, широкие экраны получают только ширину и колонки.
2. Каркас любого экрана — `AppShell` (шапка и меню), состояния загрузки, пустоты и ошибки — `StateView`.
3. Кнопки — только компонент `Button` (`components/ui/button.tsx`); для перехода по адресу — `Button asChild` + `Link`.
4. Область нажатия — не меньше 44 px; фокус всегда виден (обводка 2 px цвета `primary`). Исключение — места на схеме зала: 22 px, как в UI-ките (seat/size), иначе 12 мест не помещаются в ряд на 375 px; у каждого места есть подпись для экранного диктора, а рядом — номер ряда.
5. Нижнее меню — `sticky`, а не `fixed`: прилипает к низу экрана при прокрутке, но в конце страницы встаёт после содержимого и ничего не перекрывает.
6. Длинный текст переносится (`min-w-0` у элементов сетки), горизонтальной прокрутки нет.

## Запреты

1. **Никаких прямых значений:** hex- и rgb-цветов в компонентах, классов с квадратными скобками (`text-[15px]`, `bg-[#D72346]`), стандартной палитры Tailwind (`bg-zinc-100`, `text-gray-500`), стандартных размеров текста и радиусов (`text-sm`, `rounded-lg`) и `style={{…}}` с цветом или размером.
2. **Не добавлять новые цвета, размеры текста и радиусы** без нового токена в `@theme` и строки в таблице выше.
3. **Не использовать тени** (`shadow-*`) — в UI-ките их нет.
4. **Интерактивный элемент — только `button` или `a`/`Link`**, не `div` с `onClick`. Занятое место — `button` с `disabled`.
5. **Одна основная (бордовая) кнопка на экран.** Остальные действия — вариант `outline` или `ghost`.
6. **Не оставлять пустоту и ошибку без следующего шага:** в них всегда есть кнопка или ссылка.
7. **Не копировать компоненты** (`EventCard`, `StateView`, `AppShell`, `Button`) ради другого текста или цвета — расширять их через props.
8. **Отступы — только из шкалы** 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 px.

## Проверка

Открыть все адреса из таблицы состояний в README на 375, 768 и 1440 px: нет горизонтальной прокрутки, наложений и текста, обрезанного без многоточия. Скриншоты — в `docs/screens/` с именами `<экран>-<состояние>-<ширина>.png`.
