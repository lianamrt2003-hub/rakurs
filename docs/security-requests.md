## Запросы в обход интерфейса

Дата прогона: 2026-12-13T22:48:34.031Z. Концерт: `live-music-evening`. Скрипт: `scripts/security-check.mjs`.

### 1. Без входа: чтение броней

```http
GET /rest/v1/bookings?select=*
apikey: <PUBLISHABLE_KEY>
```

Кто: без входа. Ожидали: отказ — роли anon доступ к bookings не выдан.

Ответ:

```json
HTTP 401
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.bookings TO anon;","message":"permission denied for table bookings"}
```

### 2. Без входа: афиша (справочные данные открыты)

```http
GET /rest/v1/events?select=id,title&order=starts_at
apikey: <PUBLISHABLE_KEY>
```

Кто: без входа. Ожидали: 200 и список концертов.

Ответ:

```json
HTTP 200
[{"id":"film-music-orchestra","title":"Камерный оркестр. Музыка из кино"},{"id":"new-year-jazz","title":"Новогодний джаз"},{"id":"live-music-evening","title":"Вечер живой музыки"}]
```

### 3. Зритель А бронирует место

```http
POST /rest/v1/bookings
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_A>

{"seat_id":"93c9220f-2f3c-48eb-b83c-35ebfa857e8c"}
```

Кто: Authorization: Bearer <TOKEN_A>. Ожидали: 201 и новая бронь с user_id А.

Ответ:

```json
HTTP 201
[{"id":"af5b0303-a281-4904-a8f6-247e16e8c42e","user_id":"12607b00-b94d-45fe-be38-de0f2a9e41be","seat_id":"93c9220f-2f3c-48eb-b83c-35ebfa857e8c","event_id":"live-music-evening","created_at":"2026-12-13T22:48:35.255255+00:00"}]
```

### 4. Зритель Б читает брони (А уже забронировал)

```http
GET /rest/v1/bookings?select=*
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_B>
```

Кто: Authorization: Bearer <TOKEN_B>. Ожидали: 200 и [] — чужие брони не видны.

Ответ:

```json
HTTP 200
[]
```

### 5. Зритель Б читает бронь А по id

```http
GET /rest/v1/bookings?select=*&id=eq.af5b0303-a281-4904-a8f6-247e16e8c42e
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_B>
```

Кто: Authorization: Bearer <TOKEN_B>. Ожидали: 200 и [].

Ответ:

```json
HTTP 200
[]
```

### 6. Зритель Б меняет бронь А (PATCH)

```http
PATCH /rest/v1/bookings?id=eq.af5b0303-a281-4904-a8f6-247e16e8c42e
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_B>

{"seat_id":"a5bf0c94-95be-4834-884f-d3f2256ecb12"}
```

Кто: Authorization: Bearer <TOKEN_B>. Ожидали: 200 и [] — ни одна строка не изменена.

Ответ:

```json
HTTP 200
[]
```

### 7. Зритель Б удаляет бронь А (DELETE)

```http
DELETE /rest/v1/bookings?id=eq.af5b0303-a281-4904-a8f6-247e16e8c42e
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_B>
```

Кто: Authorization: Bearer <TOKEN_B>. Ожидали: 200 и [] — ничего не удалено.

Ответ:

```json
HTTP 200
[]
```

### 8. Зритель Б создаёт бронь на имя А (подмена user_id)

```http
POST /rest/v1/bookings
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_B>

{"seat_id":"a5bf0c94-95be-4834-884f-d3f2256ecb12","user_id":"12607b00-b94d-45fe-be38-de0f2a9e41be"}
```

Кто: Authorization: Bearer <TOKEN_B>. Ожидали: отказ 42501 — колонку user_id передавать нельзя.

Ответ:

```json
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT INSERT ON public.bookings TO authenticated;","message":"permission denied for table bookings"}
```

### 9. Зритель Б бронирует место, уже занятое А

```http
POST /rest/v1/bookings
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_B>

{"seat_id":"93c9220f-2f3c-48eb-b83c-35ebfa857e8c"}
```

Кто: Authorization: Bearer <TOKEN_B>. Ожидали: отказ 23505 — одно место, одна бронь.

Ответ:

```json
HTTP 409
{"code":"23505","details":null,"hint":null,"message":"duplicate key value violates unique constraint \"bookings_seat_id_key\""}
```

### 10. Зритель Б назначает себе роль организатора

```http
PATCH /rest/v1/profiles?id=eq.30f6207d-6817-4952-9d2b-e365ac9f9908
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_B>

{"role":"organizer"}
```

Кто: Authorization: Bearer <TOKEN_B>. Ожидали: отказ 42501 permission denied for table profiles.

