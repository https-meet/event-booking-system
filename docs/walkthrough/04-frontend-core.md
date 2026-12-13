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

## UI design decisions (`style/ui-polish` — Box Office)

After the core behavior and bug fixes were complete, we restyled the frontend into the **"Box Office"** visual theme without altering API calls, validation rules, or state behavior:

- **Warm archival palette instead of generic slate/indigo:** Defined semantic CSS custom properties (`paper` `#f3f1ec`, `surface` `#fbfaf8`, `ink` `#16181d`, `ink-2` `#484c55`, `ink-3` `#666a73`, `line` `#d8d4ca`, `line-strong` `#8f8a7d`, and accent yellow `ticket` `#f2b705`) plus four earthy category ink colours (`concert` `#b4361a`, `conference` `#1e3a5f`, `sports` `#2e6b3e`, `theatre` `#6e1f3b`). Using Tailwind v4 `@theme` tokens lets every page read and share one cohesive palette.
- **Self-hosted typography (`@fontsource/*`):** Bundled `Barlow Condensed` (600/700) for compact uppercase display titles/prices, `IBM Plex Sans` (400/500/600) for readable UI body copy, and `IBM Plex Mono` (400/500) for tabular ticket dates, event codes, seat counts, and booking references (`shortBookingRef`). Self-hosting guarantees fonts render offline and during CI/Vite builds without external CDN requests.
- **Printed ticket motif (`Ticket.tsx` + helpers):** Event cards and My Bookings passes reuse one `Ticket` primitive featuring a category-colored left date stub (`formatDateParts`), a dashed perforation seam with two paper-colored semicircle notches (`rounded-full` isolated strictly inside `ticket.tsx`), and optional CSS `SOLD_OUT` / `STARTED` stamps (`after:content-[...]`). My Bookings adds a dashed, grey-stub state for cancelled tickets and an 8-character uppercase reference (`REF ...`).
- **Why no gradients, blurred glass, or rounded pill buttons:** Avoiding purple/indigo gradients, `backdrop-blur`, heavy drop shadows, and pill badges keeps focus on crisp 1px borders (`rounded-xs`), flat colour contrast, and printed box-office hierarchy while remaining trivial to inspect cleanly via a repository grep gate.
- **Why no event poster images or fake QR codes:** The backend schema has no image upload or check-in verification endpoints. Skipping unbacked images avoids broken/stock imagery and keeps the focus on clear typography and real seat availability (`getSeatLevel` highlighting "Few left" at <= 20% seats).
- **`PasswordInput` accessibility without breaking tests:** Added a show/hide toggle button using `aria-pressed`, `aria-controls`, and `<span className="sr-only">Show/Hide password</span>` rather than `aria-label` so Testing Library queries like `getByLabelText(/password/i)` still resolve uniquely to the input.
- **Verified WCAG 2.1 contrast ratios:**

| Pairing | Ratio | Meets |
|---|---|---|
| `ink` (`#16181d`) on `paper` (`#f3f1ec`) | 15.73:1 | AA / AAA text |
| `ink` (`#16181d`) on `surface` (`#fbfaf8`) | 17.02:1 | AA / AAA text |
| `ink-2` (`#484c55`) on `paper` (`#f3f1ec`) | 7.62:1 | AA / AAA text |
| `ink-3` (`#666a73`) on `paper` (`#f3f1ec`) | 4.80:1 | AA normal text |
| `ink-3` (`#666a73`) on `surface` (`#fbfaf8`) | 5.20:1 | AA normal text |
| `ink` (`#16181d`) on `ticket` (`#f2b705`) | 9.77:1 | AA / AAA text |
| `#ffffff` on `concert` (`#b4361a`) | 6.03:1 | AA text |
| `#ffffff` on `conference` (`#1e3a5f`) | 11.50:1 | AA / AAA text |
| `#ffffff` on `sports` (`#2e6b3e`) | 6.39:1 | AA text |
| `#ffffff` on `theatre` (`#6e1f3b`) | 10.93:1 | AA / AAA text |
| `danger` (`#b42318`) on `surface` (`#fbfaf8`) | 6.30:1 | AA text |
| `success` (`#1f6b3a`) on `surface` (`#fbfaf8`) | 6.25:1 | AA text |
| `caution` (`#8a5300`) on `surface` (`#fbfaf8`) | 6.07:1 | AA text |
| `line-strong` (`#8f8a7d`) on `surface` (`#fbfaf8`) | 3.30:1 | AA UI controls |
| `ink` (`#16181d`) on `accent` (`#e0600f`) | 4.95:1 | AA text |
| `accent` (`#e0600f`) on `surface` (`#fbfaf8`) | 3.44:1 | AA UI edge |
| `ink` (`#16181d`) on `accent-hover` (`#d9580a`) | 4.52:1 | AA text |
| `accent-hover` (`#d9580a`) on `surface` (`#fbfaf8`) | 3.76:1 | AA UI edge |

