# AI Usage Log

## 2026-12-12 — Phase 1: Backend skeleton
- Tool & model: Google Antigravity (Gemini 4 Hydrogen)
- What I asked the AI to do: Set up Docker Compose Postgres (`dev` + `test` DBs), configure backend tooling (TypeScript, Express, Jest, Supertest, ESLint, Prettier, Prisma 7), and build `GET /api/health`, `resetDatabase`, `AppError`, `errorHandler` (including malformed JSON 400 and unknown route 404), and `parseEnv` strictly via Red -> Green -> Refactor TDD.
- What the AI produced: `docker-compose.yml`, `docker/init-db.sql`, `backend/` configuration and scripts, Prisma 7 `prisma.config.ts` and `schema.prisma` + initial migration, `AppError` hierarchy, `errorHandler`, `parseEnv`, `app.ts`, `composition-root.ts`, `server.ts`, and unit/integration tests.
- What I changed or wrote myself: Directed the exact Phase 1 amendments (bare `createApp()` before cycle 1, DB-free health test, separate DB reset test, malformed JSON + 404 error-format tests, Prisma 7 exact version pinning and official adapter docs check) and reviewed every step and test output.
- What went wrong / what I corrected: Initial `npm install` picked up `prisma@8.0.0-rc.43` while `@prisma/client` was `7.10.1`, which was corrected by pinning `prisma@7.10.1`; TypeScript 6.0 required explicit `"types": ["node", "jest"]` and `"ignoreDeprecations": "6.0"` in `tsconfig.json`; `db-reset.test.ts` needed `beforeEach(resetDatabase)` so a prior RED failure wouldn't leave a duplicate email row; and Prettier ignored `src/generated` via `.prettierignore`.
- What I learned: How Prisma 7 separates `prisma.config.ts` from `schema.prisma` and uses `@prisma/adapter-pg`, how TypeScript 6 handles global types and module resolution, and why keeping `createApp()` decoupled from `process.env` makes TDD cleaner.
- Prompts file: *(to be exported at Phase 1 checkpoint into `prompts/`)*
