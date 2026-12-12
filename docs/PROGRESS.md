# Project Progress Checklist

## Phase 0 — Repo and first commit
- [x] Create folder, `git init -b main`, set git identity (doc 05)
- [x] Place `AGENTS.md`, `docs/ai-context/*`, `.gitignore`, README placeholder, `prompts/` (planning chat)
- [x] **First commit** exactly as in doc 05 (first commit dated after receiving the assessment)
- [x] Checkpoint approved

## Phase 1 — Backend skeleton
- [x] `docker-compose.yml` + `docker/init-db.sql` (dev + test DB), `.env.example`
- [x] `backend/` TypeScript, Express, Jest, Supertest, ESLint, Prettier, Prisma configured
- [x] Prisma schema + first migration; test DB migrate + truncate helper
- [x] TDD: `GET /api/health`; error classes + error handler (incl. malformed JSON 400 + unknown route 404); env validation
- [x] `chore`/`build` commits for tooling; tests via TDD
- [x] Checkpoint approved

## Phase 2 — Auth — E-01, E-02, B-03/04/05
- [x] Register, login, hasher, token service, `authenticate`, `requireRole`, admin seed script
- [x] Walkthrough 01, interview notes
- [x] Checkpoint approved

## Phase 3 — Events — E-03…E-07, E-09, BR-01
- [x] Create, list, search, update, delete, add-seats (checklist in doc 04)
- [x] Walkthrough 02
- [x] Checkpoint approved

## Phase 4 — Bookings — E-08, E-10, E-11, BR-02…BR-05
- [x] Book, my bookings, cancel; concurrency tests
- [x] Walkthrough 03; backend coverage report generated
- [x] Checkpoint — backend complete; merge to `main`

## Phase 5 — Frontend foundation and auth — F-01, F-02
- [x] Vite + React + TS + Tailwind, Vitest + RTL, routing, layout/navbar, API client, AuthContext, guards, login/register pages
- [ ] Checkpoint

## Phase 6 — Events dashboard and booking — F-03, F-04, F-05
- [x] Event card + status util (TDD), filters + debounce, BookTicketsModal, toasts, loading/empty/error states
- [ ] Checkpoint

## Phase 7 — My Bookings and Admin — F-06, F-07
- [ ] My Bookings with Cancel, Admin table + forms + add seats + delete confirm
- [ ] Checkpoint

## Phase 8 — Polish, README, report — F-08, D-02
- [ ] Responsive pass, accessibility pass, design polish
- [ ] Seed realistic demo events (script, not committed secrets)
- [ ] Screenshots to `docs/screenshots/`
- [ ] `npm run test:report` for backend and frontend → `docs/test-report/`
- [ ] README complete
- [ ] `docs/INTERVIEW-NOTES.md` complete; student reads all walkthroughs

## Phase 9 — Bonus: CI/CD and deployment — D-04, D-05
- [ ] `.github/workflows/ci.yml`
- [ ] Deploy Postgres, backend, frontend

## Phase 10 — Final QA and submit
- [ ] Fresh clone test
- [ ] `git status` clean; no `.env` committed; `.env.example` present
- [ ] `prompts/` contains every session, unedited
- [ ] Commit history shows Red/Green/Refactor and co-author trailers
- [ ] Submit GitHub link or `.bundle`
