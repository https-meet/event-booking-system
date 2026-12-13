# EventPass — Complete Frontend Context, Architecture & Design Specification

> **Purpose of this document:** A complete, code-accurate reference of the current **EventPass** frontend (`frontend/`), created so you can understand every screen, color token, copy string, state machine, and test contract before refining the visual design and "un-slopping" generic AI styling — without breaking any business logic or automated tests.

---

## 1. What This Website Is & Overall Context

**EventPass** is a full-stack **Event Ticket Booking System** built with **React 19 + TypeScript (strict) + Vite + Tailwind CSS v4 + React Router v7 + `lucide-react`**.

### Core Purpose & Roles
- **Regular users (`role: 'USER'`)** register, log in, discover upcoming events, filter/search events across multiple criteria, book tickets inside an interactive modal, and view/cancel their eligible bookings.
- **Administrators (`role: 'ADMIN'`)** have all user capabilities plus an Admin Panel to create upcoming events, edit event metadata, add seat capacity to existing upcoming events, and delete events that have no active confirmed bookings.
- **No external UI component library** (no MUI, Chakra, shadcn, or Radix): every primitive (`Button`, `Input`, `Select`, `Modal`, `ConfirmDialog`, `Badge`, `Toast`, `EmptyState`, `ErrorState`) is hand-built in `frontend/src/components/ui/`.

### Key Domain & Engineering Rules Reflected in the UI
1. **Currency (INR Paise → Display Rupees):** The backend stores and transmits integer minor units (`priceMinor`, `totalPriceMinor` in paise). `formatPrice.ts` formats whole rupees without trailing decimals (e.g., `150000` → `₹1,500`) and fractional rupees with 2 decimals (`1999` → `₹19.99`).
2. **Timezones (UTC ISO ↔ Browser Local Time):** All API dates are UTC ISO-8601 strings. Filter date pickers convert local day boundaries (`00:00:00.000` to `23:59:59.999`) to UTC ISO timestamps. Event cards, bookings, and admin edit forms convert UTC ISO timestamps into local date/time displays and `YYYY-MM-DDTHH:mm` inputs.
3. **Numeric Limits:** Client and backend share mirrored constants in `frontend/src/utils/limits.ts` (`MAX_PRICE_MINOR = 100_000_000` = INR 10,00,000; `MAX_SEATS = 1_000_000`).
4. **Server-Driven Eligibility:** `MyBookingsPage` renders the `Cancel booking` button strictly when `booking.cancellable === true` (computed by the backend), and `EventCard` derives `"Book"` / `"Sold out"` / `"Started"` via `getEventBookingStatus`.
5. **Authentication & 401 Handling:** JWT tokens and user objects live in `localStorage` (`auth_token`, `auth_user`). Any non-login HTTP `401` automatically triggers `logout()` in `AuthContext` and returns the user to `/login`.

---

## 2. Application Architecture & Routing

| Route | Guard | Page Component | Purpose |
|---|---|---|---|
| `/login` | Public | `LoginPage` (`src/pages/LoginPage.tsx`) | Sign in; redirects back to `state.from.pathname` or `/` |
| `/register` | Public | `RegisterPage` (`src/pages/RegisterPage.tsx`) | Create `USER` account; redirects to `/login` with `state.registeredEmail` |
| `/` | `ProtectedRoute` | `EventsPage` (`src/pages/EventsPage.tsx`) | Browse upcoming events, debounced search/filters, book tickets modal |
| `/bookings` | `ProtectedRoute` | `MyBookingsPage` (`src/pages/MyBookingsPage.tsx`) | View ticket history newest-first, cancel eligible bookings |
| `/admin` | `AdminRoute` | `AdminPage` (`src/pages/AdminPage.tsx`) | Manage upcoming events table (Add / Edit / Add seats / Delete); non-admins redirect to `/` with `notice: 'Admin access required.'` |
| `*` | Public | `NotFoundPage` (`src/pages/NotFoundPage.tsx`) | 404 fallback linking back to `/` |

