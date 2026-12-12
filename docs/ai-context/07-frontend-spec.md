# 07 — Frontend Specification

Stack: **React + TypeScript + Vite + Tailwind CSS + React Router**. Use Tailwind utility classes only (no MUI/Chakra/shadcn) so every style is easy to explain. `lucide-react` icons are allowed. Use the current official Tailwind + Vite setup guide.

## 1. Pages and routes

| Route | Access | Page |
|---|---|---|
| `/login` | public | Login form |
| `/register` | public | Registration form |
| `/` | logged in | **Events dashboard**: search/filter bar + grid of upcoming events |
| `/bookings` | logged in | **My Bookings** |
| `/admin` | admin only | **Admin panel**: events table, add/edit/delete, add seats |
| `*` | any | Friendly 404 |

Route guards: anonymous → redirect to `/login`; non-admin on `/admin` → redirect to `/` with a message. After login, return to the originally requested page.

## 2. Folder structure

```
frontend/
├── index.html  vite.config.ts  tailwind setup  .env.example (VITE_API_URL)
└── src/
    ├── main.tsx  App.tsx  routes.tsx
    ├── api/            client.ts (fetch wrapper: base URL, token header, error parsing),
    │                   auth.api.ts, events.api.ts, bookings.api.ts
    ├── context/        AuthContext.tsx (user, token, login, logout, isAdmin)
    ├── hooks/          useEvents, useBookings, useDebouncedValue
    ├── components/
    │   ├── layout/     Navbar, PageContainer, ProtectedRoute, AdminRoute
    │   ├── ui/         Button, Input, Select, Modal, Badge, Spinner, EmptyState, Toast, ConfirmDialog
    │   ├── events/     EventCard, EventGrid, EventFilters, BookTicketsModal
    │   ├── bookings/   BookingCard (or BookingRow)
    │   └── admin/      EventForm, EventsTable, AddSeatsModal
    ├── pages/          LoginPage, RegisterPage, EventsPage, MyBookingsPage, AdminPage, NotFoundPage
    ├── types/          event.ts, booking.ts, user.ts, api.ts
    └── utils/          formatPrice.ts (paise → ₹), formatDateTime.ts, eventStatus.ts
```

## 3. Behaviour details

**Auth:** JWT kept in `localStorage` (note the XSS trade-off in interview notes). `api/client.ts` attaches `Authorization`. On a `401` response → log out and go to `/login`.

**Events dashboard (F-03, F-04, F-05)**
- Card shows: name, category badge (colour per category), venue, date/time (local), price (₹), seats left (e.g. "120 / 500" with a small progress bar).
- Filters: name, venue, category select, date from/to, min/max price (entered in ₹, converted to paise), **Reset** button. Debounce text inputs (~400 ms). Calls `GET /api/events/search` with only the filled params; no filters → `GET /api/events`.
- **Book button states** (put this in `utils/eventStatus.ts` and unit test it):
  - `seatsAvailable === 0` → disabled, label **"Sold out"**
  - `startsAt <= now` → disabled, label **"Started"**
  - otherwise enabled "Book"
- Clicking Book opens **BookTicketsModal**: stepper/number input, min 1, max `seatsAvailable`, live total = unit price × quantity, Confirm button. Show API errors inside the modal (e.g. someone booked the last seats meanwhile). On success: close modal, toast, refresh the events list.
- States: loading skeletons, empty state ("No events match your filters"), error state with retry.

**My Bookings (F-06):** list newest first. Each shows event name, venue, event date/time, tickets, total, booked-at, status badge (green *Confirmed* / grey *Cancelled*). **Cancel button only when `cancellable === true`** (from API). Click → ConfirmDialog (in-page, not `window.confirm`) → call API → toast → refresh. Empty state with link to the events page.

**Admin (F-07):** table of events (code, name, date, price, seats available/total) with actions: **Edit**, **Delete** (ConfirmDialog; show the 409 message if bookings exist), **Add seats** (small modal, positive integer). **Add event** button opens `EventForm`. Form validates client-side (required, price ≥ 0, seats ≥ 1, future date) and shows server errors (duplicate event code) on the form. Admin can see all upcoming events.

**Forms:** inline field errors, disabled submit while loading, password min 8, accessible labels.

## 4. Design direction (F-08, show creativity but stay clean)

- Modern, "night out" feel: a deep indigo/violet gradient hero header with a short tagline and a prominent search bar; clean light content area (optionally a dark-mode toggle if time permits).
- Rounded cards with soft shadows, hover lift, category-coloured chips (concert = violet, conference = blue, sports = green, theatre = rose).
- A consistent spacing scale, one font family (system or a single Google Font), clear type hierarchy.
- **Responsive:** 1 column on mobile, 2 on tablet, 3–4 on desktop; navbar collapses to a menu on mobile; tables in admin scroll horizontally on small screens.
- **Accessibility basics:** semantic HTML5 (`header`, `nav`, `main`, `section`), labels, focus rings, `aria-disabled`/`disabled` correct on buttons, sufficient colour contrast, keyboard-closable modals.
- Micro-interactions: toasts, button loading spinners, skeleton loaders.

## 5. Testing (Vitest + React Testing Library)

Mock the `api/` modules, not `fetch` internals. Required tests are listed in `04-tdd-workflow.md` (Frontend section). Write the test first for the logic-bearing parts (`eventStatus`, `formatPrice`, `BookTicketsModal`, `ProtectedRoute`, `EventFilters`, `MyBookingsPage`). Purely visual styling does not need TDD, but still commit small and often.

## 6. Screenshots (for README)

At the end capture (desktop + one mobile view): login, register, events dashboard with filters, book modal, My Bookings (with a cancelled and a confirmed item), admin panel (table + add event form + add seats). Save as `docs/screenshots/*.png`.
