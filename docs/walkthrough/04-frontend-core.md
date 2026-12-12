# Frontend Foundation, Auth & Events Booking (F-01..F-05, partial F-08)

## What it does (plain English)
The React single-page app lets users sign up, sign in, browse upcoming events, search and filter by name, venue, category, local date range, and price range in rupees, and book tickets inside an interactive modal with live seat updates and toast confirmation. We also updated the backend CORS configuration to allow preflight `Authorization` requests exclusively from `FRONTEND_ORIGIN` and added an idempotent `db:seed:demo` script so the dashboard starts with realistic demo events.

## Files involved
- **Backend CORS & Demo Seed:**
  - `backend/src/app.ts` & `backend/tests/integration/cors.test.ts` → Enforces strict `FRONTEND_ORIGIN` CORS matching and `Authorization` header preflight support.
  - `backend/prisma/seed-demo.ts` → Idempotent demo seeder (`npm run db:seed:demo`) creating 8 future events (`+5` to `+58` days) across all 4 categories (including a low-seat event and a sold-out event) plus 1 already-started event (`-2` hours).
- **Frontend API & Auth:**
  - `frontend/src/api/client.ts` & `auth.api.ts` / `events.api.ts` / `bookings.api.ts` → Shared `fetch` wrapper attaching `Bearer <token>`, parsing the backend `{ error: { code, message, details } }` JSON payload into `ApiError`, and triggering auto-logout on unexpected `401` responses.
  - `frontend/src/context/AuthContext.tsx` → React context persisting `auth_token` and `auth_user` in `localStorage` and wiring `getToken` + `onUnauthorized` into the API client.
  - `frontend/src/components/layout/ProtectedRoute.tsx` & `AdminRoute.tsx` → Route guards preserving the attempted location (`state.from`) on redirect to `/login`.
  - `frontend/src/pages/LoginPage.tsx` & `RegisterPage.tsx` → Accessible forms with inline client validation and server error banners.
- **Utilities, Filters & Booking Flow:**
  - `frontend/src/utils/formatPrice.ts`, `formatDateTime.ts`, `eventStatus.ts`, `filterParams.ts` → INR currency formatting from integer paise, local date/time formatting, Book button state derivation (`SOLD_OUT` → `STARTED` → `AVAILABLE`), and search query parameter conversion (local calendar days → UTC ISO strings, rupees → paise).
  - `frontend/src/hooks/useDebouncedValue.ts` & `useEvents.ts` → 300ms input debouncing and race-safe event fetching (`GET /api/events` vs `GET /api/events/search`).
  - `frontend/src/components/events/EventFilters.tsx`, `EventGrid.tsx`, `EventCard.tsx`, `BookTicketsModal.tsx` & `frontend/src/pages/EventsPage.tsx` → Indigo/violet header, responsive card grid, loading skeletons, retryable error banner, empty state, ticket stepper modal, and confirmation toast.
  - `frontend/src/components/ui/` → Lightweight Tailwind primitives (`Button`, `Input`, `Select`, `Badge`, `badgeTones`, `Modal`, `Spinner`, `EmptyState`, `Toast`).

## How the pieces work together
1. **Auth & `401` handling:** When `AuthProvider` mounts, it reads `auth_token` and `auth_user` from `localStorage` (wiping corrupt JSON cleanly) and registers callbacks with `configureApiClient`. Whenever any authenticated call receives HTTP `401`, `apiRequest` invokes `onUnauthorized()` unless `skipUnauthorizedHandler: true` is passed (used by `/api/auth/login` so bad credentials show an inline message instead of triggering a logout loop).
2. **Search & local day boundaries:** Typing into `EventFilters` updates draft state immediately, while `useDebouncedValue(draft, 300)` waits 300ms before passing the draft through `buildEventSearchParams()`. Only non-empty fields are added to the query string. Dates chosen in `<input type="date">` represent the user's local midnight (`00:00:00.000` for `dateFrom`, `23:59:59.999` for `dateTo`) and are converted via `.toISOString()` to UTC before calling `GET /api/events/search`.
3. **Book button & modal state:** `EventCard` delegates its button state to `getEventBookingStatus(event)` (`seatsAvailable <= 0` → disabled `"Sold out"`; `startsAt <= now` → disabled `"Started"`; otherwise enabled `"Book"`). Clicking `"Book"` opens `BookTicketsModal`, keyed by `event.id` so quantity resets to `1` cleanly when switching events. Submitting calls `POST /api/events/:id/book`, closes the modal, triggers `reload()` to refresh remaining seats, and displays a success `Toast`.

## Why it's designed this way
- **No third-party UI framework:** Building small primitives with Tailwind CSS utilities keeps the bundle minimal, makes every accessible attribute (`aria-invalid`, `role="alert"`, `role="dialog"`) transparent to explain in an interview, and avoids fighting library CSS overrides.
- **Domain logic kept in `utils/` and `api/`:** Date conversions, currency formatting, status calculation, and HTTP error normalization live in plain TypeScript modules tested in milliseconds without rendering React components. Component tests mock `api/` modules rather than global `fetch` so UI behavior is decoupled from HTTP transport details.
- **Express 5 CORS callback:** Static `cors({ origin })` configuration can still reflect unexpected origins in preflight responses depending on middleware usage; an explicit `origin` callback comparing against `options.corsOrigin` guarantees unlisted origins are rejected cleanly while allowing `FRONTEND_ORIGIN` and `Authorization`.

## Common pitfalls & interview hooks
- **React 19 + `eslint-plugin-react-hooks` strict rules:** Calling `setState` synchronously inside `useEffect` (e.g., to reset modal quantity or set `loading = true`) triggers `react-hooks/set-state-in-effect`. Keying `BookTicketsModalForm` by `event.id` and tracking `loadedKey !== requestKey` in `useEvents` eliminates redundant cascading renders cleanly.
- **Timezone-sensitive tests:** Running formatting and local-day tests on CI machines in UTC vs developer laptops in `Asia/Kolkata` can cause date strings to drift. Setting `process.env.TZ = 'Asia/Kolkata'` in `frontend/vitest.config.ts` and normalizing Intl non-breaking spaces in assertions keeps tests deterministic everywhere.

## Try it yourself
In `frontend/src/components/events/EventsComponents.test.tsx`, add a test verifying that typing a number larger than `event.seatsAvailable` into the `BookTicketsModal` ticket quantity input clamps the value down to `event.seatsAvailable` and keeps the total price equal to `event.seatsAvailable * event.priceMinor`. Run `npm test` inside `frontend/` to see it pass!
