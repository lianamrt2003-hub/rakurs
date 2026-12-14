import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

// Скриншоты для КТ-2: каждый экран во всех состояниях на 375 px,
// главный экран (афиша) во всех состояниях и остальные в успехе — ещё на 768 и 1440 px.
// Имя файла: docs/screens/<экран>-<состояние>-<ширина>.png
const screens = [
  { name: "afisha", path: "/afisha", main: true },
  { name: "event", path: "/events/live-music-evening", main: false },
  { name: "tickets", path: "/tickets", main: false },
];
const states = ["success", "loading", "empty", "error"] as const;
const widths = [375, 768, 1440];

for (const screen of screens) {
  for (const width of widths) {
    for (const state of states) {
      if (width !== 375 && !screen.main && state !== "success") continue;
      test(`${screen.name}-${state}-${width}: без горизонтальной прокрутки`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`${screen.path}?state=${state}`);
        await page.evaluate(() => document.fonts.ready);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        // Баг из docs/bugs.md: «успех» снимаем только после ответа базы, а не во время загрузки
        if (state === "success") {
          await expect(page.getByRole("status"), "на снимке «успех» ещё идёт загрузка").toHaveCount(0);
        }
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(overflow).toBe(false);
        // Растягиваем окно на всю высоту страницы: так прилипающее нижнее меню
        // окажется в конце снимка, как на телефоне после прокрутки вниз.
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        await page.setViewportSize({ width, height: Math.max(900, height) });
        await mkdir("docs/screens", { recursive: true });
        await page.screenshot({ path: `docs/screens/${screen.name}-${state}-${width}.png` });
      });
    }
  }
}
