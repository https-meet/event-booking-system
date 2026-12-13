# Interview Notes

> Plain-English reference to help explain every architectural choice, dependency, and trade-off during the technical interview.

## Glossary
- **Composition root (`composition-root.ts`):** The single place in the backend where concrete infrastructure implementations (like `PrismaClient`) are instantiated and wired into the Express app.
- **Driver adapter (`@prisma/adapter-pg`):** In Prisma 7, database queries run through a JavaScript driver adapter (such as `pg` via `@prisma/adapter-pg`) rather than Prisma's legacy Rust query engine binary.
- **Fail-fast config (`parseEnv`):** Validating environment variables at startup with `zod` so missing secrets or invalid ports crash immediately with a clear message rather than failing later at runtime.
- **Middleware:** Functions in Express that process an incoming request before or after route handlers (e.g., `helmet` security headers, `cors`, `express.json()`, and `errorHandler`).
- **Integration test vs. unit test:** Unit tests verify small functions/classes in isolation (fast, no database); integration tests send real HTTP requests via Supertest or run queries against the real `ticketbooking_test` PostgreSQL database.
- **JWT (JSON Web Token):** A signed compact token (`header.payload.signature`) that proves who the caller is (`sub`) and their role (`role`) without looking up a session store on every request.
- **bcrypt cost rounds (`BCRYPT_ROUNDS`):** Controls how slow the password hash is ($2^{rounds}$ iterations). Production uses `10` to resist brute-force attacks; tests use `4` so test suites stay fast.
- **Account enumeration:** A security leak where returning "user not found" vs "wrong password" reveals which emails are registered. Returning a single `INVALID_CREDENTIALS` message prevents it.
- **Check-then-act race condition:** Reading a row's state in one query and writing/deleting based on it in a second query allows another concurrent request to change the state in between. Atomic conditional SQL updates/deletes combine the check and the mutation into one statement.

## Architecture in 60 seconds
Requests enter Express (`src/app.ts`) through `helmet`, `cors`, and `express.json()`, reach route handlers, and fall through to a 404 middleware and centralized `errorHandler`. Business rules live in constructor-injected services (not controllers) and persist through repository interfaces backed by Prisma 7 and PostgreSQL. Startup wiring is isolated in `src/composition-root.ts` and `src/server.ts`. On the frontend (`frontend/src/`), React Router v7 renders pages backed by `AuthContext`, custom fetch hooks (`useEvents`, `useMyBookings`), a centralized `apiRequest` client, pure domain/formatting helpers in `utils/`, and modular Box Office UI primitives (`Ticket`, `Button`, `Modal`, `ConfirmDialog`).

## Key design decisions & trade-offs
1. **Prisma 7 with `@prisma/adapter-pg` and `pg`:**
   - The installed Prisma version (`7.10.1`) moves connection URLs out of `schema.prisma` into `prisma.config.ts` and requires a driver adapter (`PrismaPg`) when constructing `PrismaClient`.
   - Adding `@prisma/adapter-pg`, `pg`, and `@types/pg` follows the official Prisma 7 setup and keeps database pooling explicit.
   - `schema.prisma` sets `moduleFormat = "cjs"` and generates the client into `src/generated/prisma` (gitignored and regenerated via `postinstall`) so CommonJS Jest/`ts-jest` tests run without ESM friction.
2. **`bcrypt` vs. `bcryptjs` on Windows:**
   - `bcrypt@6.0.0` (and `@types/bcrypt@6.0.0`) installed and resolved cleanly on Windows Node `v24.15.0`, so native `bcrypt` is used without needing `bcryptjs`.
3. **Separate dev and test databases (`ticketbooking_dev` vs. `ticketbooking_test`):**
   - Docker Compose runs Postgres 16 and creates `ticketbooking_test` via `docker/init-db.sql`. Integration tests truncate tables with `resetDatabase()` (`TRUNCATE TABLE ... RESTART IDENTITY CASCADE`) and run with `--runInBand` so suites never interfere with each other or with dev data.