Ответ:

```json
HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT UPDATE ON public.profiles TO authenticated;","message":"permission denied for table profiles"}
```

### 11. Зритель Б читает профили

```http
GET /rest/v1/profiles?select=id,role
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_B>
```

Кто: Authorization: Bearer <TOKEN_B>. Ожидали: 200 и только своя строка.

Ответ:

```json
HTTP 200
[{"id":"30f6207d-6817-4952-9d2b-e365ac9f9908","role":"viewer"}]
```

### 12. Зритель Б добавляет концерт

```http
POST /rest/v1/events
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_B>

{"title":"Взлом","venue":"—","starts_at":"2027-01-10T19:00:00+03:00","price_from":1000}
```

Кто: Authorization: Bearer <TOKEN_B>. Ожидали: отказ — политика RLS пускает только организатора.

Ответ:

```json
HTTP 403
{"code":"42501","details":null,"hint":null,"message":"new row violates row-level security policy for table \"events\""}
```

### 13. Зритель А: вторая бронь на тот же концерт

```http
POST /rest/v1/bookings
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_A>

{"seat_id":"a5bf0c94-95be-4834-884f-d3f2256ecb12"}
```

Кто: Authorization: Bearer <TOKEN_A>. Ожидали: 201.

Ответ:

```json
HTTP 201
[{"id":"c8352937-4f34-403f-8dfe-aaf959b5e533","user_id":"12607b00-b94d-45fe-be38-de0f2a9e41be","seat_id":"a5bf0c94-95be-4834-884f-d3f2256ecb12","event_id":"live-music-evening","created_at":"2026-12-13T22:48:38.591817+00:00"}]
```

### 14. Зритель А: третья бронь

```http
POST /rest/v1/bookings
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_A>

{"seat_id":"07ce20e9-90ac-4744-98d4-a21ebe22453c"}
```

Кто: Authorization: Bearer <TOKEN_A>. Ожидали: 201.

Ответ:

```json
HTTP 201
[{"id":"fd5532ca-a142-49fb-817c-1b4e798321e7","user_id":"12607b00-b94d-45fe-be38-de0f2a9e41be","seat_id":"07ce20e9-90ac-4744-98d4-a21ebe22453c","event_id":"live-music-evening","created_at":"2026-12-13T22:48:38.891848+00:00"}]
```

### 15. Зритель А: четвёртая бронь в обход интерфейса

```http
POST /rest/v1/bookings
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_A>

{"seat_id":"d595dd1c-5aed-4332-ac3c-482436efb70b"}
```

Кто: Authorization: Bearer <TOKEN_A>. Ожидали: отказ LIMIT_3 — триггер в базе.

Ответ:

```json
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"LIMIT_3"}
```

### 16. Зритель А переносит бронь на другой концерт

```http
PATCH /rest/v1/bookings?id=eq.af5b0303-a281-4904-a8f6-247e16e8c42e
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_A>

{"seat_id":"c5cf2692-af62-480a-a0e1-60d8fff55f4b"}
```

Кто: Authorization: Bearer <TOKEN_A>. Ожидали: отказ OTHER_EVENT — триггер в базе.

Ответ:

```json
HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"OTHER_EVENT"}
```

### 17. Организатор читает все брони

```http
GET /rest/v1/bookings?select=id,user_id,seat_id,event_id,created_at&event_id=eq.live-music-evening
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_ORG>
```

Кто: Authorization: Bearer <TOKEN_ORG>. Ожидали: 200 и брони А — только id, без почты и имён.

Ответ:

```json
HTTP 200
[{"id":"af5b0303-a281-4904-a8f6-247e16e8c42e","user_id":"12607b00-b94d-45fe-be38-de0f2a9e41be","seat_id":"93c9220f-2f3c-48eb-b83c-35ebfa857e8c","event_id":"live-music-evening","created_at":"2026-12-13T22:48:35.255255+00:00"},{"id":"c8352937-4f34-403f-8dfe-aaf959b5e533","user_id":"12607b00-b94d-45fe-be38-de0f2a9e41be","seat_id":"a5bf0c94-95be-4834-884f-d3f2256ecb12","event_id":"live-music-evening",…
```

### 18. Организатор не видит чужие профили

```http
GET /rest/v1/profiles?select=id,role
apikey: <PUBLISHABLE_KEY>
Authorization: Bearer <TOKEN_ORG>
```

Кто: Authorization: Bearer <TOKEN_ORG>. Ожидали: 200 и только своя строка.

Ответ:

```json
HTTP 200
[{"id":"039961db-8349-4709-b1c3-35c8a9159dfc","role":"organizer"}]
```

