# 02 — Architecture and Data Model

## 1. Approach

**Object-oriented, layered, feature-based.** Each layer is a small class with one job and receives its dependencies through the **constructor** (dependency injection). This is what makes TDD easy and demonstrates SOLID.

```
HTTP request
   │
 Route ──► Middleware (auth, role, validation)
   │
 Controller   (HTTP in/out only: reads request, calls service, sends response)
   │
 Service      (ALL business rules live here: BookingService, EventService, AuthService)
   │
 Repository   (ONLY database access: EventRepository, BookingRepository, UserRepository)
   │
 PostgreSQL (via Prisma)
```

| SOLID letter | Where it shows up in this project |
|---|---|
| **S**ingle responsibility | Controller ≠ service ≠ repository; each class does one thing |
| **O**pen/closed | New search filters are added as new filter pieces without rewriting existing ones |
| **L**iskov | Fake repositories used in unit tests are drop-in substitutes for the Prisma ones |
| **I**nterface segregation | Small interfaces: `EventRepository`, `BookingRepository`, `UserRepository`, `Clock`, `PasswordHasher`, `TokenService` |
| **D**ependency inversion | Services depend on those interfaces, not on Prisma/bcrypt/JWT directly. Wiring happens in one place: the composition root |

**Clock abstraction:** services receive a `Clock` (`now(): Date`) instead of calling `new Date()`, so tests can control time for the "past event" and "cancel before start" rules.

## 2. Folder structure

```
event-ticket-booking/
├── AGENTS.md
├── README.md
├── docker-compose.yml
├── docker/init-db.sql                 # creates the test database
├── .github/workflows/ci.yml
├── docs/ …   prompts/ …
├── backend/
│   ├── package.json  tsconfig.json  jest.config.ts  .env.example
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts                    # creates the admin user from env vars
│   ├── src/
│   │   ├── server.ts                  # starts listening
│   │   ├── app.ts                     # builds Express app from injected dependencies
│   │   ├── composition-root.ts        # the ONE place that wires real classes together
│   │   ├── config/env.ts              # validated environment variables
│   │   ├── modules/
│   │   │   ├── auth/       auth.routes.ts, auth.controller.ts, auth.service.ts, auth.schemas.ts
│   │   │   ├── users/      user.repository.ts (interface + Prisma impl)
│   │   │   ├── events/     events.routes.ts, events.controller.ts, events.service.ts,
│   │   │   │               events.repository.ts, events.schemas.ts, event-search.ts
│   │   │   └── bookings/   bookings.routes.ts, bookings.controller.ts, bookings.service.ts,
│   │   │                   bookings.repository.ts, bookings.schemas.ts
│   │   └── shared/
│   │       ├── errors/     AppError.ts + ValidationError, NotFoundError, ConflictError,
│   │       │               UnauthorizedError, ForbiddenError
│   │       ├── middleware/ authenticate.ts, requireRole.ts, validate.ts, errorHandler.ts
│   │       └── services/   Clock.ts, PasswordHasher.ts, TokenService.ts
│   └── tests/
│       ├── unit/           (services with fake repositories + FakeClock)
│       ├── integration/    (Supertest + real Postgres test DB)
│       ├── fakes/          FakeEventRepository, FakeBookingRepository, FakeClock, …
│       └── helpers/        db reset, token factories, test data builders
└── frontend/               (see 07-frontend-spec.md)
```

> The "fakes" are plain test doubles used only in **unit** tests for speed. **Integration tests always use the real Postgres test DB.**

## 3. Data model (Prisma sketch — adapt syntax, keep the meaning)

```prisma
enum Role          { USER ADMIN }
enum EventCategory { CONCERT CONFERENCE SPORTS THEATRE }
enum BookingStatus { CONFIRMED CANCELLED }

model User {
  id           String   @id @default(uuid())
  name         String
  email        String   @unique          // stored lowercase
  passwordHash String
  role         Role     @default(USER)
  createdAt    DateTime @default(now())
  bookings     Booking[]
}

model Event {
  id             String        @id @default(uuid())
  code           String        @unique   // trimmed + UPPERCASE
  name           String
  venue          String
  category       EventCategory
  startsAt       DateTime                 // UTC
  priceMinor     Int                      // paise, integer ≥ 0
  totalSeats     Int
  seatsAvailable Int
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt
  bookings       Booking[]
}

model Booking {
  id              String        @id @default(uuid())
  userId          String
  eventId         String
  tickets         Int
  unitPriceMinor  Int                      // price snapshot at booking time
  totalPriceMinor Int                      // unitPriceMinor * tickets
  bookedAt        DateTime      @default(now())
  cancelledAt     DateTime?
  status          BookingStatus @default(CONFIRMED)
  user  User  @relation(fields: [userId],  references: [id])
  event Event @relation(fields: [eventId], references: [id], onDelete: Cascade)
  @@index([userId])
  @@index([eventId])
}
```

Invariants (assert them in tests): `0 ≤ seatsAvailable ≤ totalSeats`; `totalPriceMinor = unitPriceMinor × tickets`; seats are only ever changed by book / cancel / add-seats.

## 4. Preventing overbooking and double-cancel (explain this in the interview!)

**Book** (inside one `prisma.$transaction`):
1. Atomic conditional decrement: `updateMany({ where: { id, seatsAvailable: { gte: tickets } }, data: { seatsAvailable: { decrement: tickets } } })`.
2. If it updated **0 rows** → not enough seats → `ConflictError`.
3. Otherwise create the booking row in the same transaction.

**Cancel** (inside one transaction):
1. `updateMany({ where: { id, status: CONFIRMED }, data: { status: CANCELLED, cancelledAt: now } })`.
2. If **0 rows** updated → already cancelled → `ConflictError`.
3. Otherwise increment the event's `seatsAvailable` by the booking's tickets.

Why: two simultaneous requests cannot both pass a "check then write" because the check and the write are one atomic SQL statement.

## 5. Environment variables (`backend/.env.example`)

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ticketbooking_dev
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ticketbooking_test
JWT_SECRET=change-me
JWT_EXPIRES_IN=1d
BCRYPT_ROUNDS=10
PORT=4000
FRONTEND_ORIGIN=http://localhost:5173
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe123!
```

Frontend: `VITE_API_URL=http://localhost:4000`.

## 6. Docker Compose

One Postgres 16 container. `docker/init-db.sql` creates `ticketbooking_test` in addition to the default dev DB. Integration tests: before the suite, run `prisma migrate deploy` against `TEST_DATABASE_URL`; before each test, truncate all tables. Run integration test files serially (`--runInBand`) because they share one DB.

## 7. Security basics (keep it simple, be able to explain)

- bcrypt password hashing; never return `passwordHash`.
- Same message for wrong email and wrong password (`INVALID_CREDENTIALS`).
- `helmet`, CORS restricted to `FRONTEND_ORIGIN`.
- JWT carries only `sub` (user id) and `role`. Role is re-checked on the server for each protected route.
- Input validated with zod at the edge; services still defend their own rules.
