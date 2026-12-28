# API reference

Base URL: `/api`. Request and response bodies are JSON.

Errors look like `{ "error": "message" }`. Invalid input returns `400` with a `details` list of
`{ "field", "message" }`.

The auth endpoints marked "rate limited" allow 20 requests per 15 minutes per IP address, then
return `429`. Register and login share one count; forgot and reset password share another.

## Health

### Health check
`GET /api/health` (no auth)

Response: `200 OK`
```json
{ "status": "ok" }
```

## Auth

The refresh token is an `httpOnly` cookie named `refresh_token`, valid for 30 days and replaced on
every use. The access token is valid for 15 minutes.

### Register
`POST /api/auth/register` (no auth, rate limited)

Request (`timezone` is optional, default `UTC`; password: at least 8 characters, at most 72 bytes):
```json
{ "email": "ana@example.com", "password": "correct horse", "displayName": "Ana", "timezone": "Europe/Lisbon" }
```

Response: `201 Created`, sets the cookie. `409` if the email is already registered.
```json
{
  "user": { "id": "uuid", "email": "ana@example.com", "displayName": "Ana", "timezone": "Europe/Lisbon", "createdAt": "2026-12-26T10:00:00.000Z" },
  "accessToken": "jwt"
}
```

### Log in
`POST /api/auth/login` (no auth, rate limited)

Request:
```json
{ "email": "ana@example.com", "password": "correct horse" }
```

Response: `200 OK`, same body and cookie as register. `401` for a wrong email or password.

### Refresh
`POST /api/auth/refresh` (refresh cookie)

Response: `200 OK`, sets a new cookie. `401` if the token is missing, expired or already used. Using
a token twice ends the whole session.
```json
{ "accessToken": "jwt" }
```

### Log out
`POST /api/auth/logout` (refresh cookie)

Response: `204 No Content`, clears the cookie.

### Forgot password
`POST /api/auth/forgot-password` (no auth, rate limited)

Request:
```json
{ "email": "ana@example.com" }
```

Response: `202 Accepted`, the same whether or not the account exists. If it does, a link
`APP_URL/reset-password#token=...` is emailed. It is valid for 1 hour, and only the newest link
works.
```json
{ "message": "If an account exists, we have sent a reset link." }
```

### Reset password
`POST /api/auth/reset-password` (no auth, rate limited)

Request:
```json
{ "token": "token-from-the-link", "password": "new password" }
```

Response: `204 No Content`. All sessions end, so the user must log in again; an access token already
issued keeps working until it expires. `400` if the link is invalid, used or expired.

## Users

All three need `Authorization: Bearer <accessToken>` and return `401` without a valid one.

### Get my profile
`GET /api/users/me` (requires auth)

Response: `200 OK`
```json
{ "user": { "id": "uuid", "email": "ana@example.com", "displayName": "Ana", "timezone": "Europe/Lisbon", "createdAt": "2026-12-26T10:00:00.000Z" } }
```

### Update my profile
`PATCH /api/users/me` (requires auth)

Request (send one or both; any other field is rejected with `400`):
```json
{ "displayName": "Ana B", "timezone": "Europe/Lisbon" }
```

Response: `200 OK`, same body as get.

### Delete my account
`DELETE /api/users/me` (requires auth, rate limited: 20 requests per 15 minutes per IP address)

Permanently deletes the account and all of its data.

Request:
```json
{ "password": "correct horse" }
```

Response: `204 No Content`, clears the refresh cookie. `403` if the password is wrong.

## Symptoms and habits

All need authentication. Built-in items can be hidden but not changed (`403`). Another user's item
returns `404`. `/api/habits` works like `/api/symptoms`.

### List
`GET /api/symptoms`, `GET /api/habits` (requires auth)

Response: `200 OK`, built-in and own items. Deleted items are left out.
```json
{ "symptoms": [{ "id": "uuid", "name": "Headache", "category": "pain", "isCustom": false, "hidden": false }] }
```
A habit has `trackingType` (`boolean`, `numeric` or `duration`) and `unit` instead of `category`.

### Create
`POST /api/symptoms`, `POST /api/habits` (requires auth)

Request (`category` and `unit` are optional):
```json
{ "name": "Tinnitus", "category": "neurological" }
```
```json
{ "name": "Walk", "trackingType": "duration", "unit": "minutes" }
```

