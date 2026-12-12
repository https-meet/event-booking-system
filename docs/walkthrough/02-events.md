# Events Management & Search (E-03, E-04, E-05, E-06, E-07, E-09, BR-01)

## What it does (plain English)
Authenticated users can list all upcoming events (`startsAt > now`) sorted chronologically and search them by name, venue, category, date range, and price range. Admin users can create events (with unique case-normalized codes), update upcoming event details (without editing seat counts), delete events that have no confirmed bookings, and atomically add seats to upcoming events.

## Request/response example
Create Event (`POST /api/events` as `ADMIN`):
```json
// Request
{
  "code": " conc-001 ",
  "name": "Arijit Live",
  "venue": "Narendra Modi Stadium",
  "category": "concert",
  "startsAt": "2026-12-25T13:30:00.000Z",
  "priceMinor": 150000,
  "totalSeats": 500
}

// 201 Created
{
  "event": {
    "id": "9f1e...",
    "code": "CONC-001",
    "name": "Arijit Live",
    "venue": "Narendra Modi Stadium",
    "category": "CONCERT",
    "startsAt": "2026-12-25T13:30:00.000Z",
    "priceMinor": 150000,
    "totalSeats": 500,
    "seatsAvailable": 500
  }
}
```

## Files involved
- `backend/src/modules/events/event.types.ts` → Domain types (`EventCategory`, `EventRecord`, `PublicEvent`, search filters, delete outcomes).
- `backend/src/modules/events/event.repository.ts` → `EventRepository` interface and `PrismaEventRepository` (atomic delete, atomic `addSeats`, `P2002` → `409`).
- `backend/src/modules/events/event-search.ts` → Pure rule helpers (`normalizeEventCode`, `hasEventStarted`, `validateSearchFilters`).
- `backend/src/modules/events/events.schemas.ts` → Strict Zod schemas for create, update (rejects seat fields), add-seats, and search query params.
- `backend/src/modules/events/events.service.ts` → `EventService` enforcing all event lifecycle and uniqueness rules using injected `Clock`.
- `backend/src/modules/events/events.controller.ts` → Thin HTTP adapter wrapping single events in `{ event }` and lists in `{ events }`.
- `backend/src/modules/events/events.routes.ts` → Express router placing `GET /search` before `/:id`, guarding all routes with `authenticate` and admin mutations with `requireRole('ADMIN')`.
- `backend/src/shared/middleware/validate.ts` → Validates `req.query` into `res.locals.validatedQuery` without mutating Express 5's read-only `req.query`.
- `backend/tests/fakes/FakeEventRepository.ts` & `backend/tests/helpers/builders.ts` → In-memory repository double and `anEvent()` builder.

## Step-by-step flow
1. Every `/api/events` request passes `authenticate` (`401` if unauthenticated); admin endpoints also pass `requireRole('ADMIN')` (`403` for `USER`).
2. `validateBody` or `validateQuery` parses inputs with strict Zod schemas (`400 VALIDATION_ERROR` on invalid fields, unknown keys like `totalSeats` on `PUT`, inverted date/price ranges, etc.), storing parsed query values on `res.locals.validatedQuery`.
3. `EventsController` calls `EventService`:
   - `createEvent`: checks `startsAt > clock.now()`, normalizes `code`, checks uniqueness (`409 EVENT_CODE_ALREADY_EXISTS`), and sets `seatsAvailable = totalSeats`.
   - `listUpcoming` / `searchUpcoming`: queries `startsAt > clock.now()` sorted ascending, combining search filters with `AND`.
   - `updateEvent`: checks existence (`404`), ensures event hasn't started (`409 EVENT_ALREADY_STARTED`), validates future `startsAt`, allows keeping own `code` while rejecting another event's `code` (`409`).
   - `deleteEvent`: delegates to atomic `deleteIfNoConfirmedBookings` (`deleteMany` with `bookings: { none: { status: 'CONFIRMED' } }`) and returns `404` or `409 EVENT_HAS_ACTIVE_BOOKINGS` if 0 rows were deleted.
   - `addSeats`: verifies `seats >= 1`, existence (`404`), not started (`409`), and atomically increments both `totalSeats` and `seatsAvailable`.

