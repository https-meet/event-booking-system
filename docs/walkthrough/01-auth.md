# Authentication & Role-Based Access Control (E-01, E-02, B-03, B-04, B-05)

## What it does (plain English)
Users can register a new `USER` account and log in with their email and password to receive a signed JSON Web Token (JWT). Every protected endpoint will use `authenticate` to verify that token (`401` if missing, invalid, or expired) and `requireRole` to block non-admin users from admin endpoints (`403`). Admin accounts are never created through public registration; an idempotent seed script creates the initial admin from environment variables.

## Request/response example
Register (`POST /api/auth/register`):
```json
// Request
{ "name": "Meet Chauhan", "email": "Meet@Example.com", "password": "Password123!" }

// 201 Created
{
  "user": {
    "id": "b6d9f3a2-...",
    "name": "Meet Chauhan",
    "email": "meet@example.com",
    "role": "USER"
  }
}
```

Login (`POST /api/auth/login`):
```json
// Request
{ "email": "meet@example.com", "password": "Password123!" }

// 200 OK
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "b6d9f3a2-...",
    "name": "Meet Chauhan",
    "email": "meet@example.com",
    "role": "USER"
  }
}
```

## Files involved
- `backend/src/modules/users/user.types.ts` → Domain types (`UserRole`, `UserRecord`, `PublicUser` without `passwordHash`).
- `backend/src/modules/users/user.repository.ts` → `UserRepository` interface and `PrismaUserRepository` (maps `P2002` to `409`).
- `backend/src/shared/services/Clock.ts` → `Clock` interface and `SystemClock`.
- `backend/src/shared/services/PasswordHasher.ts` → `PasswordHasher` interface and `BcryptPasswordHasher`.
- `backend/src/shared/services/TokenService.ts` → `TokenService` interface and `JwtTokenService`.
- `backend/src/shared/middleware/validate.ts` → `validateBody` middleware converting Zod errors to `400 VALIDATION_ERROR`.
- `backend/src/shared/middleware/authenticate.ts` → Bearer JWT extraction/verification middleware (`401`).
- `backend/src/shared/middleware/requireRole.ts` → Role authorization guard (`403`).
- `backend/src/modules/auth/auth.schemas.ts` → Strict Zod schemas (`registerSchema` rejects `role`/unknown fields).
- `backend/src/modules/auth/auth.service.ts` → `AuthService` containing `register` and `login` business rules.
- `backend/src/modules/auth/auth.controller.ts` → Thin HTTP adapter translating requests/responses.
- `backend/src/modules/auth/auth.routes.ts` → Express router mounting `/register` and `/login`.
- `backend/prisma/seed-admin.ts` & `backend/prisma/seed.ts` → Idempotent admin seed logic and CLI entrypoint.
- `backend/tests/fakes/*` → `FakeClock`, `FakePasswordHasher`, `FakeTokenService`, `FakeUserRepository`.

## Step-by-step flow
1. A request arrives at `POST /api/auth/register` or `POST /api/auth/login`.
2. `validateBody` parses `req.body` against the strict Zod schema (`registerSchema` or `loginSchema`), trimming/lowercasing `email` and rejecting unknown fields (such as `role`) with `400 VALIDATION_ERROR`.
3. `AuthController` passes the validated payload to `AuthService`.
4. For `register`: `AuthService` checks `userRepo.findByEmail`, hashes the password via `PasswordHasher`, stores a `USER` via `userRepo.create` (which also catches Postgres `P2002` unique races), and returns `PublicUser` (no `passwordHash`).
5. For `login`: `AuthService` looks up the user, compares the password via `PasswordHasher`, throws `401 INVALID_CREDENTIALS` with the same message for unknown email or wrong password, and signs a JWT (`sub` + `role`) via `TokenService`.
6. On protected routes, `authenticate` verifies the `Bearer` JWT (`401` on missing/malformed/bad/expired tokens) and sets `req.user`, then `requireRole('ADMIN')` checks `req.user.role` (`403` if not `ADMIN`).