### Folder Layout (`frontend/src/`)
- `api/` — `client.ts` (`apiRequest`, `ApiError`, `configureApiClient`), `auth.api.ts`, `events.api.ts`, `bookings.api.ts`
- `context/` — `AuthContext.tsx` (`AuthProvider`, `useAuth`)
- `hooks/` — `useDebouncedValue.ts` (300ms on `EventsPage`), `useEvents.ts` (tracks `loadedKey` + isolates `400 VALIDATION_ERROR` as `filterError`), `useMyBookings.ts`
- `utils/` — `formatPrice.ts`, `formatDateTime.ts`, `eventStatus.ts`, `filterParams.ts`, `eventForm.ts`, `limits.ts`
- `components/ui/` — Reusable visual primitives
- `components/layout/` — `Navbar.tsx`, `PageContainer.tsx`, `ProtectedRoute.tsx`, `AdminRoute.tsx`
- `components/events/` — `EventFilters.tsx`, `EventGrid.tsx`, `EventCard.tsx`, `BookTicketsModal.tsx`
- `components/admin/` — `EventFormModal.tsx`, `AddSeatsModal.tsx`
- `pages/` — Route-level screens

---

## 3. Current Visual System, Palette & Tokens

There is currently **no `tailwind.config.*` theme extension and no custom webfont** in `index.html` or `src/index.css` (`src/index.css` is literally `@import 'tailwindcss';`). Everything uses **default Tailwind v4 palette colors and browser default sans/mono fonts**.

### Color Inventory Currently Used

| Role | Tailwind Classes Used | Where Used |
|---|---|---|
| **App Canvas / Background** | `bg-slate-50`, `text-slate-900` | `index.html` `<body>`, `routes.tsx` wrapper |
| **Navbar** | `bg-indigo-950/95` + `backdrop-blur-sm`, `text-white`, `text-indigo-100`, `text-indigo-200`, `border-indigo-800`, active link `bg-white/20`, hover `hover:bg-white/10`, logo icon `text-violet-300` | `Navbar.tsx` |
| **Hero Banner (`EventsPage`)** | `bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-800`, `text-white`, subtitle `text-indigo-100` | `EventsPage.tsx` |
| **Primary Brand / CTA** | `bg-indigo-600`, `hover:bg-indigo-700`, `focus-visible:ring-indigo-500`, accent text `text-indigo-600` / `text-indigo-700`, subtle boxes `bg-indigo-50/70` + `border-indigo-100` + `text-indigo-950` | `Button.tsx`, `EventCard.tsx`, `BookTicketsModal.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`, `EmptyState.tsx`, `Spinner.tsx` |
| **Card / Surface / Border** | `bg-white`, `border-slate-200`, subtle inner boxes `bg-slate-50`, dividers `border-slate-100`, dashed empty border `border-dashed border-slate-300` | All cards, `Modal.tsx`, `AdminPage.tsx` table, `EmptyState.tsx` |
| **Neutral Typography** | Headings `text-slate-900`, secondary text `text-slate-600` / `text-slate-700`, muted labels/codes `text-slate-400` / `text-slate-500` | Across all pages |
| **Category Badges** | `CONCERT`: `bg-violet-100 text-violet-800 border-violet-200`<br>`CONFERENCE`: `bg-blue-100 text-blue-800 border-blue-200`<br>`SPORTS`: `bg-emerald-100 text-emerald-800 border-emerald-200`<br>`THEATRE`: `bg-rose-100 text-rose-800 border-rose-200` | `badgeTones.ts` → `Badge.tsx` (`EventCard`, `MyBookingsPage`, `AdminPage`) |
| **Booking Status Badges** | `Confirmed`: `slate/green` → `bg-emerald-100 text-emerald-800 border-emerald-200`<br>`Cancelled`: `bg-slate-100 text-slate-700 border-slate-200` | `MyBookingsPage.tsx` |
| **Seat Progress Bar** | Empty (`0`): `bg-rose-400`; Low (`<= 20%`): `bg-amber-500`; Healthy: `bg-indigo-600`; Track: `bg-slate-100` | `EventCard.tsx` |
| **Destructive / Error** | `bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500` (`Button` `danger`), alerts `border-rose-200 bg-rose-50 text-rose-700` / `text-rose-800`, input invalid `border-rose-400 focus:border-rose-500 focus:ring-rose-200` | `Button.tsx`, `Input.tsx`, `ErrorState.tsx`, `ConfirmDialog.tsx`, `Toast.tsx`, forms |
| **Success / Status Notice** | Success toast/banner `border-emerald-200 bg-emerald-50 text-emerald-900` (`text-emerald-600` icon); admin-required route notice `border-amber-200 bg-amber-50 text-amber-900` | `Toast.tsx`, `LoginPage.tsx`, `EventsPage.tsx` |
| **Modal Backdrop** | `fixed inset-0 z-50 bg-slate-950/60 p-4 backdrop-blur-xs` | `Modal.tsx` |

