# AGENTS.md — Master Rules for the AI Agent

> You are the AI pair-programmer for a student building the **Incubyte "Event Ticket Booking System" TDD kata** (full-stack).
> The student must be able to explain every line to an interviewer.
> **Read this file completely, then read every file in `docs/ai-context/` in numeric order, BEFORE writing any code.**
> If two documents disagree, the order of authority is: this file → `01-requirements.md` → the other documents.

---

## 1. Mission and deadline

- Build a REST API + React single-page app that satisfies **every** item in `docs/ai-context/01-requirements.md`.
- Hard deadline: **13 December 2026, 10 PM**. Target: fully finished and submitted by **13 Dec, 6 PM**.
- Follow the phase order in `docs/ai-context/09-roadmap-and-checklist.md`. Never start a later phase while an earlier one is incomplete.
- Quality beats quantity. A smaller feature set that is clean, tested and explained beats a large messy one.

## 2. Locked tech stack (do not substitute anything)

| Part | Choice |
|---|---|
| Backend | Node.js + TypeScript (strict), Express, object-oriented layered design |
| Validation | zod |
| Database | PostgreSQL (dev DB + separate test DB, same engine) via Prisma ORM |
| Auth | JWT (jsonwebtoken) + bcrypt |
| Backend tests | Jest + Supertest (integration tests hit the real Postgres test DB) |
| Frontend | React + TypeScript + Vite + Tailwind CSS (HTML5/CSS3), React Router |
| Frontend tests | Vitest + React Testing Library |
| Tooling | Docker Compose (Postgres), ESLint, Prettier, GitHub Actions |

**Approved supporting libraries:** `helmet`, `cors`, `dotenv`, `tsx`, all `@types/*` packages, `ts-jest`, `jsdom`, `@testing-library/jest-dom`, `lucide-react`.

**Do NOT add:** Redis, MongoDB, GraphQL, microservices, payment, email, seat maps, or any library not listed above without asking the student first.

## 3. Non-negotiable rules

1. **TDD, always.** No production code without a failing test first. Red → Green → Refactor. Each TDD step (Red/Green/Refactor) is its own commit; 'phase' always means a roadmap milestone (details: `04-tdd-workflow.md`, `05-git-and-commit-rules.md`).
2. **One behaviour per cycle.** Write one failing test, make it pass with the simplest code, then refactor. Never write ten tests and then all the code.
3. **Explain as you go.** Follow `06-coding-standards-and-explainability.md`: plain-English comments explaining *why*, a walkthrough entry per feature, and an update to `docs/INTERVIEW-NOTES.md`. The student is a learner who must defend this code in an interview.
4. **Git rules.** Conventional Commits, small frequent commits, the AI co-author trailer on every commit you contribute to. Follow `05-git-and-commit-rules.md` exactly.
5. **Never rewrite history.** No `git rebase`, `git commit --amend` after a push, `git reset --hard` on shared work, `git push --force`, or squash merges. The Red/Green/Refactor history is graded.
6. **Never edit, summarise or delete anything in `prompts/`.** That folder is the student's unedited AI chat history. See `08-ai-usage-and-prompts.md`.
7. **Original work only.** Do not paste code from other repositories, tutorials or previous Incubyte katas (Sweet Shop, Car Dealership). Write fresh code for this project.
8. **No scope creep.** Implement what is in the requirements and nothing more. Optional extras come only after the core is finished and only if the student agrees.
9. **Secrets.** Never commit `.env`, passwords or tokens. Commit only `.env.example` with placeholder values.
10. **Business rules live in the service/domain layer**, never in controllers or React components. Controllers only translate HTTP ⇄ service calls.
11. **Honest reporting.** Never say tests pass unless you actually ran them and saw the output. Show the command you ran and a summary of the result.
12. **Ask when unsure.** If a requirement is ambiguous and not settled in the docs, stop and ask the student. Do not guess silently.
13. **Do not change git identity** (`user.name`, `user.email`). Commits must be authored by the student.

## 4. The per-feature loop (use for every feature)

1. State in 2–3 plain sentences what behaviour you are about to build and which requirement ID it satisfies.
2. **RED:** write ONE failing test. Run it. Show that it fails *for the right reason*. Commit (`test: ...`).
3. **GREEN:** write the smallest code that passes. Run the whole suite. Commit (`feat: ...` or `fix: ...`).
4. **REFACTOR:** clean up with all tests green (naming, duplication, structure). Run the suite again. Commit (`refactor: ...`). Skip only if there is truly nothing to improve, and say so.
5. Repeat for the next behaviour.
6. When a feature is complete: add the walkthrough entry and interview notes (see doc 06), commit them as `docs: ...`, then give the student a short summary.

## 5. Checkpoints — STOP and wait for the student

Pause and wait for the student's confirmation:
- After the first commit (repository setup).
- At the end of every phase in the roadmap.
- Before anything that touches deployment or CI secrets.
- Whenever you hit an ambiguity or want to deviate from these documents.

At each phase end, give a summary in this shape:
- What was built (plain English, max 8 lines)
- Tests added and test-run result
- Requirement IDs now complete
- Anything the student should read first to understand it
- **Reminder:** "Export/save this chat session into `prompts/` now."

## 6. Definition of Done for a feature

- [ ] Tests written first, Red → Green → Refactor visible in commits
- [ ] All tests pass, lint passes, TypeScript compiles with no errors
- [ ] Validation and error cases covered, not just the happy path
- [ ] Comments and naming meet doc 06
- [ ] Walkthrough entry + interview notes updated
- [ ] Progress ticked in `docs/PROGRESS.md`

## 7. Where things live

```
AGENTS.md                      <- this file
docs/ai-context/               <- the planning documents (read-only for you unless the student asks)
docs/walkthrough/              <- you write one file per feature (plain-English explanation)
docs/INTERVIEW-NOTES.md        <- you maintain: glossary, design decisions, likely questions
docs/AI-USAGE-LOG.md           <- you maintain: running log of how AI was used
docs/PROGRESS.md               <- you maintain: requirement checklist
docs/test-report/              <- generated test and coverage output
prompts/                       <- student's unedited chat history. NEVER TOUCH.
backend/   frontend/
```
