# 03 — API Specification

Base path: `/api`. JSON in, JSON out. Auth header: `Authorization: Bearer <jwt>`.

## 1. Conventions

**Error format (every error, no exceptions):**
```json
{ "error": { "code": "INSUFFICIENT_SEATS", "message": "Only 3 seats are available.", "details": [] } }
```
`details` is optional (used for field-level validation errors: `[{ "field": "tickets", "message": "..." }]`).

| Status | Used for |
|---|---|
| 200 | OK |
| 201 | Created (register, create event, book) |
| 204 | Deleted (no body) |
| 400 | Validation error (`VALIDATION_ERROR`) |
| 401 | Missing/invalid/expired token, or bad login (`UNAUTHORIZED`, `INVALID_CREDENTIALS`) |
| 403 | Logged in but not allowed (`FORBIDDEN`) |
| 404 | Resource not found (`NOT_FOUND`) |
| 409 | Business-rule conflict (see codes below) |

**Business error codes (409 unless noted):** `EMAIL_ALREADY_REGISTERED`, `EVENT_CODE_ALREADY_EXISTS`, `INSUFFICIENT_SEATS` (includes sold out), `EVENT_ALREADY_STARTED`, `BOOKING_ALREADY_CANCELLED`, `EVENT_HAS_ACTIVE_BOOKINGS`, `SEAT_CAPACITY_EXCEEDED`.

**Money:** `priceMinor`, `unitPriceMinor`, `totalPriceMinor` are integers in paise (₹1 = 100). **Dates:** ISO-8601 UTC strings.

**Order of checks (consistent everywhere):** authenticate (401) → role (403) → validate body/params (400) → load resource (404) → ownership (403) → business rules (409).

**Route order gotcha:** declare `GET /api/events/search` **before** `GET /api/events/:id`-style routes.

## 2. Resource shapes

```json
// Event
{ "id": "uuid", "code": "CONC-001", "name": "Arijit Live", "venue": "Narendra Modi Stadium",
  "category": "CONCERT", "startsAt": "2026-12-25T13:30:00.000Z", "priceMinor": 150000,
  "totalSeats": 500, "seatsAvailable": 120, "imageUrl": null }

// Booking
{ "id": "uuid", "eventId": "uuid", "tickets": 2, "unitPriceMinor": 150000, "totalPriceMinor": 300000,
  "bookedAt": "2026-12-11T10:00:00.000Z", "cancelledAt": null, "status": "CONFIRMED" }

// Booking in "my bookings" list (adds event summary + cancellable flag)
{ ...Booking, "cancellable": true,
  "event": { "id": "uuid", "code": "CONC-001", "name": "...", "venue": "...", "category": "CONCERT", "startsAt": "...", "imageUrl": null } }
```
`cancellable` = `status === CONFIRMED && event.startsAt > now`, computed on the server so the UI and API never disagree.

## 3. Auth

### POST /api/auth/register — public
Body: `{ "name": string(1–80), "email": valid email, "password": string(>= 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char (not letter, digit, or space)) }`
- **201** `{ "user": { "id", "name", "email", "role": "USER" } }` (never include `passwordHash`)
- 400 invalid input · 409 `EMAIL_ALREADY_REGISTERED`
- Email trimmed + lowercased. Strict schema: any `role` (or unknown) field in the body is rejected with `400 VALIDATION_ERROR`.

### POST /api/auth/login — public
Body: `{ "email", "password" }`
- **200** `{ "token": "<jwt>", "user": { "id", "name", "email", "role" } }`
- 400 missing fields · 401 `INVALID_CREDENTIALS` (same message for unknown email and wrong password)

## 4. Events (all require login)

### POST /api/events — admin
Body (required: `code`, `name`, `venue`, `category`, `startsAt`, `priceMinor`, `totalSeats`; optional: `imageUrl`): `code` (1–30 chars), `name`, `venue`, `category` (`CONCERT|CONFERENCE|SPORTS|THEATRE`, accept lowercase and normalise), `startsAt` (ISO date in the future), `priceMinor` (integer `0..100_000_000`), `totalSeats` (integer `1..1_000_000`), `imageUrl` (`string | null`, max 500 chars trimmed; `https://` URL with host and no credentials, or relative `^/[^/\\]` path without backslashes/whitespace/control chars).
- **201** `{ "event": Event }` (`seatsAvailable = totalSeats`, `imageUrl` is `null` when omitted)
- 400 validation (incl. `startsAt` in the past, numeric limits exceeded, or invalid `imageUrl`) · 401 · 403 · 409 `EVENT_CODE_ALREADY_EXISTS`

