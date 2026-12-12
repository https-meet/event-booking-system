# 05 — Git and Commit Rules

## 1. Setup and the very first commit (do this exactly)

The repo must be **brand new**, and its first commit must be dated **after** you received the assessment.

```bash
# 1. Create the project folder and initialise git
mkdir event-ticket-booking && cd event-ticket-booking
git init -b main

# 2. Make sure commits are authored by YOU (use your real name + GitHub email)
git config user.name  "Your Full Name"
git config user.email "you@example.com"
git config user.name && git config user.email      # verify

# 3. Put these in place BEFORE the first commit:
#    AGENTS.md, docs/ai-context/*.md, .gitignore, a short README.md placeholder,
#    prompts/ (with the exported chat from the planning session)
git add .
git status                                           # check nothing secret is staged

# 4. First commit (note the co-author trailer: the planning docs were AI-assisted)
git commit --cleanup=verbatim -F - << 'MSG'
chore: initialize repository with project plan and AI context docs

Add AGENTS.md and the planning documents in docs/ai-context that define
requirements, architecture, API, TDD workflow, git rules and coding standards.
Planning documents were drafted with an AI assistant and reviewed by me.
Also add the exported planning chat to prompts/.


Co-authored-by: Claude <noreply@anthropic.com>
MSG

# 5. Create the GitHub repo (empty, no README) and push
git remote add origin <your-repo-url>
git push -u origin main
```

`.gitignore` must at least contain: `node_modules/`, `dist/`, `build/`, `coverage/`, `.env`, `.env.*` (except `!.env.example`), `*.log`, `.DS_Store`, `.vscode/` (optional).

## 2. Commit message format — Conventional Commits

```
<type>(<scope>): <imperative summary, max 72 chars, no trailing period>

<body: what and WHY, wrapped ~72 chars. Mention requirement IDs.
 Say how AI was used in this commit, e.g. "AI generated the test skeleton;
 I wrote the validation rule by hand.">


Co-authored-by: <AI tool name> <noreply-email>
```

**Types:** `feat`, `fix`, `test`, `refactor`, `docs`, `chore`, `build`, `ci`, `style`.
**Scopes:** `auth`, `events`, `bookings`, `search`, `db`, `api`, `frontend`, `admin`, `infra`, `readme`.

Good: `test(bookings): add failing test for rejecting tickets above seats available (BR-02)`
Bad: `update code`, `fixes`, `wip`, `final final 2`.

## 3. AI co-author trailer (mandatory on every commit where AI helped)

The assessment says: end of the message, **two empty lines**, then the trailer.

```
Co-authored-by: Google Antigravity <antigravity@users.noreply.github.com>
```

- If the planning docs/commit involved Claude, add a trailer for it too (one trailer per line): `Co-authored-by: Claude <noreply@anthropic.com>`.
- Name the underlying model in the commit **body** when you know it (e.g. "model: Gemini 3 Pro in Antigravity").
- **Git collapses double blank lines by default.** To keep the two empty lines literally, commit with `--cleanup=verbatim` as in the example above. (One blank line is also a valid trailer separator; verbatim just follows the assessment text exactly.)
- If you wrote a commit entirely without AI, omit the trailer. Be honest, since the interviewer will ask.
- Suggested helper so nobody forgets: put the message in a heredoc and use `git commit --cleanup=verbatim -F -`, as above.

## 4. Commit cadence for TDD

Each Red/Green/Refactor step is its own commit:

```
test(bookings): add failing test for rejecting zero tickets (BR-02)      <- RED
feat(bookings): validate ticket count is a whole number >= 1 (BR-02)      <- GREEN
refactor(bookings): extract ticket count validation into a function       <- REFACTOR (only if useful)
```

- Every commit leaves the repo in a state where the **GREEN** commit has all tests passing. RED commits are expected to have exactly one new failing test.
- Never bundle tests and implementation for new behaviour into one commit.
- Setup/tooling commits (`chore`, `build`, `ci`) and docs commits (`docs`) are separate.
- Aim for **60+ meaningful commits** across the project. Commit at least after each Red, Green and Refactor.

## 5. Branching

- `main` is always releasable (GREEN).
- One branch per roadmap phase: `feature/backend-auth`, `feature/backend-events`, `feature/backend-bookings`, `feature/frontend-core`, …
- Merge into `main` with **`git merge --no-ff`** so the story stays visible. **No squash merges. No rebase. No amend after push. No force push.**
- Pull request per phase is optional but nice; if used, use "Create a merge commit".

## 6. What must never be committed

`.env`, tokens, passwords, `node_modules`, build output, coverage HTML (unless intentionally in `docs/test-report`), personal paths in files you didn't redact.

## 7. Final submission commands

```bash
# Option 1: public GitHub repo → share the link.
# Option 2: git bundle (private)
git status                                  # must be clean: commit everything
git bundle create <your-full-name>.bundle --all
git bundle verify <your-full-name>.bundle   # must say the bundle is okay
# upload the .bundle file at the link given in the assessment email
```