### Typography, Radii, Shadows & Spacing
- **Font stack:** Default system sans-serif (`antialiased` on `<body>`), `font-mono` only on event codes inside `AdminPage` table.
- **Scale:** Page titles `text-2xl font-bold tracking-tight` (`EventsPage` hero uses `text-3xl font-extrabold tracking-tight sm:text-4xl`); card titles `text-lg font-bold`; body `text-sm`; metadata/errors `text-xs`.
- **Container width:** `max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8` (`PageContainer.tsx`).
- **Radii:** Cards/empty/error/tables `rounded-2xl`; modals `rounded-2xl`; filter container `rounded-2xl`; inner info boxes/toasts `rounded-xl`; buttons/inputs `rounded-lg`; pills/bars `rounded-full`.
- **Shadows:** `shadow-xs` (cards/tables/inputs), `shadow-sm` (navbar/auth cards), `shadow-lg` (toast), `shadow-xl` (`EventFilters` card floating inside hero), `shadow-2xl` (modals).
- **Icons (`lucide-react`):** `Ticket`, `Menu`, `X`, `Search`, `RotateCcw`, `MapPin`, `Calendar`, `Minus`, `Plus`, `RefreshCw`, `CalendarX`, `CheckCircle2`, `AlertCircle`, `Loader2`.

---

## 4. Screen-by-Screen Inventory (Layout, Copy & Behavior)

### A. Global Chrome & Navigation
- **Browser `<title>` (`index.html`):** `EventPass — Event Ticket Booking`
- **Navbar (`Navbar.tsx`):**
  - Left brand link (`/`): `Ticket` icon + `EventPass`
  - Authenticated desktop links (`hidden md:flex`): `Events` (`/`), `My Bookings` (`/bookings`), `Admin` (`/admin`, only if `isAdmin`), `{user.name} ({user.role})`, `Logout` button (`variant="secondary"`).
  - Anonymous desktop links: `Login` (`/login`), `Register` (`/register`).
  - Mobile (`md:hidden`): toggle button (`aria-label="Toggle navigation menu"`) opening stacked vertical drawer (`user.email` + `Logout` when authenticated).
- **Toast (`Toast.tsx`):** Fixed `right-4 bottom-4 z-50`, `role="status"`, `aria-live="polite"`, dismiss (`X`) button (`aria-label="Dismiss notification"`).

### B. Auth Pages (`/login` and `/register`)
- Centered card (`max-w-md mx-auto mt-10`), `rounded-2xl bg-white p-8 border border-slate-200 shadow-sm`.
- Header icon badge (`bg-indigo-50 text-indigo-600 p-3 rounded-xl`) + `<Ticket />`.
- **Login (`LoginPage.tsx`):**
  - Title: `Welcome back` / Subtitle: `Sign in to browse and book upcoming events.`
  - Status banner if redirected from register: `Account created! Sign in with your new credentials.`
  - Fields: `Email`, `Password`, full-width `Sign in` button. Footer link: `New to EventPass? Create an account`.
- **Register (`RegisterPage.tsx`):**
  - Title: `Create your account` / Subtitle: `Join EventPass to reserve tickets in seconds.`
  - Fields: `Full name`, `Email`, `Password` (`Minimum 8 characters`), full-width `Create account` button. Footer link: `Already have an account? Sign in`.

