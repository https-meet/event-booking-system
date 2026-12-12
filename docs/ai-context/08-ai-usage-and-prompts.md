# 08 — AI Usage Policy, Prompts Folder and README Section

The assessment encourages AI but demands transparency. Getting this wrong can mean **immediate rejection**.

## 1. The `prompts/` folder (deliverable D-03)

- Lives at the **repository root**: `prompts/`.
- Contains the AI chat history **exactly as the tool exports or saves it** (`.md`, `.json`, `.jsonl`, `.txt`) **or** public share links. Include **every session** used on this assessment, including:
  - the **planning chat** where these documents were written (a Claude session),
  - every **Google Antigravity** session (agent conversations),
  - any other AI use (quick questions in ChatGPT/Gemini/Copilot chat, etc.).
- **Do NOT summarise, edit, trim, reformat or convert** any of it. You may redact only credentials, personal information and local file paths.
- If a tool cannot export its history, paste a **complete copy** of each conversation into a file in `prompts/` and name the tool in the filename.
- Suggested file names (never rename the content, only the file): 
  `prompts/2026-12-11_claude_planning-session.md`, `prompts/2026-12-11_antigravity_session-01-backend-setup.md`, `prompts/2026-12-12_antigravity_session-02-bookings.md` …
- **Habit:** at the end of every roadmap phase, export/save the session before you close the window. AI agents must remind the student to do this.
- The AI agent must **never** create, edit or "tidy" files in `prompts/`.

## 2. Commit trailers

Every commit where AI contributed (boilerplate, tests, debugging, docs) ends with the co-author trailer (see `05-git-and-commit-rules.md`). Be accurate: if the AI wrote nothing in a commit, omit the trailer.

## 3. Running log: `docs/AI-USAGE-LOG.md`

The AI agent appends an entry after each phase (the student reviews it and may add their own notes):

```md
## <date> — <phase / task>
- Tool & model: Google Antigravity (<model if known>)
- What I asked the AI to do: …
- What the AI produced: …
- What I changed or wrote myself: …
- What went wrong / what I corrected: …
- What I learned: …
- Prompts file: prompts/<file>
```
This makes the README section and the interview preparation easy and honest.

## 4. README section: "My AI Usage" (mandatory)

Must contain these three parts, written in the student's own voice:

1. **Which AI tools I used** — e.g. Claude (planning + requirement analysis + docs), Google Antigravity with <model> (code generation, tests, debugging), anything else.
2. **How I used them** — concrete examples: "I used Claude to analyse the assessment and write the planning documents in `docs/ai-context`", "I asked Antigravity to write the first failing test for each rule and then the minimal implementation", "I used it to explain Prisma transactions, then wrote the cancel logic myself", etc. Be specific about what AI did vs what I did.
3. **Reflection on impact** — what sped up, what the AI got wrong and how I caught it (e.g. tests that passed immediately, wrong status codes, missing validation), what I learned, how I verified correctness, what I would do differently.

Also mention: the AI-co-author trailers on commits, the `prompts/` folder, and that the TDD loop was enforced by the rules in `AGENTS.md`.

## 5. Being able to defend AI usage in the interview

The student should be ready to answer:
- Which parts did the AI write and which did you write?
- Show me a place where the AI was wrong and how you noticed.
- Why this design? What alternatives did you consider?
- Explain this function/test line by line.
- How do you know the booking can't oversell seats?

Keep `docs/INTERVIEW-NOTES.md` up to date for exactly this purpose.

## 6. Honesty rules

- Never claim work as manual if AI generated it, and never hide AI use.
- Never fabricate or "improve" chat history.
- Never copy code from other repos/tutorials into the project; if AI produced something that looks copied, rewrite it.
