# CrowdLine

[![CI](https://github.com/https-meet/event-booking-system/actions/workflows/ci.yml/badge.svg)](https://github.com/https-meet/event-booking-system/actions/workflows/ci.yml)

**CrowdLine** is a full-stack Event Ticket Booking System built with strict Red → Green → Refactor Test-Driven Development (TDD). Users can register, sign in, browse and filter upcoming events, book tickets with concurrency-safe seat reservations, and cancel eligible bookings before start time; administrators can create events, edit event metadata, add seat capacity, and delete events that have no active confirmed bookings.

---

## Features

### Users
- **Authentication & password policy:** Register (`POST /api/auth/register`) and sign in (`POST /api/auth/login`) with JWT bearer tokens. New accounts enforce ≥ 8 characters, at least one uppercase letter, one lowercase letter, one digit (`0-9`), and one special character (excluding letters, digits, and spaces), guided by a live checklist on the registration form.
- **Events dashboard (`/`):** View upcoming events ordered by start time with localized dates, INR pricing (`Free` for zero-priced events), seat availability meters (`Few left` ≤ 20%), poster art (optional URL or deterministic flat-SVG fallback), and live `Book` / `Sold out` / `Started` status buttons.
- **Search & filter:** Filter upcoming events in combination (`AND`) by event name, venue, category (`Concert`, `Conference`, `Sports`, `Theatre`), price range (INR converted to integer paise), and local calendar date range, with client-side validation and error isolation that keeps the event grid intact.
- **Book tickets:** Reserve 1..N tickets (up to `seatsAvailable` / `MAX_SEATS`) inside an interactive modal with live total price calculation and immediate seat updates.
- **My Bookings (`/bookings`):** View personal bookings newest first with short reference codes (`REF`), booked timestamps, `CONFIRMED` / `CANCELLED` tags, and an in-page confirmation dialog to cancel bookings when `cancellable === true`.

### Admins
- **Protected Admin panel (`/admin`):** Role-guarded dashboard displaying a live summary strip (`upcoming · sold out · few left · seats open`) and a responsive events table.
- **Manage events:** Create upcoming events (with optional `https://` or `/posters/*.svg` poster URL and live fallback preview), edit metadata without modifying seat fields, atomically add seats (`add-seats` capped at `1,000,000` total seats), and delete events when no confirmed bookings exist (`409 EVENT_HAS_ACTIVE_BOOKINGS` otherwise).

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend API** | Node.js (v24), TypeScript 6 (`strict`), Express 5, Zod 4 |
| **Database & ORM** | PostgreSQL 16 (via Docker Compose), Prisma 7 (`@prisma/adapter-pg` + `pg`) |
| **Security & Auth** | `jsonwebtoken` (JWT), `bcrypt`, `helmet`, `cors`, strict Zod `.strict()` schemas |
| **Frontend SPA** | React 19, TypeScript 6 (`strict`), Vite 8, Tailwind CSS v4, React Router v7, `lucide-react`, self-hosted `@fontsource` fonts |
| **Testing** | Backend: Jest 30 + Supertest (unit tests with fakes + integration tests on real PostgreSQL). Frontend: Vitest 5 + React Testing Library + `jsdom` |
| **Tooling & CI** | Docker Compose, ESLint 10, Prettier 3, GitHub Actions |

---

## Architecture Overview

Backend modules follow constructor-injected **clean layered SOLID design**:

```text
HTTP Request
   │
   ▼
Route ──► Middleware (authenticate, requireRole, validateBody/validateQuery)
   │
   ▼
Controller   (HTTP request parsing ⇄ service call ⇄ JSON response)
   │
   ▼
Service      (All business rules: AuthService, EventService, BookingService)
   │
   ▼
Repository   (Interfaces + Prisma implementations & transactions; no business rules)
   │
   ▼
PostgreSQL   (Dev DB + isolated Test DB)
```

Wiring happens in one composition root (`backend/src/composition-root.ts`) so unit tests swap in `Fake*Repository` doubles and `FakeClock`, while integration tests run against the real `ticketbooking_test` Postgres database.

### Folder Structure

```text
event-ticket-booking/
├── .github/workflows/ci.yml        # GitHub Actions pipeline (Postgres 16 + backend/frontend CI)
├── AGENTS.md                       # AI engineering & TDD rules
├── docker-compose.yml              # Postgres 16 container + healthcheck
├── docker/init-db.sql              # Creates ticketbooking_test alongside ticketbooking_dev
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma           # User, Event, Booking models
│   │   ├── migrations/             # Prisma SQL migrations
│   │   ├── seed.ts / seed-admin.ts # Idempotent admin seed from ADMIN_* env vars
│   │   └── seed-demo.ts            # Idempotent demo events seed (incl. sold-out & past event)
│   ├── scripts/                    # Test DB migrator & test report generator
│   ├── src/
│   │   ├── app.ts                  # Express app builder (helmet, cors, JSON, routes, errorHandler)
│   │   ├── composition-root.ts     # Single DI container wiring services, repos, clock, crypto
│   │   ├── server.ts               # Env validation & HTTP listener
│   │   ├── config/env.ts           # Fail-fast Zod env parser
│   │   ├── modules/                # auth/, users/, events/, bookings/
│   │   └── shared/                 # errors/, middleware/, services/, limits.ts, password.ts, poster-url.ts
│   └── tests/                      # unit/, integration/, fakes/, helpers/
├── frontend/
│   ├── index.html                  # App shell title & inline SVG favicon
│   ├── public/posters/             # 8 original flat-SVG event posters
│   ├── scripts/                    # Frontend Vitest report generator
│   └── src/
│       ├── api/                    # Fetch wrapper (`client.ts`) + typed API clients
│       ├── components/             # layout/, ui/, events/, bookings/, admin/
│       ├── config/brand.ts         # Single source of truth for `BRAND_NAME` ('CrowdLine')
│       ├── context/AuthContext.tsx # Auth state & localStorage token handling
│       ├── hooks/                  # useEvents, useMyBookings, useDebouncedValue
│       ├── pages/                  # LoginPage, RegisterPage, EventsPage, MyBookingsPage, AdminPage, NotFoundPage
│       ├── types/                  # Shared TS DTOs matching API spec
│       └── utils/                  # Price/date/filter/poster/password/status helpers & limits
├── docs/
│   ├── ai-context/                 # Requirements (01), architecture (02), API spec (03), TDD (04), etc.
│   ├── screenshots/                # Desktop & mobile app screenshots
│   ├── test-report/                # Saved backend & frontend test and coverage reports
│   ├── walkthrough/                # Step-by-step explanations of every feature (01..06)
│   ├── INTERVIEW-NOTES.md          # Glossary, trade-offs, concurrency notes, Q&A
│   ├── AI-USAGE-LOG.md             # Chronological AI collaboration log
│   └── PROGRESS.md                 # Roadmap & requirement verification checklist
└── prompts/                        # Unedited exported AI sessions
```

---

## Quick Start

### Prerequisites
- **Node.js 24 LTS** (tested with `v24.15.0`; Prisma 7.10 + `@prisma/adapter-pg` requires Node `>= 20.19` / `>= 22.12`, and CI runs Node `24`)
- **npm** (bundled with Node.js)
- **Docker** & **Docker Compose** (for PostgreSQL 16)

### 1. Windows PowerShell Setup

Clone the repository and start PostgreSQL:

```powershell
git clone https://github.com/https-meet/event-booking-system.git
cd event-booking-system
docker compose up -d --wait
```

Create environment files from the templates:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Install dependencies, generate Prisma Client, run migrations on both dev and test databases, seed the admin + demo events, and start the backend API (Terminal 1):

```powershell
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:test:migrate
npm run db:seed
npm run db:seed:demo
npm run dev
```

In a second terminal, install frontend dependencies and start Vite (Terminal 2):

```powershell
cd frontend
npm install
npm run dev
```

### 2. macOS / Linux Setup

```bash
git clone https://github.com/https-meet/event-booking-system.git
cd event-booking-system
docker compose up -d --wait
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Terminal 1 (backend):

```bash
cd backend && npm install && npx prisma generate && npx prisma migrate deploy && npm run db:test:migrate && npm run db:seed && npm run db:seed:demo && npm run dev
```

Terminal 2 (frontend):

```bash
cd frontend && npm install && npm run dev
```

### Default URLs & Demo Credentials

- **Frontend App:** [http://localhost:5173](http://localhost:5173)
- **Backend API:** [http://localhost:4000](http://localhost:4000)
- **Health Check:** `GET http://localhost:4000/api/health` → `200 { "status": "ok" }`

**Demo Admin Login (from `backend/.env.example`):**
- **Email:** `admin@example.com`
- **Password:** `AdminPass!2026`

> **Security & `.env` Note:** Change `ADMIN_PASSWORD` and `JWT_SECRET` in `.env` before deploying anywhere non-local. Note that `dotenv` treats an unquoted `#` character as an inline comment, so wrap passwords containing `#` in quotes (or use another special character such as `!`).
> **Registration Password Policy:** Any newly registered user (or seeded admin) must use at least **8 characters** containing **1 uppercase letter**, **1 lowercase letter**, **1 number (`0-9`)**, and **1 special character** (not a letter, digit, or space).

---

## Running Tests & Verification

Ensure the PostgreSQL container is running (`docker compose up -d --wait`) and test migrations are applied (`npm run db:test:migrate` inside `backend/`) before running backend integration tests.

### Backend (`cd backend`)
```powershell
npm test                 # Run all unit + real-Postgres integration tests serially (--runInBand)
npm run test:unit        # Fast unit tests using fake repositories and FakeClock
npm run test:integration # HTTP Supertest + real PostgreSQL test DB suites
npm run test:coverage    # Run all backend tests with Jest coverage table
npm run test:report      # Generate docs/test-report/backend-test-report.txt & backend-coverage.txt
npm run lint             # ESLint check
npm run typecheck        # TypeScript strict check (tsc --noEmit)
```

### Frontend (`cd frontend`)
```powershell
npm test                 # Vitest + React Testing Library suite
npm run test:coverage    # Vitest run with v8 coverage report
npm run test:report      # Generate docs/test-report/frontend-test-report.txt
npm run lint             # ESLint check
npm run typecheck        # TypeScript strict check (tsc -b --noEmit)
npm run build            # Type-check + Vite production build
```

---

## Test Report

Generated from fresh sequential `npm run test:report` runs on `release/prep`:

- **Backend:** **25 / 25 suites passed**, **125 / 125 tests passed** (`jest --runInBand`)
  - Coverage (`All files`): **96.76% Statements · 89.37% Branches · 100% Functions · 96.74% Lines**
  - Services: `auth.service.ts` **100% lines**, `events.service.ts` **96.29% lines**, `bookings.service.ts` **97.56% lines**
  - Full reports: [backend-test-report.txt](docs/test-report/backend-test-report.txt) · [backend-coverage.txt](docs/test-report/backend-coverage.txt)
- **Frontend:** **18 / 18 test files passed**, **81 / 81 tests passed** (`vitest run`)
  - Coverage (`All files`): **89.17% Statements · 84.98% Branches · 82.62% Functions · 90.43% Lines**
  - Full report: [frontend-test-report.txt](docs/test-report/frontend-test-report.txt)

---

## API Summary

Full request/response schemas, error codes, and field constraints live in [docs/ai-context/03-api-spec.md](docs/ai-context/03-api-spec.md). All errors follow `{ "error": { "code", "message", "details" } }`.

| ID | Method & Path | Access | Key Status Codes | Purpose |
|---|---|---|---|---|
| E-01 | `POST /api/auth/register` | Public | `201`, `400`, `409` | Register a `USER` (rejects `role` and weak passwords) |
| E-02 | `POST /api/auth/login` | Public | `200`, `400`, `401` | Authenticate and return `{ token, user }` |
| E-03 | `POST /api/events` | Admin | `201`, `400`, `401`, `403`, `409` | Create upcoming event (`seatsAvailable = totalSeats`) |
| E-04 | `GET /api/events` | Logged in | `200`, `401` | List upcoming events (`startsAt > now`) ascending |
| E-05 | `GET /api/events/search` | Logged in | `200`, `400`, `401` | Filter upcoming events (`name`, `venue`, `category`, dates, prices) |
| E-06 | `PUT /api/events/:id` | Admin | `200`, `400`, `401`, `403`, `404`, `409` | Update metadata (rejects seat fields & started events) |
| E-07 | `DELETE /api/events/:id` | Admin | `204`, `401`, `403`, `404`, `409` | Atomically delete if no `CONFIRMED` bookings exist |
| E-08 | `POST /api/events/:id/book` | Logged in | `201`, `400`, `401`, `404`, `409` | Atomically reserve `1..N` seats and snapshot ticket price |
| E-09 | `POST /api/events/:id/add-seats` | Admin | `200`, `400`, `401`, `403`, `404`, `409` | Atomically add seats within `MAX_SEATS` capacity |
| E-10 | `GET /api/bookings/me` | Logged in | `200`, `401` | Caller's bookings newest first + server `cancellable` flag |
| E-11 | `POST /api/bookings/:id/cancel` | Owner | `200`, `401`, `403`, `404`, `409` | Atomically cancel booking & return seats once |
| — | `GET /api/health` | Public | `200` | Process liveness probe (`{ "status": "ok" }`) |

---

## Screenshots

| Login (`1440×900`) | Register with Live Checklist (`1440×900`) |
|---|---|
| ![CrowdLine Login page](docs/screenshots/01-login.png) | ![CrowdLine Register page](docs/screenshots/02-register.png) |
| **Events Dashboard (`1440×900`)** | **Filtered Events (`Venue: Mumbai`)** |
| ![CrowdLine Events dashboard](docs/screenshots/03-events-dashboard.png) | ![Filtered events view](docs/screenshots/04-events-filters.png) |
| **Book Tickets Modal** | **My Bookings (Confirmed + Cancelled)** |
| ![Book tickets modal](docs/screenshots/05-book-modal.png) | ![My Bookings page](docs/screenshots/06-my-bookings.png) |
| **Admin Panel (`1440×900`)** | **Admin Add Event Form** |
| ![Admin panel table](docs/screenshots/07-admin-panel.png) | ![Admin Add Event modal](docs/screenshots/08-admin-event-form.png) |
| **Mobile Events View (`375×812`)** | |
| ![Mobile events card view](docs/screenshots/09-mobile-events.png) | |

---

## How to Read the Commit History

The repository preserves full non-squashed branch merges (`--no-ff`) and individual TDD **Red → Green → Refactor** commits with `Co-authored-by` trailers (`280` commits prior to this `README.md` addition; verify live with `git rev-list --count HEAD`).

Inspect the graph locally:
```bash
git log --oneline --graph --decorate -n 30
```

Example real **RED → GREEN → REFACTOR** cycles from `git log`:
```text
* cff209a test(events): add failing unit tests for EventService.addSeats      # RED
* e4f0260 feat(events): implement EventService.addSeats                       # GREEN
* d4ec0a4 refactor(events): extract upcoming-event guards in EventService     # REFACTOR
```
```text
* 0ecdb5d test(frontend): add failing tests for MAX_PRICE_MINOR and MAX_SEATS # RED
* 3a35fd5 fix(frontend): enforce MAX_PRICE_MINOR and MAX_SEATS client checks  # GREEN
* 7500e55 refactor(limits): extract parsePriceFilterField and format test     # REFACTOR
```

---

## Design Decisions & Trade-offs

- **Integer paise instead of floating-point currency:** Prices (`priceMinor`, `unitPriceMinor`, `totalPriceMinor`) stay exact integers in Postgres (`₹1 = 100 paise`). Frontend form parsing splits strings on `.` instead of `Number(v) * 100` to prevent binary float drift (`19.99 -> 1999`).
- **Atomic conditional updates prevent race conditions:** Booking (`seatsAvailable >= tickets`), cancelling (`status = 'CONFIRMED'`), seat additions (`totalSeats <= MAX_SEATS - seats`), and event deletion (`bookings: { none: { status: 'CONFIRMED' } }`) each execute check-and-write in a single PostgreSQL statement inside `prisma.$transaction`, eliminating TOCTOU races without table locks.
- **Price snapshot on `Booking`:** Each booking records `unitPriceMinor` and `totalPriceMinor` at purchase time so later admin price updates on an event never alter past receipts.
- **Explicit `403 FORBIDDEN` on foreign booking cancellation:** Cancelling someone else's booking returns `403` after `404` lookup rather than masking existence as `404`, matching [01-requirements.md](docs/ai-context/01-requirements.md) Decision 10 while leaving seats unchanged.
- **Upcoming-only lists & the client `"Started"` state:** `GET /api/events` and `GET /api/events/search` return only events with `startsAt > now`. The frontend `getEventBookingStatus` utility still keeps the `"Started"` disabled branch so that if an already-loaded event passes its start time while the tab stays open, the UI disables booking before the server enforces `409 EVENT_ALREADY_STARTED`.
- **Optional poster `imageUrl` vs file uploads:** Accepting validated `https://` URLs (`new URL()`, hostname required, no credentials) or relative `^/[^/\\]` paths avoids multipart storage/malware-scanning infrastructure, while deterministic flat-SVG `posterArt(code, category)` guarantees cards work offline and on load errors.
- **No pagination & no Redis:** Given the bounded kata dataset and single-node Express + Postgres setup, cursor pagination and external Redis caching were intentionally omitted to keep code clear, transactional, and easy to reason about.

---

## Known Limitations & Future Work

- **No profile editing or password change:** Users can register and log in, but self-service profile updates and password rotation are not implemented yet.
- **No dark mode:** UI uses the single light/ink "Box Office" palette (`paper`, `surface`, `ink`, `ticket`, `#E0600F` purchase accent).
- **Not yet deployed live:** `.github/workflows/ci.yml` automates build/test CI, while managed Postgres (`Neon`/`Render`), API hosting (`Render`/`Railway`), and static frontend deployment (`Vercel`/`Netlify`) remain future steps.
- **Poster image URLs only (no upload pipeline):** Admins link `https://` or local SVG paths rather than uploading binaries to object storage (S3/R2).
- **No QR ticket check-in:** Bookings display a short booking reference (`REF`), whereas scannable QR codes require a dedicated check-in endpoint and scanner flow.
- **No pagination on lists:** `GET /api/events`, `GET /api/events/search`, and `GET /api/bookings/me` return unpaginated arrays; large production datasets need cursor pagination.
- **Admin table shows upcoming events only:** Because the API exposes upcoming lists only, past events are absent from `/admin` until a dedicated `GET /api/admin/events` endpoint is added.
- **No rate limiting:** Auth and booking routes lack `express-rate-limit` throttling against brute-force or automated floods.
- **JWT in `localStorage` instead of `HttpOnly` cookies & refresh tokens:** Simplifies CORS/SPA headers at the cost of XSS token exposure; production should adopt `HttpOnly; SameSite=Lax` cookies with refresh rotation and strict CSP.
- **Browser-dependent native `<input type="date">` formatting:** While empty date filters display a consistent `"Select date"` hint, filled values follow the browser/OS regional locale order (`dd-mm-yyyy` vs `mm/dd/yyyy`).

---

## Credits

Three interactive UI components were adapted from MIT-licensed elements on [Uiverse.io](https://uiverse.io/) and restyled into **CrowdLine** tokens (`paper`, `surface`, `ink`, `ticket`, `accent`), typography, `prefers-reduced-motion`, and accessibility controls:

- **Holographic Ticket (`HolographicTicket.tsx`):** Adapted from [dexter-st — `slippery-bird-76`](https://uiverse.io/dexter-st/slippery-bird-76) (`MIT License, Copyright (c) dexter-st`)
- **Card `"Book"` Button (`BookActionButton.tsx`):** Adapted from [eleventhday — `tidy-fox-94`](https://uiverse.io/eleventhday/tidy-fox-94) (`MIT License, Copyright (c) cssbuttons-io, eleventhday`)
- **Navbar `"Logout"` Button (`LogoutButton.tsx`):** Adapted from [kennyotsu-monochromia — `spicy-quail-62`](https://uiverse.io/kennyotsu-monochromia/spicy-quail-62) (`MIT License, Copyright (c) vinodjangid07, kennyotsu-monochromia`)

---

## My AI Usage

<!-- STUDENT: rewrite this section in your own words, then delete this line -->

### 1. Tools Used
- **Claude:** Used during upfront planning to analyze the assessment prompt, derive requirement IDs (`E-01`..`E-11`, `BR-01`..`BR-05`, `F-01`..`F-08`), draft the technical specifications in `docs/ai-context/`, establish design direction, and review agent output.
- **Google Antigravity (Gemini models):** Used as the pair-programming coding agent across implementation, TDD test authoring, UI refinement, debugging, and documentation, recorded chronologically in [docs/AI-USAGE-LOG.md](docs/AI-USAGE-LOG.md) and linked via `Co-authored-by` trailers on commits.

### 2. How I Used Them
I enforced a strict workflow through [AGENTS.md](AGENTS.md) so the AI never skipped straight to production code:
- **Planning & specs:** Drafted architecture, API contracts, error codes, and TDD checklists in `docs/ai-context/` before writing code (`prompts/2026-12-11_claude_planning-session.md`).
- **TDD cycles:** For each requirement, I asked Google Antigravity to write one failing test first (`RED` commit), implement the minimal code (`GREEN` commit), and extract clean helpers (`REFACTOR` commit) — for example, separating `BookingService` domain rules from atomic `PrismaBookingRepository` transaction outcomes, writing concurrent `Promise.all` booking/cancel race tests, and building frontend utilities (`eventStatus`, `filterParams`, `password`) test-first.
- **Unedited audit trail:** All AI conversations are saved raw in `prompts/` alongside `Co-authored-by` Git commit trailers committed with `--cleanup=verbatim` to preserve the required two blank lines.

### 3. Reflection on Impact & Mistakes Caught
AI acceleration dramatically sped up boilerplate (Prisma 7 adapter config, strict TypeScript/Express wiring, RTL fixtures, and responsive CSS tokens), letting me focus on domain edge cases, manual browser verification, and design review. Working with AI also required catching and correcting several real mistakes:
- **Tests adjusted after failed GREEN runs:** During Phase 7 and poster development, I caught a currency formatting mismatch in `MyBookingsPage.test.tsx` (`₹3,000.00` vs whole-rupee `₹3,000`), duplicate `aria-label` / `<text>` collisions in `EventPoster` / `PasswordInput` queries, and strictly guarded test integrity by banning silent edits to existing tests without explicit approval.
- **Manual bugs missed by initial unit/happy-path tests:** Browser testing exposed (1) entering an invalid filter range (`dateFrom > dateTo`) wiping the entire events grid into a full-page error screen (`fix/filter-validation`), and (2) an extreme `maxPrice=524444444400000` search query triggering a `500 Internal Server Error` from PostgreSQL 32-bit `Int` overflow (`fix/numeric-limits`), both of which I had reproduced with failing regression tests first.
- **Environment & tooling gotchas caught by hand:** Caught `.env` `dotenv` truncating unquoted `#` characters inside passwords (`AdminPass#2026`), Express 5 read-only `req.query`, Windows `.git/index.lock` sandbox restrictions, and verified every Quick Start / test command in a clean clone against real CLI output rather than trusting documentation from memory.