### GET /api/events — any logged-in user
- **200** `{ "events": [Event, ...] }` — only events with `startsAt > now`, ordered by `startsAt` ascending.

### GET /api/events/search — any logged-in user
Query params (all optional, combine with AND): `name` (partial, case-insensitive), `venue` (partial, case-insensitive), `category` (normalised case-insensitively; invalid → 400), `dateFrom`, `dateTo` (ISO dates; inclusive; date-only `dateFrom` means `00:00:00.000Z` and date-only `dateTo` means `23:59:59.999Z` in UTC), `minPrice`, `maxPrice` (integers `0..100_000_000` in minor units, inclusive).
- **200** `{ "events": [...] }` (empty array if nothing matches). Still limited to upcoming events. No params = same as the list endpoint.
- 400 invalid category, unparsable/out-of-range dates/numbers (`> 100_000_000`), `dateFrom > dateTo`, `minPrice > maxPrice`.

### PUT /api/events/:id — admin
Body: any subset (at least one) of `code, name, venue, category, startsAt, priceMinor, imageUrl` (`priceMinor` `0..100_000_000`; `imageUrl` may be set to `null` to remove the poster). **Strict schema: seat fields (`totalSeats`, `seatsAvailable`) or unknown fields are rejected with `400 VALIDATION_ERROR`.**
- **200** `{ "event": Event }` · 400 · 401 · 403 · 404 · 409 `EVENT_CODE_ALREADY_EXISTS` (an event keeping its **own** code is fine) · 409 `EVENT_ALREADY_STARTED` (cannot update an event that has already started)
- Changing the price does **not** change existing bookings (they hold a snapshot).
- If `startsAt` is provided it must be in the future.

### DELETE /api/events/:id — admin
- **204** · 401 · 403 · 404
- 409 `EVENT_HAS_ACTIVE_BOOKINGS` if any booking is `CONFIRMED`.

### POST /api/events/:id/add-seats — admin
Body: `{ "seats": integer 1..1_000_000 }`
- **200** `{ "event": Event }` (`totalSeats` and `seatsAvailable` both increase by `seats`)
- 400 invalid seats · 401 · 403 · 404 · 409 `EVENT_ALREADY_STARTED` · 409 `SEAT_CAPACITY_EXCEEDED` (if `totalSeats + seats > 1_000_000`, enforced atomically)

## 5. Bookings (all require login)

### POST /api/events/:id/book
Body: `{ "tickets": integer 1..1_000_000 }` — reject `0`, negatives, decimals, strings, `null`, missing, or values above `1_000_000`.
- **201** `{ "booking": Booking }`. Effects: `seatsAvailable -= tickets`; `unitPriceMinor` = event price now; `totalPriceMinor = unitPriceMinor × tickets`; `status = CONFIRMED`; `bookedAt = now`.
- 400 `VALIDATION_ERROR` · 401 · 404 event not found
- 409 `EVENT_ALREADY_STARTED` · 409 `INSUFFICIENT_SEATS` (asked for more than available, or sold out)
- On **any** error the seat count is unchanged.
- Booking exactly the remaining seats is allowed (seats become 0).

### GET /api/bookings/me
- **200** `{ "bookings": [BookingWithEvent, ...] }` — only the caller's, newest `bookedAt` first, includes cancelled ones.

### POST /api/bookings/:id/cancel
No body.
- **200** `{ "booking": Booking }` (`status = CANCELLED`, `cancelledAt` set) and the event's `seatsAvailable += tickets`.
- 401 · 404 booking not found · **403 not the owner** (seats unchanged)
- 409 `BOOKING_ALREADY_CANCELLED` (seats not restored a second time) · 409 `EVENT_ALREADY_STARTED`

## 6. Utility

`GET /api/health` → `200 { "status": "ok" }` (public; used by deployment checks).
