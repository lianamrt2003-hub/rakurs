import { test, expect } from "@playwright/test";

// Подбор мест в e2e идёт без модели: сервер собран с LLM_MODE=fixture (playwright.config.ts).
// Настоящие ответы GigaChat проверяются по docs/llm-evals.md.
test("подбор мест словами: предложения ведут к месту на схеме", async ({ page }) => {
  await page.goto("/afisha");
  await page.getByRole("article").first().click();
  await page.getByLabel("Пожелание к месту").fill("Хочу видеть сцену целиком");
  await page.getByRole("button", { name: "Подобрать места" }).click();
  const cards = page.getByRole("list", { name: "Предложенные места" }).getByRole("listitem");
  await expect(cards).toHaveCount(2);
  const title = (await cards.first().locator("p").first().textContent()) ?? "";
  await cards.first().getByRole("button", { name: "Показать на схеме" }).click();
  await expect(page.getByRole("heading", { level: 2, name: title.trim() })).toBeVisible();
  await expect(page.getByText("Сервисный сбор 15%")).toBeVisible();
});

test("подбор мест: таймаут показывает ручной путь", async ({ page }) => {
  await page.goto("/events/live-music-evening?llm=timeout");
  await expect(page.getByText("ИИ не успел ответить за 15 секунд.")).toBeVisible();
  await expect(page.getByText("Выберите место на схеме ниже — это работает всегда.")).toBeVisible();
});
