import { test, expect } from "@playwright/test";

test("главная открывает афишу с тремя концертами по дате", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/afisha$/);
  await expect(page.getByRole("heading", { level: 1, name: "Афиша" })).toBeVisible();
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText("Камерный оркестр. Музыка из кино");
});

test("серверный маршрут отвечает без ключей", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  expect((await response.json()).ok).toBe(true);
});

test("афиша: загрузка, пусто и ошибка по адресу, «Повторить» возвращает концерты", async ({ page }) => {
  await page.goto("/afisha?state=loading");
  await expect(page.getByRole("status")).toHaveText("Загружаем афишу…");
  await expect(page.locator("[data-skeleton]")).toHaveCount(3);

  await page.goto("/afisha?state=empty");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Концертов пока нет");
  await expect(page.getByRole("link", { name: "Обновить афишу" })).toBeVisible();

  await page.goto("/afisha?state=error");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Не удалось загрузить афишу");
  await page.getByRole("button", { name: "Повторить" }).click();
  await expect(page).toHaveURL(/\/afisha\?state=success$/);
  await expect(page.getByRole("article")).toHaveCount(3);
});