### C. Events Dashboard (`/`, `EventsPage.tsx`)
1. **Gradient Hero (`from-indigo-950 via-indigo-900 to-violet-800`):**
   - Headline: `Live events, zero hassle.`
   - Subtitle: `Discover concerts, tech conferences, sports finals, and theatre nights near you.`
   - Embedded white floating card (`EventFilters.tsx`):
     - Header: `Find your next event` + `Reset filters` ghost button.
     - Optional `role="alert"` server validation banner (`Please check your filters.` + unmapped field details).
     - Responsive grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`): `Event name`, `Venue`, `Category` (`All categories`, `Concert`, `Conference`, `Sports`, `Theatre`), nested 2-col `Min price (₹)` / `Max price (₹)` (`type="text" inputMode="decimal"`), `Date from` (`type="date"`), `Date to` (`type="date"`).
     - Invalid inputs validate live via `validateEventFilters(draft)` (showing inline error + `aria-invalid="true"` + `aria-describedby` + `role="alert"`) while keeping the last valid results and skipping API calls until fixed.
2. **Events Section (`PageContainer`):**
   - Optional amber route notice (`Admin access required.`).
   - Section bar: `Upcoming Events` + count (`{N} event` / `{N} events`).
   - **Loading (`EventGrid.tsx`):** 6 `animate-pulse` card skeletons (`aria-label="Loading events"`).
   - **Error (network/5xx only):** `ErrorState` with `Retry` button (`400 VALIDATION_ERROR` stays inline in `EventFilters` and keeps prior cards visible!).
   - **Empty:** `EmptyState` (`No events match your filters` with `Clear filters` button, or `No upcoming events yet`).
   - **Grid:** `grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` of `EventCard`s.
3. **Event Card (`EventCard.tsx`):**
   - Top row: Category `Badge` + `event.code`.
   - `<h2>`: `event.name`, then venue (`MapPin`), local `startsAt` (`Calendar`).
   - Seat bar: `Seats remaining` + `{seatsAvailable} / {totalSeats}` + color-coded bar (`rose-400` / `amber-500` / `indigo-600`).
   - Bottom bar: `Ticket price` + formatted INR price + action button (`Book`, `Sold out`, or `Started` via `eventStatus.ts`).
4. **Booking Modal (`BookTicketsModal.tsx`):**
   - Title: `Book tickets — {event.name}` (keyed by `event.id` to reset cleanly).
   - Summary box (`bg-slate-50`), quantity `-` / number input (`id="ticket-quantity"`, clamped `1..seatsAvailable`) / `+`, highlighted live total (`bg-indigo-50/70`, `data-testid="booking-total"`), inline error alert, `Cancel` + `Confirm booking`.
   - On success: closes modal, shows toast (`Booked N ticket(s) successfully!`), reloads events.

### D. My Bookings (`/bookings`, `MyBookingsPage.tsx`)
- Header: `My Bookings` + subtitle + booking count (`{N} booking` / `{N} bookings`).
- **States:** 3 skeleton cards (`aria-label="Loading bookings"`), `ErrorState` with `Retry`, or `EmptyState` (`No bookings yet` with `<Link to="/">Browse events</Link>`).
- **Booking Cards (`data-testid="booking-card"`):** Stacked `space-y-4`, desktop row (`sm:flex-row sm:items-center`).
  - Left: Category `Badge`, Status `Badge` (`Confirmed` green / `Cancelled` slate), `event.code`, `<h2>` `event.name`, venue + local `startsAt`, `Booked on {bookedAt}`.
  - Right: `Tickets: {tickets}`, bold INR `totalPriceMinor` (`data-testid="booking-total"`), and `Cancel booking` (`variant="danger"`) **only when `booking.cancellable === true`**.
- **Cancel Confirmation (`ConfirmDialog.tsx`):** `title="Cancel booking"`, danger confirm `"Yes, cancel booking"`, displays API errors (e.g. `409 EVENT_ALREADY_STARTED`) inside the dialog (`role="alert"`).

### E. Admin Panel (`/admin`, `AdminPage.tsx`)
- Header: `Admin Panel` + subtitle + `Add event` button (`Plus` icon).
- **Known API limitation:** Currently lists **upcoming events only** (`useEvents({})` calls `GET /api/events`).
- **States:** `aria-label="Loading admin events"` skeleton, `ErrorState` with `Retry`, `EmptyState` (`No upcoming events` + `Add event`).
- **Responsive Table:** `overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs`, columns: `Code` (monospace), `Event` (`name` + category badge + venue below), `Date` (local), `Price` (`data-testid="admin-price-${event.id}"`), `Seats` (`{seatsAvailable} / {totalSeats}`), `Actions` (`Edit`, `Add seats`, `Delete`).
- **Event Form Modal (`EventFormModal.tsx`):**
  - Titles: `Add event` / `Edit event`; submit buttons: `Create event` / `Save changes`.
  - Fields: `Event code`, `Category`, `Event name`, `Venue`, `Starts at` (`datetime-local`, local round-trip), `Price (INR)`, plus `Total seats` on create OR read-only seat box (`{seatsAvailable} / {totalSeats} seats available (read-only)`) on edit (`PUT` intentionally omits seat fields). Maps server `400` field details and `409` duplicate code.
- **Add Seats Modal (`AddSeatsModal.tsx`):**
  - Title: `Add seats — {event.name}`, shows current capacity, `Seats to add` (`1..1,000,000`), `Cancel` + `Confirm seats`, displays `409 EVENT_ALREADY_STARTED` and `409 SEAT_CAPACITY_EXCEEDED` inline.
- **Delete Dialog (`ConfirmDialog.tsx`):** `title="Delete event"`, `"Yes, delete"`, surfaces `409 EVENT_HAS_ACTIVE_BOOKINGS` inside dialog.

---

## 5. UI Primitives Reference (`frontend/src/components/ui/`)

| Component | Key Props / Variants | Accessibility & Behavior |
|---|---|---|
| `Button.tsx` | `variant`: `'primary' \| 'secondary' \| 'ghost' \| 'danger'`; `loading?: boolean`; default `type="button"` | Sets `disabled` + `aria-disabled`; renders spinning `<Loader2 />` when `loading` |
| `Input.tsx` | `label: string`; `error?: string`; native input props | Auto `useId()`, `aria-invalid`, `aria-describedby` linked to `<p id=... role="alert">` |
| `Select.tsx` | `label: string`; `options: { value, label }[]` | Auto `useId()` `<label>` association |
| `Badge.tsx` + `badgeTones.ts` | `tone`: `'violet' \| 'blue' \| 'green' \| 'rose' \| 'slate'` | Pill span (`rounded-full border px-2.5 py-0.5 text-xs font-semibold`) |
| `Modal.tsx` | `open`, `title`, `onClose`, `children` | `role="dialog"`, `aria-modal="true"`, `aria-labelledby="modal-title"`, backdrop click & `Escape` key close, close button `aria-label="Close modal"` |
| `ConfirmDialog.tsx` | `open`, `title`, `message`, `confirmLabel`, `cancelLabel`, `confirmVariant`, `loading`, `error`, `onConfirm`, `onCancel` | Wraps `Modal`; ignores `Escape`/backdrop close while `loading`; renders `role="alert"` for `error` |
| `EmptyState.tsx` | `title`, `message`, `action?` | Dashed white card with circular icon container |
| `ErrorState.tsx` | `message`, `onRetry` | `role="alert"` rose card with `Retry` button |
| `Toast.tsx` | `toast: { id, type: 'success' \| 'error', message } \| null`, `onDismiss` | Fixed bottom-right `role="status"` `aria-live="polite"` |

---

## 6. Why It Looks "AI-Generated" Right Now (Design Critique & Redesign Ideas)

If you want to "un-slop" the UI and make it feel like a bespoke, human-crafted ticketing product without altering business logic, target these exact spots:

1. **Default Indigo-to-Violet SaaS Gradient (`EventsPage.tsx` + `Navbar.tsx`):**
   - *Current:* `indigo-950` + `from-indigo-950 via-indigo-900 to-violet-800` + `bg-indigo-600` buttons + `bg-slate-50` canvas is the single most recognizable AI Tailwind template signature.
   - *Ideas:* Pick an editorial/box-office palette (e.g., warm paper `#FAF8F5` or crisp stone canvas `#F7F6F2`, deep ink/charcoal `#141413` or `#18181B`, and one bold accent like vermilion/terracotta `#D94E28`, cobalt `#1D4ED8`, or stadium emerald `#0F766E`), with clear contrast and non-purple defaults.
