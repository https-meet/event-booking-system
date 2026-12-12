# 06 — Coding Standards and Explainability

Two goals: (1) clean, SOLID code reviewers will like, (2) code the student can **fully understand and explain to someone else**.

## 1. Clean code rules

- **TypeScript strict mode.** No `any` (use `unknown` and narrow). No unused variables. ESLint + Prettier must pass.
- **Naming:** intention-revealing, no abbreviations. `seatsAvailable`, not `sa`. Classes are nouns (`BookingService`), methods are verbs (`cancelBooking`), booleans read as questions (`hasStarted`, `isCancellable`).
- **Small units:** functions ≈ ≤ 20 lines and do one thing; files ≈ ≤ 200 lines; max 3 parameters (otherwise pass an object).
- **No magic numbers/strings.** Use named constants and enums (`BookingStatus.CONFIRMED`).
- **Errors:** throw typed `AppError` subclasses (`ConflictError`, …) with a stable `code`. Never return `null` to mean "error". Never swallow errors.
- **No duplication** (DRY) — but no premature abstraction (YAGNI). Don't build a pattern until the second use.
- **Pure rules as small functions:** e.g. `hasEventStarted(event, now)`, `calculateTotalPrice(unitPriceMinor, tickets)`, `isWholeNumberAtLeastOne(value)` so they are trivially testable.
- **Controllers are thin** (parse → call service → respond). **Repositories contain no business rules.**
- **No business logic in React components**: components render; hooks/utilities fetch and compute.
- Prefer composition over inheritance. Inheritance only for the error class hierarchy.
- No dead code, no commented-out code, no `console.log` left behind (use a tiny logger or none).

## 2. SOLID in practice (use these exact examples when explaining)

| Principle | Example in this repo |
|---|---|
| S | `BookingService` only knows booking rules; it doesn't parse HTTP or write SQL |
| O | Adding a new search filter = add a new filter function/class, don't edit the rest |
| L | `FakeEventRepository` can replace `PrismaEventRepository` in unit tests without the service noticing |
| I | `Clock` has one method; `PasswordHasher` has `hash`/`compare` only |
| D | `BookingService` receives `BookingRepository`, `EventRepository`, `Clock` via constructor; `composition-root.ts` is the only place that does `new Prisma…` |

## 3. Comments and documentation

- Every exported class and public method gets a **short JSDoc**: what it does, params, what it throws.
- Add an inline comment only where the *why* isn't obvious: business rules (cite the rule ID, e.g. `// BR-05: cancelling twice is not allowed`), concurrency tricks, trade-offs.
- Do **not** write comments that repeat the code (`// increment i`).
- Each module folder gets a short `README.md` (5–10 lines): its purpose and its public pieces. (Optional if the walkthrough covers it.)

Example:
```ts
/**
 * Books tickets for the given user.
 * Business rules: BR-02 (ticket count), BR-03 (no past events), BR-04 (booking record).
 * @throws ValidationError if tickets is not a whole number >= 1
 * @throws NotFoundError if the event does not exist
 * @throws ConflictError if the event started or there are not enough seats
 */
async bookTickets(userId: string, eventId: string, tickets: number): Promise<Booking> { … }
```

## 4. Explainability protocol (the AI must follow this)

The student has to explain the code to a third person (interviewer). Therefore:

1. **Simple over clever.** Choose the most readable solution. No one-liner tricks, no heavy generics, no unusual patterns without a reason.
2. **Introduce one new concept at a time.** The first time a concept appears (dependency injection, middleware, JWT, Prisma transaction, React context, custom hook, …) explain it in 3–5 plain sentences in the chat **and** in the walkthrough, with a tiny analogy if helpful.
3. **After each completed feature, create `docs/walkthrough/NN-<feature>.md`** using this template:

```md
# <Feature name> (requirement IDs)

## What it does (plain English, 3–5 lines)
## Request/response example
## Files involved (path → one-line role)
## Step-by-step flow (numbered: what happens from request to response)
## Business rules enforced and which test proves each
## Design choices and why (and what else I could have done)
## Edge cases handled
## "If an interviewer asks…" (2–4 likely questions with short answers)
```

4. **Maintain `docs/INTERVIEW-NOTES.md`** with sections: *Glossary* (terms in simple words), *Architecture in 60 seconds*, *Key design decisions & trade-offs* (e.g. why Postgres transactions, why integer money, why no Redis, why JWT in localStorage and its XSS trade-off, why no pagination), *Concurrency explained simply*, *Known limitations & what I'd do next*, *Likely questions & answers*.
5. **Teach the student to run and read things:** at the end of each phase list the 3–5 files to read first, in order, and the commands to run the tests and the app.
6. **Mini-quiz (optional but encouraged):** at each phase end ask the student 2 short questions about what was built. If they cannot answer, re-explain before moving on.
7. When the student asks "why?", answer in simple language first; technical depth second.
8. Leave a few small, safe improvements for the student to do **by hand** (for example a validation message, one test case, a style tweak). Real hands-on work makes the interview easier. Mention these in the walkthrough as "Try it yourself".

## 5. Tooling

- ESLint (typescript-eslint, recommended) + Prettier; scripts `lint`, `format`, `typecheck`.
- Husky/lint-staged are optional. If added, make sure they do not block the TDD RED commits (a RED commit has a failing test by design, so don't run the test suite in a pre-commit hook).
- Backend scripts: `dev`, `build`, `start`, `test`, `test:unit`, `test:integration`, `test:coverage`, `test:report`, `db:migrate`, `db:seed`, `lint`, `typecheck`.
