# 04 — TDD Workflow

TDD is the most visible thing reviewers look at. The commit history must show: **a failing test → the code that fixes it → a cleanup**, over and over.

## 1. The loop (per behaviour)

| Phase | What you do | Must be true before you commit | Commit type |
|---|---|---|---|
| 🔴 RED | Write ONE small test for ONE behaviour | The test runs and **fails for the right reason** (assertion fails, not a typo/import crash). You have seen the failure output | `test:` |
| 🟢 GREEN | Write the **simplest** code that makes it pass (it may be ugly) | The new test and the **whole suite** pass | `feat:` / `fix:` |
| 🔵 REFACTOR | Improve names, remove duplication, extract methods. **No behaviour change** | Whole suite still green | `refactor:` |

Rules:
- Never write production code without a red test that demands it.
- If a "RED" test passes immediately, it is not testing anything new. Fix the test.
- If you start the stack skeleton (empty classes, config), commit that as `chore:`/`build:` — it is not a TDD step.
- A bug found later gets a **failing regression test first**, then the fix.
- It is fine to commit RED with a failing test on a feature branch. Never merge a branch to `main` while red.

## 2. Test pyramid for this project

| Level | Tool | What | Speed |
|---|---|---|---|
| Unit — services/domain | Jest + fakes + `FakeClock` | Every business rule (BR-01…BR-05), all validation branches | very fast |
| Integration — HTTP | Jest + Supertest + **real Postgres test DB** | Routes, auth middleware, status codes, error format, DB constraints, transactions | fast |
| Frontend — components/pages | Vitest + React Testing Library (+ mocked API) | Book button disabled states, quantity chooser, cancel button visibility, forms, route guards | fast |

Most business-rule tests are **unit** tests. Each endpoint also gets a few **integration** tests (happy path + auth + the key error).

## 3. Conventions

- File names: `<thing>.service.test.ts`, `<thing>.routes.test.ts`.
- Test names read like sentences: `it('rejects booking when tickets exceed seats available')`.
- Arrange – Act – Assert, with a blank line between each part.
- Use **test data builders** (`anEvent({ seatsAvailable: 3 })`) so each test shows only the values that matter.
- One reason to fail per test. Avoid asserting ten things.
- No test depends on another test. Reset DB state before each integration test (truncate tables).
- No `sleep`/real time. Use `FakeClock`.
- Backend integration tests: `jest --runInBand` (shared DB).

## 4. Coverage and test report

- Target: **≥ 90 % lines on services/domain**, **≥ 80 % overall backend**, meaningful frontend tests for the key components.
- Meaningful > high: do not write tests that only execute lines.
- Scripts in `backend/package.json`: `test`, `test:unit`, `test:integration`, `test:coverage`, `test:report`.
- `test:report` saves output to `docs/test-report/backend-test-report.txt` and the coverage summary to `docs/test-report/backend-coverage.txt` (and an HTML coverage report). Same for the frontend (`frontend-test-report.txt`). The README links these and pastes the summary.

## 5. Test checklist by feature (write them in roughly this order, one at a time)

### Phase: Foundations
- [ ] `GET /api/health` returns 200 `{status:"ok"}` (first integration test)
- [ ] Error handler turns `AppError` subclasses into the standard JSON error shape and unknown errors into a 500 without leaking internals

### Auth (E-01, E-02, B-04, B-05)
- [ ] register creates a USER with a hashed password (stored hash ≠ plaintext)
- [ ] register response never contains `passwordHash`
- [ ] register lowercases/trims email
- [ ] register rejects duplicate email (409), invalid email, short password, missing name (400)
- [ ] register rejects a `role` in the body (400 `VALIDATION_ERROR`)
- [ ] login returns a token + user for correct credentials
- [ ] login → 401 for wrong password; 401 same message for unknown email
- [ ] token contains user id and role, and expires
- [ ] `authenticate` → 401 for missing header, malformed header, bad signature, expired token
- [ ] `requireRole('ADMIN')` → 403 for USER, passes for ADMIN

