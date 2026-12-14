import { test, expect, type Page } from "@playwright/test";

// Ключевой сценарий из docs/acceptance.md на настоящей базе Supabase:
// вход → бронь → место занято на схеме → смена места → отмена.
// Тестовый зритель берётся из переменных окружения: локально из .env.local
// (E2E_* или аккаунт Б из проверки безопасности), в CI — из GitHub Secrets.
const email = process.env.E2E_EMAIL ?? process.env.SECURITY_B_EMAIL;
const password = process.env.E2E_PASSWORD ?? process.env.SECURITY_B_PASSWORD;

test.describe.configure({ mode: "serial" });

test.beforeAll(() => {
  if (process.env.CI && (!email || !password)) {
    throw new Error("В CI нет секретов E2E_EMAIL и E2E_PASSWORD — ключевой сценарий не проверен.");
  }
});

// «Ряд 1, место 1» не должен совпадать с «Ряд 1, место 10»
const seatText = (row: string, num: string) => new RegExp(`Ряд ${row}, место ${num}(?!\\d)`);
const freeSeats = (page: Page) => page.getByRole("button", { name: /^Ряд \d+, место \d+, .*, свободно$/ });

async function readSeat(page: Page, index: number) {
  const seat = freeSeats(page).nth(index);
  const label = (await seat.getAttribute("aria-label")) ?? "";
  const [, row, num] = label.match(/^Ряд (\d+), место (\d+)/) ?? [];
  return { seat, row, num };
}

async function signIn(page: Page) {
  await page.goto("/login?next=%2Ftickets");
  await page.getByLabel("Почта").fill(email!);
  await page.getByLabel("Пароль").fill(password!);
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page).toHaveURL(/\/tickets$/);
}

// Тестовый аккаунт начинает с пустого списка, иначе упрёмся в лимит 3 места
async function cancelAllBookings(page: Page) {
  await page.goto("/tickets");
  const tickets = page.getByRole("list", { name: "Билеты" }).getByRole("article");
  const empty = page.getByRole("heading", { name: "У вас пока нет билетов" });
  await expect(tickets.first().or(empty)).toBeVisible();
  while ((await tickets.count()) > 0) {
    const before = await tickets.count();
    await tickets.first().getByRole("button", { name: "Отменить бронь" }).click();
    await tickets.first().getByRole("button", { name: "Да, отменить" }).click();
    await expect(tickets).toHaveCount(before - 1);
  }
}

test("гость видит место и цену и может войти или бронировать без регистрации", async ({ page }) => {
  await page.goto("/afisha");
  await page.getByRole("article").first().click();
  await expect(page).toHaveURL(/\/events\/[^/?]+$/);
  await freeSeats(page).first().click();
  await expect(page.getByText("Сервисный сбор 15%")).toBeVisible();
  await expect(page.getByRole("link", { name: "Войти, чтобы забронировать" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Забронировать без регистрации" })).toBeVisible();
});

test("гость бронирует без регистрации и отменяет бронь", async ({ page }) => {
  await page.goto("/afisha");
  await page.getByRole("article").first().click();
  const seat = await readSeat(page, 0);
  await seat.seat.click();
  await page.getByRole("button", { name: "Забронировать без регистрации" }).click();
  await expect(page).toHaveURL(/\/tickets\?done=booked$/);
  await expect(page.getByText("билеты сохранены только в этом браузере")).toBeVisible();
  const tickets = page.getByRole("list", { name: "Билеты" }).getByRole("article");
  await expect(tickets).toHaveCount(1);
  await expect(tickets.first()).toContainText(seatText(seat.row, seat.num));
  // Убираем за собой: место снова свободно
  await tickets.first().getByRole("button", { name: "Отменить бронь" }).click();
  await tickets.first().getByRole("button", { name: "Да, отменить" }).click();
  await expect(page.getByRole("heading", { name: "У вас пока нет билетов" })).toBeVisible();
});

test("зритель бронирует место, меняет его и отменяет бронь", async ({ page }) => {
  test.skip(!email || !password, "Нет тестового аккаунта: добавьте E2E_EMAIL и E2E_PASSWORD в .env.local");
  await signIn(page);
  await cancelAllBookings(page);

  // Критерий 4.2: у зрителя нет вкладки «Админка»
  await expect(page.getByRole("link", { name: "Админка" })).toHaveCount(0);

  // 1.2 и 2.2: концерт из афиши, свободное место, цена со сбором
  await page.goto("/afisha");
  await page.getByRole("article").first().click();
  await expect(page).toHaveURL(/\/events\/[^/?]+$/);
  const eventUrl = page.url();
  const first = await readSeat(page, 0);
  await first.seat.click();
  await expect(page.getByRole("heading", { level: 2, name: `Ряд ${first.row}, место ${first.num}` })).toBeVisible();
  await expect(page.getByText("Сервисный сбор 15%")).toBeVisible();
  await expect(page.getByText("Итого")).toBeVisible();

  // 2.3: бронь появилась в «Моих билетах»
  await page.getByRole("button", { name: "Забронировать" }).click();
  await expect(page).toHaveURL(/\/tickets\?done=booked$/);
  await expect(page.getByText("Бронь создана — билет ниже.")).toBeVisible();
  const tickets = page.getByRole("list", { name: "Билеты" }).getByRole("article");
  await expect(tickets).toHaveCount(1);
  await expect(tickets.first()).toContainText(seatText(first.row, first.num));

  // 2.4: на схеме это место теперь занято, кнопка недоступна
  await page.goto(eventUrl);
  const takenSeat = page.getByRole("button", { name: new RegExp(`^Ряд ${first.row}, место ${first.num}, .*, занято$`) });
  await expect(takenSeat).toBeDisabled();

  // 3.1: смена места — та же бронь, новое место
  await page.goto("/tickets");
  await tickets.first().getByRole("link", { name: "Сменить место" }).click();
  await expect(page).toHaveURL(/\?move=/);
  const second = await readSeat(page, 0);
  expect(`${second.row}-${second.num}`).not.toBe(`${first.row}-${first.num}`);
  await second.seat.click();
  await page.getByRole("button", { name: "Перенести сюда" }).click();
  await expect(page).toHaveURL(/\/tickets\?done=moved$/);
  await expect(tickets).toHaveCount(1);
  await expect(tickets.first()).toContainText(seatText(second.row, second.num));
  await expect(tickets.first()).not.toContainText(seatText(first.row, first.num));

  // 3.2: без подтверждения бронь остаётся
  await tickets.first().getByRole("button", { name: "Отменить бронь" }).click();
  await tickets.first().getByRole("button", { name: "Нет" }).click();
  await expect(tickets).toHaveCount(1);

  // 3.3: после «Да, отменить» билетов нет
  await tickets.first().getByRole("button", { name: "Отменить бронь" }).click();
  await tickets.first().getByRole("button", { name: "Да, отменить" }).click();
  await expect(page.getByText("Бронь отменена — место снова свободно.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "У вас пока нет билетов" })).toBeVisible();
});