4. **Centralized `AppError` hierarchy + `errorHandler`:**
   - Every expected failure throws a typed subclass (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`), malformed JSON payloads (`SyntaxError`) map to `400 VALIDATION_ERROR`, unknown routes map to `404 NOT_FOUND`, and unexpected errors return `500 INTERNAL_SERVER_ERROR` without leaking internal details.
5. **Exact pinned versions & no Redis/pagination:**
   - Dependencies are pinned with `--save-exact` for reproducible builds across local dev and CI. Data scale is small, so pagination and external caching (Redis) are intentionally omitted.
6. **Auth race-condition handling & strict Zod schemas:**
   - `PrismaUserRepository.create` catches Prisma `P2002` unique violations and translates them to `409 EMAIL_ALREADY_REGISTERED` so concurrent duplicate registrations never leak a `500`.
   - `registerSchema` and `loginSchema` use `.strict()` so unexpected fields (like `role: "ADMIN"` during registration) fail with `400 VALIDATION_ERROR` instead of being silently ignored.
7. **Idempotent admin seed:**
   - `prisma/seed.ts` uses `seedAdmin`, which checks `findByEmail` first and inserts `ADMIN` only if absent—never overwriting an existing account and never printing `ADMIN_PASSWORD`.
8. **Express 5 read-only `req.query` & `res.locals.validatedQuery`:**
   - Express 5 defines `req.query` as a read-only getter, so `validateQuery` stores parsed query objects (with converted `Date` bounds and integer prices) on typed `res.locals.validatedQuery` instead of mutating `req.query`.
9. **Atomic conditional `deleteMany` for events:**
   - `PrismaEventRepository.deleteIfNoConfirmedBookings` runs `prisma.event.deleteMany({ where: { id, bookings: { none: { status: 'CONFIRMED' } } } })` instead of checking `booking.count()` first and then calling `delete`.
   - Why: a check-then-delete has a race window where a concurrent booking could be confirmed between the `SELECT` and the `DELETE` (and get cascade-deleted). When `deleteMany` returns `count === 0`, a follow-up `findUnique` distinguishes `404 NOT_FOUND` from `409 EVENT_HAS_ACTIVE_BOOKINGS`.

## Concurrency explained simply
- **Preventing overbooking (`POST /api/events/:id/book`):**
  If two people try to book the last seat at the same instant, a naive `SELECT seatsAvailable` followed by `UPDATE seatsAvailable` fails because both requests can read `1` before either writes `0`. Instead, `PrismaBookingRepository.createBookingTransaction` runs **one atomic conditional update** inside `prisma.$transaction`:
  ```ts
  tx.event.updateMany({
    where: { id: eventId, seatsAvailable: { gte: tickets } },
    data: { seatsAvailable: { decrement: tickets } },
  })
  ```
  PostgreSQL locks the event row while evaluating the `WHERE` clause and updating the row, so only one request matches (`count === 1`) and creates the `Booking` row; the second sees `count === 0` and rolls back with `409 INSUFFICIENT_SEATS`.
- **Preventing double-cancellation (`POST /api/bookings/:id/cancel`):**
  Similarly, two simultaneous cancel requests could both read `status === 'CONFIRMED'` and restore tickets twice. Using `tx.booking.updateMany({ where: { id: bookingId, status: 'CONFIRMED' }, data: { status: 'CANCELLED', cancelledAt } })` inside `prisma.$transaction` guarantees only one request transitions `count === 1` and increments `seatsAvailable`; the second gets `count === 0` (`409 BOOKING_ALREADY_CANCELLED`).
- **Keeping business rules in `BookingService`:**
  Repositories return typed outcomes (`{ status: 'INSUFFICIENT_SEATS' }` / `{ status: 'ALREADY_CANCELLED' }`) instead of throwing HTTP/business errors, so all domain error decisions stay in `BookingService`.

## Price snapshot & ownership rules
- **Price snapshot (`unitPriceMinor`, `totalPriceMinor`):**
  `Booking` stores the event's ticket price at the exact moment of booking rather than joining `event.priceMinor` later. If an admin updates an event's price via `PUT /api/events/:id`, existing bookings keep their historical price.
- **Why `403 FORBIDDEN` when cancelling someone else's booking:**
  After verifying the booking exists (`404` if missing), checking `booking.userId !== callerId` explicitly returns `403 FORBIDDEN` (`01-requirements.md` G#10) and leaves seats untouched. Note the trade-off: returning `403` reveals that a booking ID exists, whereas some public APIs hide existence with `404`; here `403` is explicitly specified for clarity.
- **Why store the JWT in `localStorage` and what is the XSS trade-off?**
  Storing `auth_token` in `localStorage` keeps authentication simple for a decoupled SPA (`VITE_API_URL` talking to Express via `Authorization: Bearer <token>`) and survives page reloads without extra CSRF token plumbing. The trade-off is that JavaScript running on the same origin can read `localStorage`, so an XSS vulnerability could steal the token. In production we would mitigate this by enforcing strict CSP headers, sanitizing all rendered data (React escapes text by default), or switching to `HttpOnly; SameSite=Lax` cookies with CSRF protection.
- **Why build small Tailwind UI primitives instead of using MUI, Chakra, or shadcn?**
  Writing tiny focused primitives (`Button`, `Input`, `Select`, `Badge`, `Modal`, `EmptyState`, `Toast`) directly with Tailwind utility classes keeps the dependency tree light, avoids opaque third-party styling overrides, and guarantees we can explain every focus ring, keyboard `Escape` handler, and ARIA attribute line by line.
- **How do `Book` button states work on `EventCard`?**
  `getEventBookingStatus(event, now)` checks `seatsAvailable <= 0` first (`"Sold out"`, disabled), then `new Date(event.startsAt).getTime() <= now.getTime()` (`"Started"`, disabled), and otherwise enables `"Book"`. Putting this logic in a pure utility (`src/utils/eventStatus.ts`) allows millisecond unit tests for exact boundaries while the backend enforces the authoritative check inside a PostgreSQL transaction.
- **Why does `eventForm.ts` parse rupees with string splitting instead of `Math.round(Number(value) * 100)`?**
  IEEE-754 floating-point arithmetic can introduce representation errors before rounding (e.g., `19.99 * 100` evaluates to `1998.9999999999998`). Splitting on `.`, validating up to two decimal digits with `/^\d+(?:\.\d{1,2})?$/`, and computing `Number(whole) * 100 + Number(frac.padEnd(2, '0'))` guarantees exact integer paise with zero floating-point drift.
- **Why does `EventFormModal` show seats read-only and omit seat fields in edit mode?**
  `PUT /api/events/:id` rejects seat properties with `400 VALIDATION_ERROR` so ticket inventory can only grow atomically via `POST /api/events/:id/add-seats`. Showing `seatsAvailable / totalSeats` read-only in edit mode communicates current capacity clearly while sending only editable metadata fields in `UpdateEventRequest`.
- **How does `EventsPage` isolate bad filter inputs from full-page error states?**
  `validateEventFilters` validates dates (calendar-valid `YYYY-MM-DD`, never calling `Date.toISOString` on an invalid `Date`, and `dateFrom <= dateTo`) and prices (non-negative, up to 2 decimals via `rupeesToPaise`, and `minPrice <= maxPrice`) client-side before `useEvents` calls the API, keeping the last successful event grid intact while highlighting invalid fields (`aria-invalid`, `aria-describedby`, `role="alert"`). If the API still returns `400 VALIDATION_ERROR`, `useEvents` surfaces it via `filterError` (`"Please check your filters."`) near `EventFilters` and reserves full `ErrorState` + Retry strictly for network/5xx errors.
- **Why validate numeric ranges at the edge, and why did the DB limit leak as a 500?**
  PostgreSQL `Int` columns are 32-bit signed integers capped at `2,147,483,647`. Previously, `/^\d+$/` and `z.number().int()` only checked sign and syntax, so huge numbers like `maxPrice=524444444400000` or `1e21` passed Zod and caused Prisma/Postgres to throw an unhandled query overflow (`500 Internal Server Error`). Capping inputs cleanly at the API boundary (`MAX_PRICE_MINOR = 100_000_000`, `MAX_SEATS = 1_000_000`) and mirroring those limits on the frontend returns predictable `400 VALIDATION_ERROR` messages and prevents `500` leaks, while an atomic conditional `updateMany` protects `add-seats` against concurrent overflow (`409 SEAT_CAPACITY_EXCEEDED`).
- **How does `PasswordInput` toggle visibility without breaking accessibility or label queries?**
  Wrapping `Input` with an `endAdornment` button containing `<Eye>` / `<EyeOff>` (`aria-hidden="true"`) and `<span className="sr-only">` (`"Show password"` / `"Hide password"`), combined with `aria-pressed` and `aria-controls`, keeps assistive announcements explicit while avoiding `aria-label` on the toggle button—which would otherwise collide with `getByLabelText(/password/i)` queries.
- **Why self-host `@fontsource/*` fonts and isolate the ticket UI into CSS tokens + `Ticket.tsx`?**
  Defining semantic colour and font tokens in Tailwind v4 `@theme` and keeping the printed-ticket geometry (date stub, dashed perforation, paper notches) inside one `Ticket` component lets both `EventsPage` cards and `MyBookingsPage` passes share a cohesive "Box Office" identity with zero behavior changes or external font CDN dependencies.
- **Why support an optional `imageUrl` instead of file uploads, and what are the URL/hotlinking trade-offs?**
  Storing an optional string column (`imageUrl String?`) avoids multipart upload parsing, cloud object-storage infrastructure (S3/R2), and malware scanning complexity while keeping every event functional when omitted (`null` renders deterministic flat-SVG `posterArt(code, category)`). The trade-off of external URLs is hotlink reliability/availability (mitigated on the client via `loading="lazy"`, `referrerPolicy="no-referrer"`, and an `onError` switch to the SVG fallback) and third-party availability rather than self-hosted storage. To prevent unsafe schemes, open-redirect tricks, or credential phishing, `validatePosterImageUrl` runs identically on both backend Zod schemas and the frontend form: capping length at 500 chars, rejecting whitespace and control characters, allowing relative paths only when matching `^/[^/\\]` with no backslashes (blocking `//evil.com` and `/\evil.com`), and parsing `https://` URLs with `new URL()` to require a hostname and reject embedded credentials (`user:pass@host`) as well as `javascript:`, `data:`, and `http://`.
- **Why did date inputs show `dd-----yyyy` in Chrome and how did we fix it?**
  Windows Chrome formats `<input type="date">` using the OS short-date format (`dd-MMM-yyyy`), where an unfilled 3-letter month placeholder renders as `---` (`dd` + `-` + `---` + `-` + `yyyy`). When placed in narrow filter tracks or styled with global uppercase/letter-spacing inheritance, segments clipped or visually collapsed. Explicitly styling `input[type='date']` and its `::-webkit-datetime-edit*` pseudo-elements (`color: var(--color-ink)`, `text-transform: none`, `letter-spacing: normal`, `min-width: 1.5ch`, `padding: 0`) alongside `min-w-[148px]` filter tracks ensures all three date segments and the calendar icon fit cleanly from `375px` to `1440px`.
- **Why use `sr-only` + `aria-hidden` for the My Bookings ticket stub date, purchase-only `#F26B1D` accent, and CSS-only `AuthShowcase`?**
  - **Accessible Ticket Date (`sr-only` + `aria-hidden`):** Marking the `<Ticket>` left date stub `aria-hidden="true"` removes duplicate visual/screen-reader date clutter while keeping the full localized timestamp inside a `<span className="sr-only">` so screen readers (and existing accessible queries) announce one clear full date.
  - **Purchase-Only Accent (`#F26B1D`):** Restricting the high-energy signal orange `#F26B1D` (`#111315` ink text: `5.83:1` resting, `4.95:1` hover) strictly to primary booking actions (`Book` and `Confirm booking`) preserves WCAG AA contrast and establishes clear visual hierarchy over neutral `ink` and `paper` controls.
  - **CSS-Only `AuthShowcase`:** Running the ticket print-in (`600ms`) and `10x5` seat map animation (`12s` CSS keyframes) purely in CSS with `aria-hidden="true"`, zero interactive focus stops, zero JS timers, and a `prefers-reduced-motion: reduce` static fallback avoids runtime state/timer overhead while remaining decorative and accessible.
- **How did we solve the empty `<input type="date">` hint, borderless `#E0600F` edge contrast, toast/modal clearance, and navbar active underline in Round 3?**
  - **`"Select date"` without JS state or custom datepickers:** Keeping `<input type="date">` preserves native OS pickers and keyboard spinbuttons while `.date-input-wrap[data-empty='true']:not(:focus-within)` makes Chromium's native segments transparent and shows a `pointer-events-none` `"Select date"` hint. Placing that CSS override outside Tailwind `@layer base` ensures it wins over `.text-ink` in `@layer utilities`.
  - **Borderless `#E0600F` edge contrast:** Removing the dark border from `Book` / `Confirm booking` required darkening `#F26B1D` to `#E0600F` (`#D9580A` hover) so both ink text (`4.95:1` / `4.52:1`) and the fill-vs-`surface` boundary (`3.44:1` / `3.76:1`) pass WCAG 2.1 AA requirements without a border stroke.
  - **Toast/modal overlap & Navbar active indicator:** Positioning `.toast-stack` at `top-20 right-4` with `body:has([aria-modal='true'])` lifting it to `top: 1rem` above `Modal`'s `pt-20` top clearance avoids obscuring `[aria-label="Close modal"]` at any viewport width; switching `Navbar` from `text-decoration: underline` to `border-b-2` eliminates hover/visited link underlines while keeping a crisp active underline on `aria-current="page"`.
- **Why enforce password complexity only on Register/admin-seed (not Login), avoid `#` in `.env`, and stretch `AuthLayout` with `dvh` instead of fixed pixel heights?**
  - **Register vs Login rule split:** Applying complexity rules strictly on new account creation (`registerSchema` and `adminSeedSchema`) strengthens newly created credentials while never locking out existing/seeded users if password rules tighten later.
  - **`.env` parsing caveat (`#` inline comments):** `dotenv` treats unquoted `#` as the start of an inline comment (`AdminPass#2026` parses as `AdminPass`), so unquoted demo/CI passwords should avoid `#` or wrap values in quotes.
  - **Fluid `100dvh` Auth shell & fixed card parity:** Wrapping the app shell in `min-h-dvh` flex and setting `lg:min-h-[540px]` on the shared `AuthLayout` card ensures `/login` and `/register` render at identical desktop width (`1024px`) and height (`540px`) without vertical scroll at `1440×900` or `1920×920`, while still allowing the card to grow and scroll naturally if validation errors appear or on smaller viewports. `LogoutButton` reserves a `116px` slot in the desktop `Navbar` so its hover/focus expansion never shifts adjacent navigation links.
  - **Checklist unmet dots vs checkbox icons:** Rendering small inline `<svg>` dots instead of bordered squares avoids misleading users into thinking rule indicators are interactive checkboxes (and avoids `rounded-full` in non-`ticket.tsx` files), while keeping `<Check>` ticks and screen-reader wording intact.
  - **Why card `"Started"` state covers events beginning while the page is open:** `GET /api/events` and `GET /api/events/search` return only events whose `startsAt > now` at fetch time. Keeping the `"Started"` branch (`startsAt <= now`) in `getEventBookingStatus` disables booking cleanly if a previously loaded event crosses its start instant while the user leaves the tab open, and backend booking transactions still authoritatively reject stale requests with `409 EVENT_ALREADY_STARTED`.

## Known limitations & what I'd do next
- **Admin table lists upcoming events only:** Because the backend API exposes `GET /api/events` and `GET /api/events/search` strictly for upcoming events (`startsAt > now`) and has no `"all events"` endpoint, the Admin panel table currently shows only upcoming events. Next, I would add a protected admin endpoint (`GET /api/admin/events?status=all|upcoming|past` with pagination) so admins can inspect past events, attendance, and revenue.
- **No pagination or rate limiting yet:** Acceptable for small datasets; would add cursor-based pagination on list endpoints and `express-rate-limit` on `/api/auth/*` before production launch.
- **JWT storage & native date inputs:** Auth tokens live in `localStorage` rather than `HttpOnly` cookies + refresh tokens, and native `<input type="date">` elements defer their filled display order to browser/OS locale settings.
- **Product polish extensions:** Profile editing and password change, dark mode theme toggle, server-side file/object-storage poster uploads, QR ticket generation with venue check-in, and cloud deployment (`Neon`/`Render` + `Vercel`/`Netlify`).

## Likely questions & answers
- **Why does `createApp()` accept options instead of reading `process.env` directly?**
  Reading `process.env` only at startup (`server.ts` via `parseEnv`) keeps `createApp()` pure and easy to test in Jest without mutating global environment state.
- **Why keep `GET /api/health` independent of the database?**
  A liveness check verifies that the Express process is up and accepting HTTP traffic; database connectivity is verified separately by the `resetDatabase` integration test and repository tests.
- **Why run integration tests with `--runInBand`?**
  All integration test files share one `ticketbooking_test` database and truncate tables between tests. Running them serially prevents one file from wiping rows while another file is asserting against them.
- **How do you prevent someone from registering themselves as an ADMIN?**
  `registerSchema` uses Zod `.strict()` to reject `role` with `400 VALIDATION_ERROR`, and `AuthService.register` hard-codes `role: 'USER'`. Admin accounts can only be created by `prisma/seed.ts` using `ADMIN_*` environment variables.
- **Why does `DELETE /api/events/:id` use `deleteMany` with a `bookings: { none: ... }` filter instead of checking bookings first?**
  Checking bookings in one query and deleting in a second query creates a race condition if a user confirms a booking in between (`onDelete: Cascade` would erase their confirmed booking). A single conditional `deleteMany` enforces the rule atomically inside PostgreSQL.
- **How do you know two concurrent requests can't oversell the last ticket or restore seats twice?**
  Both `createBookingTransaction` and `cancelBookingTransaction` perform a conditional `updateMany` inside a single `prisma.$transaction` (`seatsAvailable: { gte: tickets }` or `status: 'CONFIRMED'`). PostgreSQL serializes row updates on the same row, so only one concurrent transaction sees `count === 1`, verified by real parallel `Promise.all` integration tests.
