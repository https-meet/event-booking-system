# AI Usage Log

## 2026-12-12 — Phase 1: Backend skeleton
- Tool & model: Google Antigravity (Gemini 4 Hydrogen)
- What I asked the AI to do: Set up Docker Compose Postgres (`dev` + `test` DBs), configure backend tooling (TypeScript, Express, Jest, Supertest, ESLint, Prettier, Prisma 7), and build `GET /api/health`, `resetDatabase`, `AppError`, `errorHandler` (including malformed JSON 400 and unknown route 404), and `parseEnv` strictly via Red -> Green -> Refactor TDD.
- What the AI produced: `docker-compose.yml`, `docker/init-db.sql`, `backend/` configuration and scripts, Prisma 7 `prisma.config.ts` and `schema.prisma` + initial migration, `AppError` hierarchy, `errorHandler`, `parseEnv`, `app.ts`, `composition-root.ts`, `server.ts`, and unit/integration tests.
- What I changed or wrote myself: Directed the exact Phase 1 amendments (bare `createApp()` before cycle 1, DB-free health test, separate DB reset test, malformed JSON + 404 error-format tests, Prisma 7 exact version pinning and official adapter docs check) and reviewed every step and test output.
- What went wrong / what I corrected: Initial `npm install` picked up `prisma@8.0.0-rc.43` while `@prisma/client` was `7.10.1`, which was corrected by pinning `prisma@7.10.1`; TypeScript 6.0 required explicit `"types": ["node", "jest"]` and `"ignoreDeprecations": "6.0"` in `tsconfig.json`; `db-reset.test.ts` needed `beforeEach(resetDatabase)` so a prior RED failure wouldn't leave a duplicate email row; and Prettier ignored `src/generated` via `.prettierignore`.
- What I learned: How Prisma 7 separates `prisma.config.ts` from `schema.prisma` and uses `@prisma/adapter-pg`, how TypeScript 6 handles global types and module resolution, and why keeping `createApp()` decoupled from `process.env` makes TDD cleaner.
- Prompts file: `prompts/2026-12-12_antigravity_session-01-backend-skeleton.md`

## 2026-12-12 — Phase 2: Auth (E-01, E-02, B-03, B-04, B-05)
- Tool & model: Google Antigravity (Gemini 4 Hydrogen)
- What I asked the AI to do: Implement user registration, login, `UserRepository` (`PrismaUserRepository` + `FakeUserRepository`), `PasswordHasher`, `TokenService`, `Clock`, strict Zod validation, `authenticate` and `requireRole` middleware, and an idempotent `seedAdmin` script via strict Red -> Green TDD.
- What the AI produced: Auth domain types, repository + service + controller + routes, shared services & middleware, test fakes, unit & Supertest integration tests (including parallel registration race and genuinely expired JWT), `prisma/seed-admin.ts` + `prisma/seed.ts`, and `docs/walkthrough/01-auth.md`.
- What I changed or wrote myself: Specified `BCRYPT_ROUNDS=4` in tests, genuinely expired JWT test without mocking `jsonwebtoken`, `P2002` concurrent registration integration test, env-injected JWT config, and idempotent `seedAdmin` that never logs passwords; reviewed every commit and test run.
- What went wrong / what I corrected: TypeScript 6 `noUnusedLocals` flagged an unread private field in the `FakeClock` stub, which was resolved cleanly so RED assertions ran; verified `zod` v4 email normalization uses `.trim().pipe(z.email()).transform(...)`.
- What I learned: Why checking `findByEmail` plus catching Postgres `P2002` handles concurrent duplicate registrations, and how separating interfaces from Prisma/bcrypt/JWT implementations enables fast unit tests alongside real DB integration tests.
- Prompts file: *(to be exported at Phase 2 checkpoint into `prompts/`)*

## 2026-12-12 — Phase 3: Events (E-03, E-04, E-05, E-06, E-07, E-09, BR-01)
- Tool & model: Google Antigravity (Gemini 4 Hydrogen)
- What I asked the AI to do: Implement `EventRepository` (`PrismaEventRepository` + `FakeEventRepository`), strict Zod event/search schemas, `validateQuery` via `res.locals` (for Express 5), `EventService`, `EventsController`, `/api/events` routes, and unit + Postgres integration tests strictly via Red -> Green -> Refactor TDD.
- What the AI produced: Event domain types, Prisma & fake repositories (atomic `deleteMany`, atomic `addSeats`, `P2002` code conflict mapping), `event-search.ts` rules, `events.schemas.ts`, `EventService`, `EventsController`, `events.routes.ts`, `anEvent()` builder, unit & Supertest integration suites, and `docs/walkthrough/02-events.md`.
- What I changed or wrote myself: Added amendments for read-only `req.query` in Express 5 (`res.locals.validatedQuery` + end-of-day UTC date-only test), `startsAt === now` boundary test via `FakeClock`, and atomic `deleteMany` vs check-then-delete race protection; reviewed every commit and test run.
- What went wrong / what I corrected: Caught Express 5's read-only `req.query` upfront and stored parsed query params in `res.locals.validatedQuery`; verified `schema.prisma` uses `TEXT` primary keys so unknown/malformed IDs cleanly return `404 NOT_FOUND`.
- What I learned: Why `deleteMany` with a `bookings: { none: { status: 'CONFIRMED' } }` predicate eliminates check-then-delete race conditions, and why `GET /search` must be declared before `/:id` routes in Express.
- Prompts file: *(to be exported at Phase 3 checkpoint into `prompts/`)*

