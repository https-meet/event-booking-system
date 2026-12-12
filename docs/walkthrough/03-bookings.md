# Bookings, Concurrency & Cancellations (E-08, E-10, E-11, BR-02..BR-05)

## What it does (plain English)
Logged-in users can book one or more tickets for any upcoming event (`POST /api/events/:id/book`), view all of their bookings newest-first (`GET /api/bookings/me`), and cancel their own upcoming confirmed bookings (`POST /api/bookings/:id/cancel`). Atomic PostgreSQL transactions guarantee we never oversell seats or restore seats twice when parallel requests arrive at the exact same millisecond.

## Request/response example
Book Tickets (`POST /api/events/:id/book`):
```json
// Request
{ "tickets": 2 }

// 201 Created
{
  "booking": {
    "id": "c4a8...",
    "eventId": "9f1e...",
    "tickets": 2,
    "unitPriceMinor": 150000,
    "totalPriceMinor": 300000,
    "bookedAt": "2026-12-20T10:00:00.000Z",
    "cancelledAt": null,
    "status": "CONFIRMED"
  }
}
```

My Bookings (`GET /api/bookings/me`):
```json
{
  "bookings": [
    {
      "id": "c4a8...",
      "eventId": "9f1e...",
      "tickets": 2,
      "unitPriceMinor": 150000,
      "totalPriceMinor": 300000,
      "bookedAt": "2026-12-20T10:00:00.000Z",
      "cancelledAt": null,
      "status": "CONFIRMED",
      "cancellable": true,
      "event": {
        "id": "9f1e...",
        "code": "CONC-001",
        "name": "Arijit Live",
        "venue": "Narendra Modi Stadium",
        "category": "CONCERT",
        "startsAt": "2026-12-25T13:30:00.000Z"
      }
    }
  ]
}
```

## Files involved
- `backend/src/modules/bookings/booking.types.ts` → Domain types, public shapes, and repository outcome unions (`CreateBookingOutcome`, `CancelBookingOutcome`).
- `backend/src/modules/bookings/bookings.repository.ts` → `BookingRepository` interface and `PrismaBookingRepository` running atomic single-transaction seat decrements/increments.
- `backend/src/modules/bookings/bookings.schemas.ts` → Strict `bookTicketsSchema` (`tickets` integer ≥ 1, rejects decimals, strings, null, and extra keys).
- `backend/src/modules/bookings/bookings.service.ts` → `BookingService` enforcing all rules (`BR-02`..`BR-05`), check ordering (`400 -> 404 -> 403 -> 409`), price snapshot, and `cancellable`.
- `backend/src/modules/bookings/bookings.controller.ts` → Thin HTTP adapter wrapping responses in `{ booking }` and `{ bookings }`.
- `backend/src/modules/bookings/bookings.routes.ts` & `backend/src/modules/events/events.routes.ts` → Protected routes (`authenticate` on all endpoints).
- `backend/tests/fakes/FakeBookingRepository.ts` & `backend/tests/helpers/builders.ts` → In-memory test double and `aBooking()` builder.

## Step-by-step flow
1. **Book (`POST /api/events/:id/book`):**
   - `authenticate` verifies the JWT (`401`); `validateBody(bookTicketsSchema)` rejects non-integer or `< 1` tickets (`400`) before touching the DB.
   - `BookingService.bookTickets` loads the event (`404` if missing/malformed), checks `startsAt > clock.now()` (`409 EVENT_ALREADY_STARTED`), snapshots `unitPriceMinor = event.priceMinor`, and calls `createBookingTransaction`.
   - Inside `prisma.$transaction`, `event.updateMany` decrements `seatsAvailable` only `WHERE id = :id AND seatsAvailable >= :tickets`. If 0 rows update, it returns `INSUFFICIENT_SEATS`, which `BookingService` maps to `409 INSUFFICIENT_SEATS`. Otherwise it inserts the `CONFIRMED` booking row.
2. **My Bookings (`GET /api/bookings/me`):**
   - Fetches caller's bookings ordered by `bookedAt DESC` with event summary, and computes `cancellable = (status === 'CONFIRMED' && startsAt > clock.now())` on the server.