### Create event (E-03, BR-01)
- [ ] admin creates event; `seatsAvailable == totalSeats`; code normalised to uppercase
- [ ] USER → 403, anonymous → 401
- [ ] rejects missing fields, bad category, negative price, `totalSeats` < 1 or non-integer, past `startsAt`
- [ ] rejects duplicate code (409), including different letter case / surrounding spaces

### List and search (E-04, E-05)
- [ ] list returns only upcoming events, ascending by date; excludes past events
- [ ] requires login (401)
- [ ] search by name (partial, case-insensitive), by venue, by category (case-insensitive)
- [ ] search by date range (inclusive edges; date-only `dateFrom` = start of day UTC, `dateTo` = end of day UTC), by price range (inclusive edges)
- [ ] combined filters use AND
- [ ] no match → empty array; invalid category/dates/numbers/ranges → 400

### Update event (E-06, BR-01)
- [ ] admin updates a subset of fields; unchanged fields stay the same
- [ ] seat fields in the body are rejected with 400 `VALIDATION_ERROR`
- [ ] keeping own code is OK; taking another event's code → 409
- [ ] 404 unknown id; 403 for USER; 400 empty body / invalid values / past `startsAt`; 409 `EVENT_ALREADY_STARTED` when updating an already-started event
- [ ] changing price does not alter existing bookings' totals

### Delete event (E-07)
- [ ] admin deletes → 204 and event gone; 404 unknown; 403 USER
- [ ] 409 when a CONFIRMED booking exists; allowed when only CANCELLED bookings exist

### Add seats (E-09)
- [ ] increases `totalSeats` and `seatsAvailable` together
- [ ] rejects 0, negative, decimal, non-number (400); 403 USER; 404; 409 if event already started

### Book tickets (E-08, BR-02, BR-03, BR-04)
- [ ] happy path: 201, seats decrease by `tickets`, booking stored with user, event, tickets, unit price, **total = price × tickets**, bookedAt, status CONFIRMED
- [ ] booking exactly the remaining seats succeeds (seats → 0)
- [ ] rejects `0`, `-1`, `1.5`, `"2"`, `null`, missing → 400, **seats unchanged**
- [ ] rejects tickets > seats available → 409 `INSUFFICIENT_SEATS`, **seats unchanged**
- [ ] sold-out event → 409
- [ ] event already started (and exactly at start instant) → 409 `EVENT_ALREADY_STARTED`
- [ ] unknown event → 404; anonymous → 401
- [ ] later price change does not alter the stored booking price
- [ ] two concurrent bookings for the last seat → exactly one succeeds

### My bookings (E-10)
- [ ] returns only the caller's bookings, newest first, with event summary
- [ ] `cancellable` true only for CONFIRMED + future event
- [ ] 401 anonymous

### Cancel booking (E-11, BR-05)
- [ ] owner cancels: status CANCELLED, `cancelledAt` set, seats restored by `tickets`
- [ ] another user → 403, nothing changes; unknown id → 404; anonymous → 401
- [ ] cancelling twice → 409 and seats are **not** restored twice
- [ ] event already started → 409
- [ ] two concurrent cancels → exactly one succeeds

### Frontend (Vitest + RTL)
- [ ] Login/Register forms: validation messages, success redirects, API error shown
- [ ] Route guard redirects anonymous users to `/login`; non-admin cannot see `/admin`
- [ ] Event card: Book disabled + label for sold out; disabled + label for started; enabled otherwise
- [ ] Quantity chooser: min 1, max = seats available, live total price, submits the chosen number
- [ ] Search/filter bar sends the right query params and resets
- [ ] My Bookings: Cancel button only when `cancellable`; confirm dialog; list refreshes
- [ ] Admin forms: show server error for duplicate code; add-seats works