## Business rules enforced and which test proves each
- **Unique normalized event code (`BR-01`) + parallel `P2002` race:** `tests/unit/events.service.test.ts`, `tests/integration/event.repository.test.ts`, & `tests/integration/events.routes.test.ts`.
- **Upcoming boundary (`startsAt > now`, excluding `startsAt === now`):** `tests/unit/events.service.test.ts`, `tests/integration/event.repository.test.ts`, & `tests/integration/events.routes.test.ts` (via `FakeClock`).
- **UTC date-only search bounds (`00:00:00.000Z` / `23:59:59.999Z`) & `res.locals.validatedQuery`:** `tests/unit/events.schemas.test.ts` & `tests/integration/events.routes.test.ts`.
- **Update rejects seat fields (`400`), started events (`409`), unknown/malformed ids (`404`):** `tests/unit/events.schemas.test.ts`, `tests/unit/events.service.test.ts`, & `tests/integration/events.routes.test.ts`.
- **Atomic delete (`409 EVENT_HAS_ACTIVE_BOOKINGS` vs `204` with `CANCELLED` only):** `tests/integration/event.repository.test.ts` & `tests/integration/events.routes.test.ts`.
- **Atomic add-seats (`E-09`) & `409` if started (`G#13`):** `tests/unit/events.service.test.ts` & `tests/integration/events.routes.test.ts`.

## Design choices and why
- **Atomic `deleteMany` instead of check-then-delete:** Checking `count(confirmedBookings) === 0` and then running `delete` leaves a window where another request confirms a booking in between. Putting `bookings: { none: { status: 'CONFIRMED' } }` inside `deleteMany` makes Postgres enforce the rule in one atomic statement.
- **Storing validated query in `res.locals.validatedQuery`:** Express 5 makes `req.query` a read-only getter, so reassigning `req.query = parsed` throws at runtime. Storing the parsed query on `res.locals` preserves typed dates and integers cleanly.
- **`GET /search` registered before `/:id`:** Express matches routes in declaration order; putting `/:id` first would treat `"search"` as an event ID.

## Edge cases handled
- `startsAt` equal to `clock.now()` counts as started (`startsAt <= now`) for create, list, search, update, and add-seats.
- Malformed or non-existent IDs on `PUT`, `DELETE`, and `add-seats` return `404 NOT_FOUND` rather than `500`.
- Updating an event while keeping its own `code` (even in lowercase) succeeds without a self-collision `409`.

## "If an interviewer asks…"
1. **Why is `deleteMany({ where: { id, bookings: { none: { status: 'CONFIRMED' } } } })` better than checking bookings first and then deleting?**
   A check-then-delete is vulnerable to a race condition: between your `SELECT` seeing 0 confirmed bookings and your `DELETE`, another user's transaction could confirm a booking, which would then be silently wiped by `onDelete: Cascade`. A single conditional `DELETE` guarantees Postgres checks and deletes atomically.
2. **Why did you put `requireRole('ADMIN')` before `validateBody` on admin routes?**
   Following the API spec's order of checks (`authenticate` → `role` → `validate` → `resource` → `business rules`), a non-admin caller gets `403 FORBIDDEN` immediately without leaking field-validation details.
3. **Why inject `Clock` into `EventService` instead of calling `new Date()`?**
   Testing exact boundary conditions like `startsAt === now` or advancing time after an event starts would otherwise require fragile `sleep()` calls or mocking globals.

## Try it yourself
Add one unit test in `backend/tests/unit/events.schemas.test.ts` verifying that `createEventSchema` rejects an event `code` longer than 30 characters (`'A'.repeat(31)`) and rejects a `priceMinor` decimal (such as `99.5`). Run `npm run test:unit` and commit it as `test(events): verify max code length and integer price validation`.