## Business rules enforced and which test proves each
- **Email trimmed + lowercased, `USER` role forced, `passwordHash` omitted:** `tests/unit/auth.service.test.ts` & `tests/integration/auth.routes.test.ts`.
- **Reject `role` or unknown fields on register (`400 VALIDATION_ERROR`):** `tests/unit/auth.schemas.test.ts` & `tests/integration/auth.routes.test.ts`.
- **Duplicate email (`409 EMAIL_ALREADY_REGISTERED`), including concurrent race (`P2002`):** `tests/integration/user.repository.test.ts` & `tests/integration/auth.routes.test.ts` (`Promise.all` parallel registration test).
- **Same `401 INVALID_CREDENTIALS` message for unknown email and wrong password:** `tests/unit/auth.service.test.ts` & `tests/integration/auth.routes.test.ts`.
- **JWT signing & expiry (`401` for genuinely expired token / bad signature):** `tests/unit/tokenService.test.ts`, `tests/unit/auth.middleware.test.ts`, & `tests/integration/auth.middleware.routes.test.ts`.
- **Role enforcement (`403 FORBIDDEN` for `USER` on `ADMIN` route):** `tests/unit/auth.middleware.test.ts` & `tests/integration/auth.middleware.routes.test.ts`.
- **Strong password policy on register and admin seed (login exempt):** `backend/src/shared/password.ts` enforces `>= 8` characters, one uppercase, one lowercase, one digit, and one special character (excluding letters, digits, and whitespace) in `registerSchema` and `adminSeedSchema`, proved by `tests/unit/auth.schemas.test.ts` and `tests/integration/seed-admin.test.ts`.
- **Idempotent admin seed without overwriting existing users:** `tests/integration/seed-admin.test.ts`.

## Design choices and why
- **Interfaces + Fakes (`UserRepository`, `PasswordHasher`, `TokenService`, `Clock`):** Let `AuthService` unit tests run in milliseconds without touching Postgres or bcrypt, while keeping `PrismaUserRepository` integration-tested against real Postgres.
- **`bcrypt` cost rounds injected via `EnvConfig`:** Production uses `BCRYPT_ROUNDS=10` (from `.env`), while tests inject `BCRYPT_ROUNDS=4` for fast test runs without weakening production security.
- **Handling `P2002` in `PrismaUserRepository`:** Checking `findByEmail` before `create` catches normal duplicates cleanly, and catching Postgres unique-constraint `P2002` inside `PrismaUserRepository` guarantees two simultaneous registrations still return `409` instead of `500`.

## Edge cases handled
- Whitespace and mixed casing in emails (`"  Meet@Example.COM "`).
- Concurrent `POST /api/auth/register` requests for the same email.
- Missing, malformed (`Token ...`), tampered, and genuinely past-expiry JWTs.
- Running `npm run db:seed` multiple times without overwriting existing records or logging secrets.

## "If an interviewer asks…"
1. **Why do you check `findByEmail` AND catch Prisma `P2002`?**
   `findByEmail` handles the common case explicitly in the service, while catching `P2002` in the repository protects against a race condition where two parallel requests both pass `findByEmail` before either commits `INSERT`.
2. **Why do wrong email and wrong password return the exact same message?**
   Returning "Email not found" vs "Wrong password" lets an attacker enumerate which email addresses have accounts in our system.
3. **Why inject `PasswordHasher` and `TokenService` instead of calling `bcrypt` and `jsonwebtoken` inside `AuthService`?**
   By the Dependency Inversion Principle (SOLID "D"), `AuthService` depends on small interfaces so it can be unit-tested with fast fakes and swapped without rewriting business logic.

## Try it yourself
Add one unit test in `backend/tests/unit/auth.schemas.test.ts` verifying that `registerSchema` rejects a `name` longer than 80 characters (e.g., `'a'.repeat(81)`) with `ValidationError` and `details[0].field === 'name'`. Run `npm run test:unit` to confirm it passes, and commit it as `test(auth): verify max length validation on register name`.
