// Учебный переключатель состояний экрана: /afisha?state=loading и т. п.
export type DemoState = "success" | "loading" | "empty" | "error";

// Неизвестное, пустое или повторённое значение даёт success.
export function parseDemoState(value: string | string[] | undefined): DemoState {
  if (value === "loading" || value === "empty" || value === "error") return value;
  return "success";
}