2. **Default System Font Stack (`index.html` / `index.css`):**
   - *Current:* Zero font customization — headings, prices, ticket codes, and body all look identical.
   - *Ideas:* Pair an expressive geometric/editorial display font (e.g., *Plus Jakarta Sans*, *Space Grotesk*, or *Instrument Sans*) for headings/prices with tabular numerals (`tabular-nums`) for prices, dates, and seat counts, and crisp monospace for event codes (`CONC-001`).
3. **Generic AI Tagline & Card Uniformity:**
   - *Current:* Hero says `"Live events, zero hassle."` + centered rounded cards everywhere (`rounded-2xl` on filters, cards, auth, tables, alerts).
   - *Ideas:* Replace generic copy (keep test-matched labels/buttons safe—see Section 7!), give `EventCard` stronger visual hierarchy (category + date header strip, ticket-stub divider/perforation feel or sharper `rounded-xl` / `1px` crisp borders instead of floaty shadows), and make `EventFilters` feel integrated into a cohesive toolbar rather than a floating white box over a purple gradient.
4. **Navbar & Auth Pages Feel Detached:**
   - *Current:* Auth pages float a centered `max-w-md` card below a dark navbar (`mt-10`) with a generic icon badge on top (`<Ticket />`).
   - *Ideas:* Use a cleaner split or architectural card layout on `/login` & `/register`, and refine `Navbar` height, active-link indicator (bottom underline or crisp pill), and user badge formatting.