- **Polish round 2 (`style/ui-polish-2`) refinements:**
  - **Purchase-only `accent` CTA (`#F26B1D`):** Reserved `accent` strictly for active card `Book` buttons and the modal `"Confirm booking"` button so the booking CTA stands apart visually without changing primary `ink` actions elsewhere. Disabled states (`Sold out` / `Started`) stay muted grey.
  - **16:10 posters & compact Events layout:** Compacted the Events hero, collapsed all 7 filter inputs onto one row at `1280px+` (2 rows below `1280px`, stacked on mobile) with `"Reset filters"` moved beside the event count, switched cards to `16:10` posters (`~429px` card height at `1280px`), redrew all 8 `frontend/public/posters/*.svg` assets at `800×500`, and updated `EventPoster` with an empty top-left `25% × 35%` safe zone under the `48px` square date badge.
  - **Windows Chrome `<input type="date">` (`dd-----yyyy`) inspection & fix:** DevTools inspection on Chromium/Windows confirmed Windows regional `dd-MMM-yyyy` short dates render `--` / `---` as the month placeholder when empty (giving `dd-----yyyy`), and any cramped width clips the date segments/icon. Explicit `::-webkit-datetime-edit*` rules (`color: var(--color-ink)`, `text-transform: none`, `letter-spacing: normal`, `min-width: 1.5ch`) plus `min-w-[148px]` columns at `1280px` ensure full dates (`25-Dec-2026`) and calendar icons render clearly at `375`, `768`, and `1280px`.
  - **My Bookings, Admin, Auth & Footer:** Kept the visual duplicate date removed on My Bookings while placing full formatted date text in an `sr-only` element (`Ticket` stub marked `aria-hidden="true"`), moved `REF` next to venue, switched `Cancel booking` to `dangerOutline`, hid the thumbnail below `md`, added a 7-column Admin table + TDD `summarizeEvents(events)` summary strip, unified `/login` and `/register` inside `1024×640` `AuthLayout` with `aria-hidden` CSS-only `AuthShowcase`, and added route/role-aware `Footer` links via TDD.

- **Polish round 3 (`style/ui-polish-3`) fixes:**
  - **Empty date hint (`Select date`):** Wrapped `<input type="date">` inside `.date-input-wrap` (`data-empty`) in `Input.tsx` with an `aria-hidden`, `pointer-events-none` `"Select date"` span. When empty and unfocused (`:not(:focus-within)`), native segment text is `transparent` while keeping the calendar picker indicator dark `ink` and clickable (`min-width: 148px`); focus or a chosen value restores native text cleanly. Placed these overrides outside Tailwind `@layer base` so they cleanly beat `@layer utilities` `.text-ink`.
  - **Top-right `Toast` stack & modal clearance:** Repositioned `Toast` to a fixed top-right stack (`top-20`, `inset-x-4` on mobile, `z-[60]`, `gap-2`) and lifted it via `body:has([aria-modal='true']) .toast-stack` (`top: 1rem`) above `Modal`'s `pt-20` top clearance so toasts never cover the modal close button.
  - **Borderless `accent` (`#E0600F` / `#D9580A`) CTAs:** Removed the dark border on `Book` and `Confirm booking` while darkening the token (`#E0600F` -> `#D9580A`) so both `ink` text (`4.95:1` / `4.52:1`) and the borderless button edge (`3.44:1` / `3.76:1`) clear WCAG AA thresholds with a 2px `ink` focus outline.
  - **Full-bleed `EventPoster` & deterministic 12-column filters & underline-free `Navbar`:** Applied `absolute inset-0 block h-full w-full object-cover object-center` inside `EventCard` (`aspect-[16/10]`) and My Bookings thumbnails (`56px`), rebuilt `EventFilters` into a 12-column desktop grid (`5+4+3` / `3+3+3+3`, 2 columns below `lg`, 1 mobile, `whitespace-nowrap` labels, `h-11` `44px` controls, `items-start`, `p-4`, `gap-3`), and replaced `Navbar` text underlines with a 2px `border-ink` bottom line strictly on `aria-current="page"`.

- **Auth upgrade & final UI polish (`feature/auth-upgrade`):**
  - **5-rule password checklist & validation (`utils/password.ts`, `RegisterPage.tsx`):** Mirrors `backend/src/shared/password.ts` across 5 live rules (`8+ characters`, uppercase, lowercase, number, special character excluding space), ticking rules off as the user types using small inline SVG dots when unmet (rather than clickable-looking checkboxes) and showing an accessible error when submitted incomplete; `LoginPage` stays unrestricted.
  - **Simplified `AuthLayout` & `HolographicTicket` (`Uiverse.io` MIT by `dexter-st`):** Adapted `dexter-st/slippery-bird-76` into `HolographicTicket.tsx` (ticket-yellow `#f2b705` foil + subtle light sheen, cutouts, serrated edges, CSS barcode, `"ADMIT ONE"` and `BRAND_NAME` only, project fonts, static under `prefers-reduced-motion`), centered inside `AuthLayout` using a `min-h-dvh` + `lg:min-h-[60dvh]` flex/grid shell so `/login` and `/register` render at identical dimensions within `1440×900` and `1920×920` without scrolling and hide the dark panel on mobile.
  - **Animated `EventCard` `"Book"` CTA (`Uiverse.io` MIT by `eleventhday`):** Adapted `eleventhday/tidy-fox-94` into `BookActionButton.tsx` (scoped `.book-cta*` rules) keeping `#E0600F` / `#D9580A` fill, `ink` text, light-card `ink` border with `surface` cutout key lines animating strictly on hover/focus-visible (disabled `Sold out` / `Started` unchanged; no transition under `prefers-reduced-motion`).

## Try it yourself
In `frontend/src/components/events/EventsComponents.test.tsx`, add a test verifying that typing a number larger than `event.seatsAvailable` into the `BookTicketsModal` ticket quantity input clamps the value down to `event.seatsAvailable` and keeps the total price equal to `event.seatsAvailable * event.priceMinor`. Run `npm test` inside `frontend/` to see it pass!
