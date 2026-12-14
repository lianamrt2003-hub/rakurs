// Next.js сам подключает этот файл в браузере. Здесь включаем отправку ошибок в GlitchTip.
import * as Sentry from "@sentry/nextjs";
import { GLITCHTIP_DSN } from "@/lib/monitoring";

Sentry.init({
  dsn: GLITCHTIP_DSN,
  // Только собранный сайт; e2e-тесты собирают его с NEXT_PUBLIC_DISABLE_MONITORING=true, чтобы не слать ошибки из тестов
  enabled: process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_DISABLE_MONITORING !== "true",
  tracesSampleRate: 0,
});
