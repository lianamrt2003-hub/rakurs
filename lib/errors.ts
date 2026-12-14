// Перевод ошибок базы и входа на язык интерфейса: пользователь не должен видеть
// «violates», «duplicate key» или «PGRST…», а должен понимать, что делать дальше.

type AnyError = { code?: string; message?: string; status?: number } | null | undefined;

function text(err: AnyError): string {
  return `${err?.code ?? ""} ${err?.message ?? ""}`;
}

export function isNetworkError(err: AnyError): boolean {
  return /Failed to fetch|NetworkError|Load failed|fetch failed/i.test(err?.message ?? "");
}

export function bookingErrorMessage(err: AnyError): string {
  const t = text(err);
  if (isNetworkError(err)) return "Нет связи с сервером. Проверьте интернет и нажмите ещё раз.";
  if (t.includes("LIMIT_3"))
    return "Можно забронировать не больше 3 мест на один концерт. Отмените лишнюю бронь в «Моих билетах».";
  if (t.includes("EVENT_PAST")) return "Этот концерт уже прошёл — бронировать на него нельзя.";
  if (t.includes("OTHER_EVENT")) return "Перенести бронь можно только на место того же концерта.";
  if (t.includes("SEAT_NOT_FOUND")) return "Такого места нет. Обновите страницу и выберите место заново.";
  if (t.includes("NOT_FOUND")) return "Бронь не найдена — возможно, её уже отменили. Обновите страницу.";
  if (err?.code === "23505") return "Это место только что заняли. Выберите другое свободное место.";
  if (err?.code === "42501" || err?.code === "PGRST301" || err?.status === 401)
    return "Сессия истекла. Войдите снова и повторите действие.";
  return "Не удалось сохранить бронь. Обновите страницу и попробуйте ещё раз.";
}

export function authErrorMessage(err: AnyError): string {
  const t = text(err);
  if (isNetworkError(err)) return "Нет связи с сервером. Проверьте интернет и попробуйте снова.";
  if (/invalid login credentials/i.test(t)) return "Неверная почта или пароль. Проверьте их и попробуйте снова.";
  if (/email not confirmed/i.test(t)) return "Почта не подтверждена. Откройте письмо от Ракурса и нажмите ссылку в нём.";
  if (/already registered|already been registered|user_already_exists/i.test(t))
    return "Эта почта уже зарегистрирована. Войдите с её паролем.";
  if (/password should|weak_password|weak password/i.test(t))
    return "Пароль слишком простой: нужно не меньше 6 символов.";
  if (/anonymous sign-ins are disabled|anonymous_provider_disabled/i.test(t))
    return "Бронь без регистрации сейчас недоступна. Войдите или зарегистрируйтесь.";
  if (/signups? not allowed|signup_disabled/i.test(t)) return "Регистрация сейчас закрыта. Попробуйте позже.";
  if (/email_address_invalid|invalid.*email|email.*invalid/i.test(t))
    return "Похоже, в адресе почты ошибка. Проверьте его.";
  if (/rate limit|too many/i.test(t)) return "Слишком много попыток. Подождите минуту и попробуйте снова.";
  return "Не удалось войти. Попробуйте ещё раз через минуту.";
}

export function eventErrorMessage(err: AnyError): string {
  if (isNetworkError(err)) return "Нет связи с сервером. Проверьте интернет и сохраните ещё раз.";
  if (err?.code === "23514")
    return "Проверьте поля: название и площадка — до 100 символов, цена — от 100 до 100 000 ₽, описание — до 500 символов.";
  if (err?.code === "42501") return "Добавлять концерты может только организатор. Войдите под его аккаунтом.";
  return "Не удалось сохранить концерт. Попробуйте ещё раз.";
}

export function loadErrorMessage(err: AnyError): string {
  if (isNetworkError(err)) return "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.";
  return "Сервер не ответил. Попробуйте ещё раз через минуту.";
}
