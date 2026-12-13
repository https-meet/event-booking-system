# 01 — Requirements (source of truth)

Derived from the Incubyte assessment PDF and the pre-placement FAQ. Every item has an ID. Tests and commits should reference these IDs where useful (e.g. `feat(bookings): reject past events (BR-03)`).

## A. Backend requirements

| ID | Requirement |
|---|---|
| B-01 | RESTful API in **Node.js/TypeScript with Express** |
| B-02 | A **real database (PostgreSQL)**. In-memory database is NOT sufficient for the app or integration tests |
| B-03 | Users can **register** and **log in** |
| B-04 | **Token-based auth (JWT)** protects endpoints |
| B-05 | Admin-only endpoints reject normal users (403) and anonymous callers (401) |

### Endpoints

| ID | Endpoint | Access | Purpose |
|---|---|---|---|
| E-01 | `POST /api/auth/register` | Public | Register |
| E-02 | `POST /api/auth/login` | Public | Login, receive JWT |
| E-03 | `POST /api/events` | Admin | Add event |
| E-04 | `GET /api/events` | Logged in | List all **upcoming** events |
| E-05 | `GET /api/events/search` | Logged in | Search by name, venue, category, date range, price range |
| E-06 | `PUT /api/events/:id` | Admin | Update event details |
| E-07 | `DELETE /api/events/:id` | Admin | Delete event |
| E-08 | `POST /api/events/:id/book` | Logged in | Book tickets: body `{ "tickets": 2 }`; seats available decrease by that amount |
| E-09 | `POST /api/events/:id/add-seats` | Admin | Add seats: body `{ "seats": 50 }` |
| E-10 | `GET /api/bookings/me` | Logged in | Logged-in user's bookings |
| E-11 | `POST /api/bookings/:id/cancel` | Booking owner only | Cancel a booking |

### Event fields (all required)
unique **ID**, unique **event code**, **name**, **venue**, **category** (concert, conference, sports, theatre), **date and time**, **ticket price**, **number of seats available**.

### Business rules

| ID | Rule |
|---|---|
| BR-01 | **Unique event code.** No two events share a code. Creating or updating to an existing code is rejected with a clear error |
| BR-02 | **Ticket count** must be a whole number ≥ 1 and ≤ seats available. Invalid requests are rejected with a clear error and **seats available must not change** |
| BR-03 | **No past events.** An event whose date/time has passed cannot be booked |
| BR-04 | **Booking record** is stored on every successful booking with: user, event, number of tickets, **total price** (ticket price *at time of booking* × tickets), **date/time of booking**, **status** (`confirmed` or `cancelled`) |
| BR-05 | **Cancellation:** only the user who made the booking; only **before the event starts**; marks the booking `cancelled` and **returns its tickets to seats available**; a booking **cannot be cancelled twice** |

## B. Frontend requirements

| ID | Requirement |
|---|---|
| F-01 | Single-page app using **HTML5, CSS3, Tailwind and React** |
| F-02 | User registration and login forms |
| F-03 | Dashboard/homepage showing all upcoming events |
| F-04 | Search and filter events |
| F-05 | A **Book** button on each event that lets the user **choose how many tickets**; **disabled** if the event is sold out or already started |
| F-06 | **My Bookings** page listing the user's bookings, with a **Cancel** button only on bookings that can still be cancelled |
| F-07 | **Admin UI:** add, update, delete events, and add seats |
| F-08 | Visually appealing, **responsive**, great UX (loading, empty and error states) |

## C. Process requirements

| ID | Requirement |
|---|---|
| P-01 | **TDD** with a clear Red → Green → Refactor pattern in commit history, especially backend |
| P-02 | High, meaningful test coverage |
| P-03 | Clean, readable, maintainable code; **SOLID**; meaningful comments; clear naming |
| P-04 | Git with frequent, descriptive commits that narrate the journey |
| P-05 | **AI co-author trailer** on every commit where AI was used |
| P-06 | Be ready to discuss AI usage in detail in the interview |

## D. Deliverables

| ID | Deliverable |
|---|---|
| D-01 | Public GitHub repo link **or** a git bundle `<full-name>.bundle` |
| D-02 | `README.md` with: clear project explanation, backend + frontend local setup instructions, screenshots of the final app, **"My AI Usage"** section, and a **test report** |
| D-03 | `prompts/` folder at repo root with AI chat history **exactly as exported, unedited** (every session). Redacting credentials, personal info and local file paths is allowed |
| D-04 | (Bonus) live deployed link (Vercel / Netlify / Render / etc.) |
| D-05 | (Bonus, from FAQ) CI/CD pipeline |

