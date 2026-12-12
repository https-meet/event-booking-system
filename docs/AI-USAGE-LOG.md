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
