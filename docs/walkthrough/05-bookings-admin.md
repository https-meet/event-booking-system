# My Bookings & Admin Event Management (F-06, F-07, F-08)

## What it does (plain English)
Authenticated users can visit **My Bookings** (`/bookings`) to review their ticket history newest-first, see local event timestamps, INR totals, and Confirmed/Cancelled status badges, and cancel eligible upcoming bookings (`cancellable === true`) through an accessible confirmation dialog. Administrators (`role === 'ADMIN'`) see the **Admin** link in the navbar and can manage upcoming events at `/admin`: creating events, editing existing details (with seats shown read-only), adding capacity via `Add seats`, and deleting events that have no active bookings.

## Files involved
- **UI Primitives & Navbar:**
  - `frontend/src/components/ui/ConfirmDialog.tsx` & `Button.tsx` (`'danger'` variant) → Accessible confirmation modal built on `Modal` with `Escape` key dismissal, loading lock, and inline API error display.
  - `frontend/src/components/ui/ErrorState.tsx` → Shared retryable error panel reused across `EventGrid`, `MyBookingsPage`, and `AdminPage`.
  - `frontend/src/components/layout/Navbar.test.tsx` → Verifies anonymous visitors, regular `USER`s (`My Bookings` only), and `ADMIN`s (`My Bookings` + `Admin`) see only their permitted links.
- **My Bookings (`/bookings`):**
  - `frontend/src/api/bookings.api.ts` → `fetchMyBookingsApi()` (`GET /api/bookings/me`) and `cancelBookingApi(id)` (`POST /api/bookings/:id/cancel`).
  - `frontend/src/hooks/useMyBookings.ts` & `frontend/src/pages/MyBookingsPage.tsx` → Loading skeleton, empty state linking back to `/`, error retry, newest-first booking cards, and `ConfirmDialog` cancellation flow with toast feedback.
- **Admin Dashboard & Event Modals (`/admin`):**
  - `frontend/src/utils/eventForm.ts` → String-based `rupeesToPaise` converter (no floating-point errors), `paiseToRupeesInput`, local `YYYY-MM-DDTHH:mm` ↔ UTC ISO conversion (`isoToLocalDateTimeInput` / `localDateTimeInputToIso`), `buildCreateEventPayload`, and `buildUpdateEventPayload` (which intentionally omits `totalSeats` and `seatsAvailable`).
  - `frontend/src/api/events.api.ts` → `createEventApi`, `updateEventApi`, `deleteEventApi`, and `addSeatsApi`.
  - `frontend/src/components/admin/EventFormModal.tsx`, `AddSeatsModal.tsx`, & `frontend/src/pages/AdminPage.tsx` → Horizontal-scroll (`overflow-x-auto`) upcoming-events table, Add/Edit modal with client + server `400`/`409` error display, Add Seats positive-integer modal, and Delete `ConfirmDialog`.

## How the pieces work together
1. **Server-driven Cancel button:** `MyBookingsPage` renders the `Cancel booking` button strictly when `booking.cancellable === true` rather than recomputing cutoff timestamps on the client. If an event starts between page load and clicking confirm, the `409 EVENT_ALREADY_STARTED` message renders inside the `ConfirmDialog` so the user gets immediate feedback without closing the modal.
2. **Exact rupee-to-paise math & local timestamps:** `rupeesToPaise("19.99")` splits whole and fractional digits cleanly in string form (`19 * 100 + 99 = 1999`) instead of multiplying floating-point numbers (`19.99 * 100` risks precision drift in IEEE-754 floats). Similarly, `isoToLocalDateTimeInput` converts UTC ISO timestamps into the browser's local `YYYY-MM-DDTHH:mm` format to prefill `<input type="datetime-local">`, and `localDateTimeInputToIso` converts edited local times back to UTC ISO strings on submit.
3. **Edit mode seat safety:** Because `PUT /api/events/:id` uses strict Zod validation and rejects `totalSeats` or `seatsAvailable` with `400 VALIDATION_ERROR` (seat capacity is only changed via `Add seats`), `EventFormModal` displays seats read-only in edit mode and sends only `{ code, name, venue, category, startsAt, priceMinor }` via `buildUpdateEventPayload`.

## Common pitfalls & interview hooks
- **Multiple `role="alert"` elements inside a form:** Because `<Input>` renders field errors with `role="alert"` and the form banner also renders `role="alert"` for server errors, tests asserting both field and server messages use `getAllByRole('alert')` or text queries.
- **Upcoming-only admin view:** `AdminPage` uses `GET /api/events`, which returns upcoming events (`startsAt > now`), so past/started events do not appear in the admin table without a dedicated admin listing endpoint.

## Try it yourself
In `frontend/src/utils/eventForm.test.ts`, add an assertion verifying that `buildCreateEventPayload` rejects an event whose `startsAtLocal` resolves to the exact `fixedNow` timestamp (`'2026-12-12T15:30'` in `Asia/Kolkata`, equal to `'2026-12-12T10:00:00.000Z'`) with a future-date error. Run `npx vitest run src/utils/eventForm.test.ts` inside `frontend/` to confirm it passes!