## 2026-12-12 — Phase 4: Bookings (E-08, E-10, E-11, BR-02..BR-05) & Backend Wrap-up
- Tool & model: Google Antigravity (Gemini 4 Hydrogen)
- What I asked the AI to do: Implement `BookingRepository` (`PrismaBookingRepository` + `FakeBookingRepository`), `bookTicketsSchema`, `BookingService`, `BookingsController`, booking routes, concurrency/E2E tests, backend coverage & test reports, `docs/walkthrough/03-bookings.md`, and `docs/api-smoke-test.md` via strict Red -> Green -> Refactor TDD.
- What the AI produced: Transactional booking/cancel repository returning outcome unions, `BookingService` enforcing check order (`400 -> 404 -> 403 -> 409`), `BookingsController` + routes, unit & Supertest integration tests (parallel booking race, parallel cancel race, price-change snapshot, E2E journey), coverage/test reports (`103/103` passing, `96.53%` lines), walkthrough 03, and PowerShell smoke test guide.
- What I changed or wrote myself: Directed outcome-returning repository design (keeping `INSUFFICIENT_SEATS`/`BOOKING_ALREADY_CANCELLED` errors in `BookingService`), check-order test (`400` invalid tickets before `404` missing event), malformed ID `404` tests, and committing text reports in `docs/test-report/`; reviewed every commit and test run.
- What went wrong / what I corrected: Caught that `backend/scripts/run-test-report.js` looked for `----------|` (10 dashes) instead of Jest's 25-dash coverage header, which prevented `backend-coverage.txt` from being written until fixed to `/^-{5,}\|/`.
- What I learned: How conditional `updateMany` inside `prisma.$transaction` prevents both overbooking and double-cancellation races without manual table locks, and how returning outcome types keeps business rules strictly in the service layer.
- Prompts file: *(to be exported at Phase 4 checkpoint into `prompts/`)*

## 2026-12-12 — Phases 5 & 6: Frontend Foundation, Auth & Events Booking (F-01..F-05, partial F-08)
- Tool & model: Google Antigravity (Gemini 4 Hydrogen)
- What I asked the AI to do: Verify and fix backend CORS preflight for `FRONTEND_ORIGIN`, add an idempotent `db:seed:demo` script, scaffold the React + TypeScript + Vite + Tailwind + Vitest/RTL frontend, and implement Auth (`AuthContext`, `apiClient`, guards, Login/Register) plus the Events dashboard (filters, debounce, local-day UTC conversion, `eventStatus` utility, `EventCard`, `BookTicketsModal`, toasts, and UI states) via TDD.
- What the AI produced: Strict CORS preflight test and `app.ts` fix, `backend/prisma/seed-demo.ts`, `frontend/` scaffold and strict TS/ESLint/Prettier config, API modules, `AuthContext`, `ProtectedRoute`/`AdminRoute`, `LoginPage`/`RegisterPage`, `utils/`, `useDebouncedValue`/`useEvents`, `EventFilters`/`EventGrid`/`EventCard`/`BookTicketsModal`, `EventsPage`, Vitest + RTL test suites (`24/24` passing), `docs/test-report/frontend-test-report.txt`, and `docs/walkthrough/04-frontend-core.md`.
- What I changed or wrote myself: Specified strict `OPTIONS` preflight test for CORS, explicit `TZ=Asia/Kolkata` in Vitest setup, whitespace normalization for INR currency assertions, mocking `api/` modules in component tests instead of `fetch`, relative-date idempotent `seed-demo`, and extra approved frontend devDependencies; reviewed every commit and command output.
- What went wrong / what I corrected: Static `cors({ origin })` still echoed unlisted origins in preflight responses until replaced with an `origin` callback; `eslint-plugin-react-hooks` caught synchronous `setState` inside `useEffect` and render-time ref mutation, which were resolved using keyed modal remounting (`key={event.id}`), `loadedKey !== requestKey` loading state, and `useEffect` ref syncing.
- What I learned: How local calendar day filters convert cleanly to UTC ISO boundaries for backend queries, why `localStorage` JWTs trade CSRF simplicity for XSS exposure, and how React's key-based remounting avoids redundant `useEffect` state resets.
- Prompts file: *(to be exported at Phase 5–6 checkpoint into `prompts/`)*