## E. Submission constraints

| ID | Constraint |
|---|---|
| S-01 | **Fresh repository.** First commit dated **after** the assessment was received. Nothing reused from earlier Incubyte katas |
| S-02 | Deadline: **13 December 2026, 10 PM** |
| S-03 | No plagiarism / copied code. Reviewers say copy-pasted code is easy to spot |
| S-04 | Summarised or edited AI history may lead to immediate rejection |

## F. What the FAQ tells us they value

- *How* it is built matters more than *what* (they told us what to build).
- Clear folder structure, well-organised code, clean code, SOLID.
- Understanding *why* each choice was made (product mindset, pragmatic).
- Live deployment and CI/CD help the submission stand out.
- The craft round tests thought process: questions asked about requirements, and care about what you build. So **record every assumption** (see `docs/INTERVIEW-NOTES.md`).

## G. Decisions already made for ambiguous points (do not re-debate)

| # | Decision |
|---|---|
| 1 | Admin is created by a **seed script** from env vars. Registration always creates role `USER`. Role can never be set from the request body |
| 2 | Overbooking prevented by a **single atomic conditional DB update inside a transaction** |
| 3 | Event stores `totalSeats` and `seatsAvailable`. Seat counts change only through booking, cancelling and add-seats, never through `PUT` |
| 4 | Deleting an event with any **confirmed** booking → `409`. Otherwise delete (cancelled bookings cascade) |
| 5 | Money stored as **integer minor units** (paise). Currency: INR. Booking stores a price snapshot |
| 6 | All times stored/transmitted as **UTC ISO-8601**; frontend converts to local time |
| 7 | `tickets` must be an integer ≥ 1 (reject `0`, `-1`, `1.5`, `"2"`, `null`, missing) |
| 8 | Standard error format and status codes (see `03-api-spec.md`) |
| 9 | All Events and Bookings endpoints require login (including `GET /api/events`) |
| 10 | Cancelling someone else's booking → `403` |
| 11 | An event is "started" when `startsAt <= now` (the exact start instant counts as started) |
| 12 | List and search both return **upcoming events only**, sorted by start time ascending |
| 13 | Add-seats on an already-started event → `409` |
| 14 | Event codes are trimmed and uppercased before saving/comparing (so `abc-1` and `ABC-1` collide) |
| 15 | No pagination (data set is small). Mention as a known trade-off in interview notes |
| 16 | Approved supporting libraries: `helmet`, `cors`, `dotenv`, `tsx`, all `@types/*`, `ts-jest`, `jsdom`, `@testing-library/jest-dom`, `lucide-react`. Ask first for anything else |
| 17 | Strict `zod` schemas: sending `role` on `POST /api/auth/register` or seat fields on `PUT /api/events/:id` is rejected with `400 VALIDATION_ERROR` (not ignored) |
| 18 | Single-resource responses are always wrapped (`{ "user": ... }`, `{ "event": ... }`, `{ "booking": ... }`). List responses stay `{ "events": [...] }` and `{ "bookings": [...] }` |
| 19 | Search normalises `category` case-insensitively (invalid → `400`); date-only `dateFrom` = `00:00:00.000Z` and `dateTo` = `23:59:59.999Z` (UTC); `PUT /api/events/:id` on an already-started event → `409 EVENT_ALREADY_STARTED` (`DELETE` rule unchanged) |
| 20 | Numeric limits: `MAX_PRICE_MINOR = 100_000_000` (INR 10,00,000) for `priceMinor` on create/update and `minPrice`/`maxPrice` in search; `MAX_SEATS = 1_000_000` for `totalSeats` on create, `seats` on add-seats, and `tickets` on book (`400 VALIDATION_ERROR` above limits); adding seats whose resulting `totalSeats` exceeds `MAX_SEATS` fails atomically with `409 SEAT_CAPACITY_EXCEEDED` |
| 21 | Optional event posters: nullable `imageUrl String?` on `Event` (max 500 chars, trimmed; `null` or omitted means no poster; `PUT` may set `null` to clear). Valid values must be a relative path matching `^/[^/\\]` with no backslashes or whitespace/control chars, or a valid `https://` URL (parsed via `new URL()`) with a non-empty hostname, no embedded credentials, and no whitespace/control chars (`javascript:`, `data:`, `http://`, `//host`, `/\host` → `400 VALIDATION_ERROR`). Frontend falls back to deterministic flat SVG `posterArt(code, category)` when `imageUrl` is `null` or fails to load |
