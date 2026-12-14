import { describe, expect, it } from "vitest";
import { authErrorMessage, bookingErrorMessage, eventErrorMessage } from "@/lib/errors";

describe("ошибки базы переводятся на язык интерфейса", () => {
  it("лимит 3 места", () => {
    expect(bookingErrorMessage({ code: "P0001", message: "LIMIT_3" })).toContain("не больше 3 мест");
  });
  it("место уже заняли (unique)", () => {
    expect(
      bookingErrorMessage({ code: "23505", message: 'duplicate key value violates unique constraint "bookings_seat_id_key"' }),
    ).toContain("только что заняли");
  });
  it("нет сети", () => {
    expect(bookingErrorMessage({ message: "TypeError: Failed to fetch" })).toContain("Нет связи");
  });
  it("сырой текст базы не показывается", () => {
    const shown = [
      bookingErrorMessage({ code: "XX000", message: "violates something PGRST116" }),
      eventErrorMessage({ code: "23514", message: "violates check constraint" }),
    ];
    for (const msg of shown) expect(msg).not.toMatch(/violates|duplicate key|PGRST/);
  });
  it("неверный пароль", () => {
    expect(authErrorMessage({ message: "Invalid login credentials" })).toBe(
      "Неверная почта или пароль. Проверьте их и попробуйте снова.",
    );
  });
  it("регистрация: почта уже занята", () => {
    expect(authErrorMessage({ code: "user_already_exists", message: "User already registered" })).toBe(
      "Эта почта уже зарегистрирована. Войдите с её паролем.",
    );
  });
  it("регистрация: слабый пароль", () => {
    expect(authErrorMessage({ message: "Password should be at least 6 characters." })).toContain("не меньше 6 символов");
  });
});