3. **Cancel (`POST /api/bookings/:id/cancel`):**
   - `BookingService.cancelBooking` checks booking existence (`404`), caller ownership (`403`), current status (`409 BOOKING_ALREADY_CANCELLED`), and event start time (`409 EVENT_ALREADY_STARTED`).
   - Inside `prisma.$transaction`, `booking.updateMany` flips `CONFIRMED -> CANCELLED` only `WHERE id = :id AND status = 'CONFIRMED'`. If 0 rows update, it returns `ALREADY_CANCELLED` (`409`); otherwise it increments `event.seatsAvailable` by `tickets`.

## Business rules enforced and which test proves each
- **Whole-number `tickets >= 1` (`BR-02`, `G#7`) & check order (`400` before `404`):** `tests/unit/bookings.schemas.test.ts`, `tests/unit/bookings.service.test.ts`, & `tests/integration/bookings.routes.test.ts`.
- **No booking or cancelling after `startsAt <= now` (`BR-03`, `BR-05`):** `tests/unit/bookings.service.test.ts` & `tests/integration/bookings.routes.test.ts`.
- **Price snapshot unaffected by later `PUT /api/events/:id` (`BR-04`):** `tests/integration/bookings.routes.test.ts`.
- **Parallel booking race (`Promise.all` last seat -> one `201`, one `409`) & invariant `0 <= seatsAvailable <= totalSeats`:** `tests/integration/bookings.routes.test.ts`.
- **Parallel cancel race (`Promise.all` -> one `200`, one `409`, seats restored once) & `403` non-owner:** `tests/integration/bookings.routes.test.ts`.
- **End-to-end journey & delete-after-book (`409`) -> cancel -> delete (`204`):** `tests/integration/bookings.routes.test.ts`.

## Design choices and why
- **Repositories return outcome unions instead of throwing `ConflictError`:** Keeps every HTTP/business rule decision (`INSUFFICIENT_SEATS`, `BOOKING_ALREADY_CANCELLED`) inside `BookingService`, while `PrismaBookingRepository` stays purely responsible for atomic SQL execution.
- **Server-computed `cancellable`:** Computing `cancellable` on the backend using `Clock` prevents clock skew between a user's browser and the server.

## Edge cases handled
- Invalid `tickets` sent to a non-existent event ID returns `400 VALIDATION_ERROR` (validation precedes DB lookup).
- Malformed or missing event/booking IDs return `404 NOT_FOUND`.
- Booking the exact remaining seats (`seatsAvailable === tickets`) succeeds and leaves `seatsAvailable = 0`.
- Any error during booking or cancellation leaves `seatsAvailable` completely unchanged.

## "If an interviewer asks…"
1. **How do you guarantee two users cannot book the last seat at the same time?**
   Inside a single `prisma.$transaction`, we run one atomic conditional SQL statement: `updateMany({ where: { id, seatsAvailable: { gte: tickets } }, data: { seatsAvailable: { decrement: tickets } } })`. PostgreSQL takes a row lock during the `UPDATE`, so only one concurrent transaction can see `seatsAvailable >= tickets` and match the row; the second updates 0 rows and triggers `409 INSUFFICIENT_SEATS`.
2. **Why store `unitPriceMinor` and `totalPriceMinor` on `Booking` instead of reading `event.priceMinor` dynamically?**
   Event organizers can raise or lower ticket prices later via `PUT /api/events/:id`. Storing a price snapshot preserves the exact amount the customer agreed to at booking time.
3. **Why return `403 FORBIDDEN` instead of `404` when a logged-in user tries to cancel someone else's booking?**
   Following our agreed specification (`01-requirements.md` G#10 and `03-api-spec.md`), the resource exists, so failing the ownership check returns `403` rather than `404` (while keeping `seatsAvailable` untouched).

## Try it yourself
Add one unit test in `backend/tests/unit/bookings.service.test.ts` verifying that `BookingService.bookTickets` throws `409 INSUFFICIENT_SEATS` if `bookingRepo.createBookingTransaction` returns `{ status: 'INSUFFICIENT_SEATS' }` after a concurrent seat depletion (using a tiny spy/mock subclass of `FakeBookingRepository`). Run `npm run test:unit` and commit it as `test(bookings): verify service handles concurrent INSUFFICIENT_SEATS outcome`.