Response: `201 Created`, `{ "symptom": { ... } }` or `{ "habit": { ... } }`

### Update
`PATCH /api/symptoms/:id`, `PATCH /api/habits/:id` (requires auth)

Request (`name` and `category`, or `name` and `unit`; the tracking type cannot change):
```json
{ "name": "Ringing ears" }
```

Response: `200 OK`, same body as create.

### Delete
`DELETE /api/symptoms/:id`, `DELETE /api/habits/:id` (requires auth)

Response: `204 No Content`. An item with logs is deactivated instead, to keep the history.

### Hide and unhide
`POST /api/symptoms/:id/hide`, `DELETE /api/symptoms/:id/hide`, and the same for habits (requires
auth). Built-in items only.

Response: `204 No Content`

## Medications

All need authentication. Another user's medication returns `404`.

`GET /api/medications` returns `{ "medications": [...] }`, without deleted ones.

`POST /api/medications` (`dosage` and `frequency` are optional free text) returns `201 Created`:
```json
{ "name": "Ibuprofen", "dosage": "400mg", "frequency": "twice daily" }
```
```json
{ "medication": { "id": "uuid", "name": "Ibuprofen", "dosage": "400mg", "frequency": "twice daily", "createdAt": "2026-12-28T10:00:00.000Z" } }
```

`PATCH /api/medications/:id` changes any of those three fields (`null` clears `dosage` or
`frequency`) and returns `200 OK`.

`DELETE /api/medications/:id` returns `204 No Content`. A medication with logs is deactivated instead.

## Symptom and mood logs

All need authentication. Another user's log returns `404`.

`loggedAt` is an ISO 8601 time with an offset, and defaults to now. `startDate` and `endDate` are
`YYYY-MM-DD` calendar days in the user's timezone; both are included and both are optional.

### List
`GET /api/symptom-logs?startDate=&endDate=&limit=50&offset=0` (`limit` at most 100)

`GET /api/mood-logs?startDate=&endDate=`

Response: `200 OK`, newest first
```json
{ "symptomLogs": [{ "id": "uuid", "symptomId": "uuid", "symptom": { "name": "Headache" }, "severity": 7, "notes": null, "loggedAt": "2026-12-28T10:00:00.000Z" }], "total": 1 }
```
```json
{ "moodLogs": [{ "id": "uuid", "moodScore": 4, "energyLevel": 2, "stressLevel": null, "notes": null, "loggedAt": "2026-12-28T10:00:00.000Z" }] }
```

### Create
`POST /api/symptom-logs` (`severity` 1-10) and `POST /api/mood-logs` (scores 1-5; energy and stress
are optional)
```json
{ "symptomId": "uuid", "severity": 7, "notes": "Started after lunch" }
```
```json
{ "moodScore": 4, "energyLevel": 2 }
```

Response: `201 Created`, `{ "symptomLog": { ... } }` or `{ "moodLog": { ... } }`

### Update and delete
`PATCH /api/symptom-logs/:id`, `PATCH /api/mood-logs/:id`: any field except `symptomId`
(`200 OK`). `DELETE` on the same paths returns `204 No Content`.

## Medication and habit logs

Same rules as symptom and mood logs: authentication, `loggedAt`, `startDate`, `endDate`, newest
first, and `404` for another user's log.

`GET /api/medication-logs` returns `{ "medicationLogs": [...] }` and `GET /api/habit-logs` returns
`{ "habitLogs": [...] }`. Each log includes its medication's or habit's name.

`POST /api/medication-logs` (`takenAt` and `notes` are optional):
```json
{ "medicationId": "uuid", "taken": true, "takenAt": "2026-12-28T08:00:00Z" }
```

`POST /api/habit-logs` needs exactly the value that matches the habit's `trackingType`:
`valueBoolean`, `valueNumeric` (0 to 100000) or `valueDuration` (whole minutes, 0 to 1440). Anything
else is `400`.
```json
{ "habitId": "uuid", "valueDuration": 450 }
```

Both return `201 Created` with `{ "medicationLog": { ... } }` or `{ "habitLog": { ... } }`.

`PATCH /:id` changes any field except `medicationId` or `habitId` (`200 OK`). `DELETE /:id` returns
`204 No Content`.