5. **My Bookings & Admin Polish:**
   - *Current:* `MyBookingsPage` cards show category badge + status badge + code in a small chip cluster; `AdminPage` puts full heavy solid buttons (`Edit`, `Add seats`, `Delete`) in every table row, which gets noisy on wider tables.
   - *Ideas:* Give bookings a ticket-pass visual layout (left main event stub, right vertical rule with seats + price + action), and make `AdminPage` table row actions lighter (`secondary`/`ghost` + subtle icon/text buttons) with better visual alignment.

---

## 7. Test-Coupled Contracts ("Do-Not-Break" Selectors)

The **55 Vitest + React Testing Library tests** query the DOM by accessible role, label text, and specific test IDs. When editing JSX/styles, **preserve these exact labels, roles, and attributes** (or update the corresponding test consciously):

### Preserved `data-testid` Attributes
- `data-testid="booking-total"` — in `BookTicketsModal.tsx` and `MyBookingsPage.tsx`
- `data-testid="booking-card"` — on each booking `<article>` in `MyBookingsPage.tsx`
- `data-testid="admin-price-${event.id}"` — price `<td>` in `AdminPage.tsx`

### Preserved Accessible Labels, Roles, Headings & Button Text
- **Navbar (`Navbar.test.tsx`):** links named `'Events'`, `'My Bookings'`, `'Admin'`, `'Login'`, `'Register'`.
- **Login / Register (`AuthPages.test.tsx`):**
  - Labels matching `/email/i`, `/password/i`, `/full name/i`
  - Buttons matching `/sign in/i`, `/create account/i`
- **Events Page & Filters (`EventsPage.test.tsx`, `EventsComponents.test.tsx`):**
  - Filter labels: `/event name/i`, `/venue/i`, `'Category'`, `/min price/i`, `/max price/i`, `'Date from'`, `'Date to'`
  - Filter buttons: `/reset filters/i`, `/clear filters/i`, `/retry/i`
  - Card button text: `'Book'`, `'Sold out'`, `'Started'`
  - Modal buttons: `/increase tickets/i`, `/decrease tickets/i`, `/confirm booking/i`
  - Error/status roles: `Input` must keep `aria-invalid`, `aria-describedby`, and `role="alert"` on its field error `<p>`; server filter banner uses `role="alert"` with `"Please check your filters."`; `Toast` uses `role="status"`.
- **My Bookings (`MyBookingsPage.test.tsx`):**
  - Skeleton container `aria-label="Loading bookings"`
  - Status badge strings `'Confirmed'` and `'Cancelled'`
  - Action buttons: `'Cancel booking'`, `'Yes, cancel booking'`, `'Retry'`, empty-state link matching `/browse events/i` pointing to `/`
- **Admin Page & Modals (`AdminPage.test.tsx`):**
  - Skeleton container `aria-label="Loading admin events"`
  - Table wrapper `<div className="overflow-x-auto ...">` (`table.parentElement` is asserted to have class `overflow-x-auto`!)
  - Buttons: `/add event/i`, `'Edit'`, `'Add seats'`, `'Delete'`, `'Create event'`, `'Save changes'`, `'Confirm seats'`, `'Yes, delete'`, `'Cancel'`, `'Retry'`
  - Modal dialog titles (`modal-title`): `'Add event'`, `'Edit event'`, `/add seats/i`, `'Delete event'`
  - Form labels: `'Event code'`, `'Event name'`, `'Venue'`, `'Category'`, `'Starts at'`, `'Price (INR)'`, `'Total seats'`, `'Seats to add'`
  - Edit-mode read-only seats text: `{seatsAvailable} / {totalSeats} seats available (read-only)`
- **ConfirmDialog (`ConfirmDialog.test.tsx`) & Modal (`Modal.tsx`):**
  - Dialog must keep `role="dialog"`, `aria-modal="true"`, `aria-labelledby="modal-title"`, `Escape` key handler, and `role="alert"` error container.

---

## 8. Quick Workflow Tip for Refining Safely

When you edit styles and layout in `frontend/src/`:
1. Run `Set-Location frontend; npm test` to verify all 55 behavioral/accessibility tests stay green.
2. Run `npm run typecheck`, `npm run lint`, and `npm run build` to verify TypeScript, ESLint, and Tailwind v4 compilation.
3. Run `npm run format` (Prettier) before committing UI polish changes.
