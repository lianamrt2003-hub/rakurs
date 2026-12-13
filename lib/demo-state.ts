// Учебный переключатель состояний экрана: /afisha?state=loading и т. п.
export type DemoState = "success" | "loading" | "empty" | "error";

// Неизвестное, пустое или повторённое значение даёт success.
export function parseDemoState(value: string | string[] | undefined): DemoState {
  if (value === "loading" || value === "empty" || value === "error") return value;
  return "success";
}

/** Состояние, заданное адресом, или null — тогда экран показывает настоящий ответ базы */
export function forcedState(value: string | string[] | undefined): DemoState | null {
  const state = parseDemoState(value);
  return state === "success" ? null : state;
}
