import { defineConfig, devices } from "@playwright/test";

// Локально адрес базы и тестовый аккаунт берутся из .env.local, в CI — из GitHub Secrets.
try {
  process.loadEnvFile(".env.local");
} catch {
  // файла нет (например, в CI) — переменные уже есть в окружении
}

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Тесты идут на готовой сборке: next dev на лету иногда отдаёт
    // «Unexpected end of JSON input» и роняет случайные тесты.
    command: "npm run build && npm run start -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 240000,
    env: { COURSE_DEMO: "true", LLM_MODE: "fixture", NEXT_PUBLIC_DISABLE_MONITORING: "true" },
  },
});
