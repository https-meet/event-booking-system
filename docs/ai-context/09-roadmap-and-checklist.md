# 09 — Roadmap and Final Checklist

Time budget: **11–13 Dec 2026**. Hard deadline **13 Dec, 10 PM**. Aim to submit by **13 Dec 6 PM**. Phases are sequential: finish (all tests green, summary given, checkpoint approved) before starting the next. If time runs short, protect: backend TDD → frontend core → README → bonuses.

Update `docs/PROGRESS.md` (a copy of the checkboxes below) after each phase.

## Phase 0 — Repo and first commit (≈ 30 min)
- [ ] Create folder, `git init -b main`, set git identity (doc 05)
- [ ] Place `AGENTS.md`, `docs/ai-context/*`, `.gitignore`, README placeholder, `prompts/` (planning chat)
- [ ] **First commit** exactly as in doc 05, push to GitHub (first commit dated after receiving the assessment)
- ⏸ Checkpoint

## Phase 1 — Backend skeleton (≈ 1.5 h)
- [ ] `docker-compose.yml` + `docker/init-db.sql` (dev + test DB), `.env.example`
- [ ] `backend/` TypeScript, Express, Jest, Supertest, ESLint, Prettier, Prisma configured
- [ ] Prisma schema + first migration; test DB migrate + truncate helper
- [ ] TDD: `GET /api/health`; error classes + error handler; env validation
- [ ] `chore`/`build` commits for tooling; tests via TDD
- ⏸ Checkpoint

## Phase 2 — Auth (≈ 1.5 h) — E-01, E-02, B-03/04/05
- [ ] Register, login, hasher, token service, `authenticate`, `requireRole`, admin seed script
- [ ] Walkthrough 01, interview notes
- ⏸ Checkpoint

## Phase 3 — Events (≈ 3 h) — E-03…E-07, E-09, BR-01
- [ ] Create, list, search, update, delete, add-seats (checklist in doc 04)
- [ ] Walkthrough 02
- ⏸ Checkpoint

## Phase 4 — Bookings (≈ 3 h) — E-08, E-10, E-11, BR-02…BR-05
- [ ] Book, my bookings, cancel; concurrency tests
- [ ] Walkthrough 03; backend coverage report generated
- ⏸ Checkpoint — **backend complete; merge to `main`**

## Phase 5 — Frontend foundation and auth (≈ 2 h) — F-01, F-02
- [ ] Vite + React + TS + Tailwind, Vitest + RTL, routing, layout/navbar, API client, AuthContext, guards, login/register pages
- ⏸ Checkpoint

## Phase 6 — Events dashboard and booking (≈ 3 h) — F-03, F-04, F-05
- [ ] Event card + status util (TDD), filters + debounce, BookTicketsModal, toasts, loading/empty/error states
- ⏸ Checkpoint

## Phase 7 — My Bookings and Admin (≈ 3 h) — F-06, F-07
- [ ] My Bookings with Cancel, Admin table + forms + add seats + delete confirm
- ⏸ Checkpoint

## Phase 8 — Polish, README, report (≈ 2 h) — F-08, D-02
- [ ] Responsive pass, accessibility pass, design polish
- [ ] Seed some realistic demo events (script, not committed secrets)
- [ ] Screenshots to `docs/screenshots/`
- [ ] `npm run test:report` for backend and frontend → `docs/test-report/`
- [ ] README complete (outline below)
- [ ] `docs/INTERVIEW-NOTES.md` complete; student reads all walkthroughs

## Phase 9 — Bonus: CI/CD and deployment (only if time remains) — D-04, D-05
- [ ] `.github/workflows/ci.yml`: on push/PR → Postgres service container, `npm ci`, `prisma migrate deploy`, lint, typecheck, backend tests with coverage, frontend tests, frontend build
- [ ] Deploy: Postgres (Neon or Render), backend (Render/Railway), frontend (Vercel/Netlify). Set env vars (`DATABASE_URL`, `JWT_SECRET`, `FRONTEND_ORIGIN`, `VITE_API_URL`, admin seed vars). Run migrations + seed. Add live links and a demo admin login to the README
- ⏸ Checkpoint (ask before touching secrets)

## Phase 10 — Final QA and submit (before 13 Dec 6 PM)
- [ ] Fresh clone test: follow the README from scratch on a clean folder; app and tests work
- [ ] `git status` clean; no `.env` committed; `.env.example` present
- [ ] `prompts/` contains **every** session, unedited (planning chat + all Antigravity sessions)
- [ ] Commit history shows Red/Green/Refactor and co-author trailers; no squashed history
- [ ] First commit date is after receiving the assessment; repo is new
- [ ] Submit: GitHub link **or** `git bundle create <full-name>.bundle --all` + `git bundle verify` + upload

## README outline (required content)

1. Title + one-paragraph project explanation + live links (if any)
2. Tech stack and architecture overview (diagram or short description of layers)
3. Features (user and admin)
4. **Setup**: prerequisites, `docker compose up -d`, backend `.env`, `npm install`, migrate, seed admin, run; frontend `.env`, `npm install`, run. Include exact commands and default URLs
5. How to run tests (unit, integration, coverage) and the **Test report** (paste coverage summary; link to `docs/test-report/`)
6. API summary table (link to `03-api-spec.md` or a condensed version)
7. Screenshots
8. TDD and git approach (how to read the commit history)
9. Design decisions and trade-offs
10. **My AI Usage** (mandatory, 3 parts, see doc 08)
11. Known limitations / future work

## Final requirement checklist (tick before submit)

- [ ] E-01 … E-11 all implemented and tested
- [ ] BR-01 … BR-05 enforced and tested (including seats unchanged on errors)
- [ ] F-01 … F-08 implemented
- [ ] P-01 … P-06 satisfied
- [ ] D-01 … D-03 delivered (D-04, D-05 if done)
- [ ] S-01 … S-04 respected
