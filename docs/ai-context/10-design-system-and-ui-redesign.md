# 10 — Design System and UI Redesign ("Box Office")

> Scope: **visual and UX redesign of `frontend/` only.** No business logic, API call, route, or backend change.
> Read `FRONTEND-DESIGN-SPEC.md` (current code-accurate spec) first. Its **Section 7 "Do-Not-Break selectors"** still applies in full.
> Product name is a single constant (`BRAND_NAME` in `frontend/src/config/brand.ts`). Value is set in the prompt. Never hard-code the name elsewhere.

## 1. Goal

Make the site look like a **real event-ticketing product**, hand-designed, not like a generic AI-generated Tailwind template. Modern and clean, but with a point of view: **a printed ticket / box office**. The ticket stub is the visual idea. It works without event photos (the API has no images), which is why we do not copy the poster-image look of the reference sites.

## 2. Anti-slop rules (hard bans: check them with the grep gate in section 13)

1. **No gradients** anywhere (no `bg-gradient-*`, `from-*`, `via-*`, `to-*`, no gradient text).
2. **No indigo, violet, purple, fuchsia, or "AI blue"** in any class or hex value.
3. **No capsules/pills.** No `rounded-full` or `rounded-2xl/3xl` on UI. Radii are 2px (default) and 4px (dialogs). Single exception: the ticket-notch circles, isolated in one file (`components/ui/ticket.tsx`).
4. **No glassmorphism / blur** (`backdrop-blur-*`), no glows, no coloured shadows, no decorative blobs or orbs.
5. **No icon-in-a-coloured-circle** badges on cards or auth pages. No emoji in the UI.
6. **No default font stack.** Fonts are set explicitly (section 4).
7. **No centred-everything layout and no row of identical floating rounded cards.** Use left-aligned editorial layout, rules (1px lines), and strong type hierarchy.
8. **Few icons.** `lucide-react` only for functional icons (search, map pin, calendar, eye, plus, minus, x, menu). Never as decoration.
9. **Generic copy is banned** ("zero hassle", "seamless", "unlock", "elevate", "Welcome back!"). Use the copy deck (section 11), plain and specific.
10. Shadows: none by default. At most one hairline `0 1px 0 rgba(22,24,29,0.06)`. Modals use a 1px border plus a dim backdrop, not a big drop shadow.

## 3. Colour tokens (contrast verified)

Define as Tailwind v4 theme tokens in `src/index.css` (`@theme { --color-paper: #F3F1EC; ... }`) so utilities such as `bg-paper`, `text-ink` exist. Do **not** use raw hex in components.

| Token | Hex | Use |
|---|---|---|
| `paper` | `#F3F1EC` | page background |
| `surface` | `#FBFAF8` | cards, tables, dialogs, inputs |
| `ink` | `#16181D` | primary text, primary buttons, navbar text |
| `ink-2` | `#484C55` | secondary text |
| `ink-3` | `#666A73` | muted text, hints, codes |
| `line` | `#D8D4CA` | 1px borders, dividers |
| `line-strong` | `#8F8A7D` | input borders, dashed ticket perforations |
| `ticket` | `#F2B705` | the single brand accent: admit-one yellow (logo mark, highlights, focus on dark) |
| `concert` | `#B4361A` | Concert stub colour |
| `conference` | `#1E3A5F` | Conference stub colour |
| `sports` | `#2E6B3E` | Sports stub colour |
| `theatre` | `#6E1F3B` | Theatre stub colour |
| `danger` | `#B42318` | errors, destructive, "Sold out" stamp |
| `success` | `#1F6B3A` | Confirmed, success toast |
| `caution` | `#8A5300` | "Few left" text and bar |
| `accent` | `#E0600F` | **Purchase actions only**: card `Book` button and `Confirm booking` modal button (no dark border, hover/pressed `#D9580A`, ink text, 2px ink focus outline with 2px offset) |

Measured WCAG contrast ratios: ink on paper 15.7, ink on surface 17.0, ink-2 on paper 7.6, **ink-3 on paper 4.8** (use only for text ≥ 14px), ink on ticket yellow 9.8, **ink on accent `#E0600F` 4.95** (edge vs surface 3.44), **ink on accent hover `#D9580A` 4.52** (edge vs surface 3.76), white on concert 6.0, white on conference 11.5, white on sports 6.4, white on theatre 10.9, danger on surface 6.3, success on surface 6.3, caution on surface 6.1. `line` (1.3:1) is decorative only. Interactive input borders use `line-strong` (3.3:1). If the agent adjusts any hex, it must re-verify these pairings with a small script and record the results in the walkthrough.

Usage rules: backgrounds are `paper`/`surface` only. Colour appears in (a) category stubs, (b) the yellow accent, (c) state colours, (d) `accent = purchase actions only` (`Book` and `Confirm booking`). All other primary buttons stay **ink**.

## 4. Typography

Self-host fonts with `@fontsource` (no Google CDN). Import in `main.tsx`.

| Role | Font | Weights | Use |
|---|---|---|---|
| Display | Barlow Condensed | 600, 700 | page titles, event names, date numerals, prices. Often uppercase with slight tracking |
| Body/UI | IBM Plex Sans | 400, 500, 600 | everything else |
| Mono | IBM Plex Mono | 400, 500 | event codes, booking refs, times, seat counts (like printed serial numbers) |

`font-display`, `font-sans`, `font-mono` set in `@theme` with system fallbacks. Use `tabular-nums` for prices, dates, counts.

Scale: hero 48/56px (mobile 36/40) display 700 uppercase · page title 32px display · card title 24px display · body 15px · UI text 14px · labels 12px uppercase tracking-wider 600 · mono meta 12px. Line-height 1.15 for display, 1.5 for body.

## 5. Shape, borders, motion

- Radius: `2px` buttons/inputs/cards/tags, `4px` dialogs. Nothing else.
- Borders: 1px `line` for cards/tables; 1px `line-strong` on form controls; 1px `ink` for emphasis (hover, selected, secondary buttons).
- Spacing on a 4px grid. Page container `max-w-6xl`, left-aligned content, generous vertical rhythm (section gaps 48–64px).
- Motion: 120–150ms colour/border transitions only. No springs, no bounce, no scale pops. Respect `prefers-reduced-motion`.
- Focus: `outline: 2px solid ink; outline-offset: 2px` (on dark surfaces use `ticket`). Never remove focus rings.

## 6. The ticket motif (`components/ui/ticket.tsx`)

A horizontal **ticket card**: left **stub** (date) and right **body** (details), separated by a vertical dashed line (`border-dashed border-line-strong`) with two small **notches** (semicircle cut-outs at the top and bottom of the dashed line, painted in the `paper` colour with a 1px border). Notches are the only allowed `rounded-full`.

- Stub (fixed width ≈ 88px, filled with the category colour, white text): weekday (12px uppercase), **day numeral (display 44px)**, month (12px uppercase), local time in mono at the bottom.
- Body: category tag, event name (display 24px), venue + map-pin icon, seat meter, price, code, Book button.
- Sold out / Started: stub turns `ink-3` grey, body at 70% opacity, and a **stamp** appears: a rotated (-6deg) rectangular outline in `danger` (Sold out) or `ink-3` (Started) with uppercase display text. **Render the stamp text with CSS (`after:content-['SOLD_OUT']`), not as DOM text**, so the button remains the only element with text "Sold out"/"Started" (tests use that text). Stamp is decorative (`aria-hidden` equivalent).
- Mobile: same layout, stub narrows to 72px; body wraps.

## 7. Components

| Component | Spec |
|---|---|
| `Button` | Height 40px (sm 32px), `rounded-xs`, 14px/500. `primary`: ink bg, paper text, hover `#2B2E35`. `accent` (**purchase actions only**: card `Book` + modal `Confirm booking`): `#E0600F` bg (hover/active `#D9580A`), ink text. Card `Book` uses `BookActionButton` (Uiverse `eleventhday/tidy-fox-94` MIT: 2px `ink` border with `surface` cutout key lines animating strictly on hover/focus-visible, no animation under `prefers-reduced-motion`). `secondary`: transparent, 1px ink border. `ghost`: no border, underline on hover. `danger`: danger bg, white text (plus `dangerOutline` for My Bookings `Cancel booking`). Disabled: `line` bg, `ink-3` text, `cursor-not-allowed` (used for Sold out/Started). Loading keeps the spinner, same props |
| `Input` / `Select` | `surface` bg, 1px `line-strong`, 2px radius, 40px high, label above (12px uppercase `ink-2`), error text `danger` 13px with `role="alert"`. Keep `aria-invalid`, `aria-describedby` |
| `PasswordInput` (new) | Wraps `Input`. Trailing square button inside the field toggles `type` password/text. See section 9 |
| `Badge` → **Tag** | Rectangular, 11px uppercase tracking-wider 600, no pill. Category tag = 8px colour square + text. Status tag = text with 1px border: Confirmed (`success`), Cancelled (`ink-3`, dashed border). Keep component name and `tone` prop so call sites and tests do not change; remap tones to the new colours |
| Seat meter | 4px high rectangular track `line`; fill `ink` (healthy), `caution` (≤ 20 % left), `danger` (0). Text: `120 of 500 left` mono. Low (≤ 20 %) shows a **"Few left"** text tag. Same thresholds as the current code |
| `Modal` / `ConfirmDialog` | `surface`, 4px radius, 1px `ink` border, header with display title and a 1px rule, backdrop `rgba(22,24,29,0.55)` **without blur**. Keep all roles/aria/Escape behaviour |
| `Toast` | Bottom-left on desktop, full width on mobile; `surface` with 3px left border (`success`/`danger`); `role="status"` kept |
| `EmptyState` / `ErrorState` | 1px dashed `line-strong` box, left-aligned display heading + one sentence + action. No circle icons. May include a small inline SVG of a torn ticket (flat, `ink` line, no fill gradients) |
| `Navbar` | Light: `paper` bg, 1px bottom `line`, height 64px, **not sticky-blurred**. Left: brand mark (a 20px `ticket`-yellow square with a notch, inline SVG) + `BRAND_NAME` in display 22px uppercase (no underline). Links: 14px, no text-decoration underline on resting/hover/visited, active (`aria-current="page"`) = 2px `ink` bottom border; hover shows colour change only; visible 2px focus ring. Right: user as a square initials box (28px, 2px radius, ink bg) + name; `Logout` ghost button. Mobile: the same toggle/labels as today, as a full-width list with 1px dividers |
| Footer | One line: brand, "© 2026", plus route- & auth-aware links (`getFooterLinks`): none on `/login`/`/register`, `Events` + `My Bookings` (+ `Admin`) for signed-in users, `Login` + `Register` for anonymous visitors on other routes. 1px top rule. No columns |
| Skeletons | Ticket-shaped: vertical 16:10 poster stub + dashed seam + 3 grey bars, `animate-pulse` at low contrast |

## 8. Screens

### Events dashboard (`/`)
1. **Hero** (on `paper`, not a coloured band): compact spacing, small mono date label, H1 (`40–44px` display uppercase), 4px `ticket` yellow bar, and one-sentence subtitle (approx. `180px`).
2. **Filter toolbar** directly under the hero: a `surface` panel with 1px `ink` border and `16px` padding (no header row inside). At `1280px+` (`xl:`) all seven fields sit in **one row** (`Event name` widest, `Category`, `Venue`, `Min price`, `Max price`, `Date from`, `Date to`); below `1280px` two tidy rows; stacked on mobile. Date inputs carry explicit `::-webkit-datetime-edit*` rules (`text-transform: none`, `letter-spacing: normal`, `ink` colour, minimum width) so locale segments stay unclipped. **Keep every field always visible** because tests locate these labels.
3. **Results header**: `Upcoming events` + right-aligned mono count (`8 events`) beside the `Reset filters` ghost button. 1px rule below.
4. **Grid** of poster-first vertical ticket cards (`16:10` poster top, `48px` square `ink` date badge top-left over an empty `25% × 35%` safe zone, horizontal perforated seam, compact `16px` body padding, `accent` `#E0600F` borderless `Book` button): `1` column (mobile), `2` columns from `640px`, `3` columns from `1024px`. Gap `24px`.
5. States: 16:10 ticket-shaped skeletons; empty and error states as in section 7; inline `Please check your filters.` banner behaviour unchanged.

### Event card details
Price: display 22–24px `₹1,500`, with small `per ticket` caption (`ink-3`). **Free events (price 0)** show `Free` instead. Active `Book` buttons use the `accent` token (`#E0600F` fill, `ink` text, no dark border); `Sold out` / `Started` stay disabled grey. "Few left" tag at ≤ 20 % seats.

### Book modal
Ticket-style summary: event name (display), date/venue lines, dashed rule, quantity stepper made of two square 40px buttons and a mono number, dashed rule, a **total row** (label left, display price right, `data-testid="booking-total"` kept). `Confirm booking` uses `accent` (`#E0600F`, no dark border); `Cancel` stays `secondary`.

### Auth pages (`/login`, `/register`)
Unified `AuthLayout` inside a `min-h-dvh` flex shell (`max-w-[1024px]`, centered, `lg:min-h-[60dvh]`, 5/12 left + 7/12 right so `/login` and `/register` render at identical desktop heights and fit within `1440×900` and `1920×920` without fixed pixels or scrolling): **left panel** (`ink` bg, `paper` text, hidden below `lg`) with `"Your seat is waiting."`, centered `HolographicTicket` (Uiverse `dexter-st/slippery-bird-76` MIT, yellow `#f2b705` foil + light sheen, cutouts, serrated edges, CSS barcode, `"ADMIT ONE"` and `BRAND_NAME` only, static under `prefers-reduced-motion`), and 3 plain guarantee lines. **Right**: form on `paper`, max-w-sm. Register displays a live 5-rule password checklist using inline dot icons for unmet rules and ticks when met.

### My Bookings (`/bookings`)
Each booking is a **ticket pass** (`Ticket` component with `aria-hidden` date stub and `sr-only` full date/time to avoid visual duplication while preserving accessible wording): `56px` poster thumbnail (hidden below `md`), tag row keeping category + status only (event code hidden), venue + mono `REF ...` on one line, `Booked on …`; dashed rule and right column (`TICKETS 2`, total or `Free` when 0, and `dangerOutline` `Cancel booking` strictly when `cancellable`). Cancelled bookings: grey stub, dashed border, `Cancelled` tag, no stamp.

### Admin (`/admin`)
Summary strip above the table (`N upcoming · N sold out · N few left · N seats open` via `summarizeEvents`). Dense `surface` table inside `div.overflow-x-auto`: 7 columns (`Code | Event (2-line clamped name + venue) | Category | Date | Price | Seats (count + 4px meter + SOLD OUT / FEW LEFT tag) | Actions`). Equal `64px` rows (`align-middle`), right-aligned `32px` action buttons (`Edit`, `Add seats`, `Delete` in `danger` text, `8px` gap, hover `paper`).

### 404 and misc
404: huge display "404", one line of text, `Back to events` link. Set a page `<title>` and a favicon (inline SVG data URL: yellow ticket square).

## 9. Password show/hide (new feature, tests first)

`components/ui/PasswordInput.tsx` wraps `Input`:
- A trailing button (square, 32px, inside the field) toggles between `type="password"` and `type="text"`.
- Button contains an `Eye`/`EyeOff` icon with `aria-hidden` and a screen-reader-only span with the text `Show password` / `Hide password`. **Do not use `aria-label`** (test queries like `getByLabelText(/password/i)` also match `aria-label`, which would cause "multiple elements" errors). Use `aria-pressed` and `aria-controls` (the input id).
- Keyboard: Space/Enter toggles; focus stays on the button; the input keeps its value and cursor behaviour; type resets to `password` on unmount.
- Must not submit the form (`type="button"`).
- TDD tests: toggles type both ways; `aria-pressed` updates; label queries still return exactly one element for `/password/i`; value is preserved; the existing auth page tests still pass unmodified.

## 10. Features from the reference sites: decisions

| Feature seen | Decision | Why |
|---|---|---|
| Big date block on cards (eventpass.co) | **Include** | Core of the ticket-stub idea; pure display |
| Status labels: Sold out / Few left (eventpass.co) | **Include** | Derived from existing seat data |
| "From ₹" / Free price handling | **Include** (`Free` for price 0) | Display only |
| Category quick tabs | **Skip for now** | Duplicates the Category select; adds logic risk to tested code |
| Show/hide password | **Include** | Basic expectation |
| Booking reference on tickets | **Include** (short ref from id) | Display only, makes it feel real |
| Footer, 404 personality, favicon, page title | **Include** | Polish, no logic |
| "New" / "Now showing" tags | **Skip** | The API has no created-at, and the list is upcoming-only |
| Poster images / cover photos (Luma, eventpass.co) | **Include (overridden in `feature/event-poster`)** | Added nullable `imageUrl` (`https://` or relative `/posters/*.svg`) on `Event` with a deterministic flat-SVG `posterArt(code, category)` fallback (no file uploads, no external stock photos, same anti-slop rules apply) |
| QR code on tickets (goeventpass.com) | **Skip** | A fake QR would be misleading; a real one needs check-in flow. List as future work |
| City selector, organizers, ticket tiers, payouts, pricing, promotions, reviews, ticket transfer, OTP login, language toggle, app download, FAQ, Luma calendars/guest lists | **Skip** | Outside the assessment requirements; no backend support; not worth the time |
| Sort dropdown, "Show more" | **Skip** | API sorts by start time; no pagination |
| Add-to-calendar (.ics) | **Optional later** | Nice but not needed |

## 11. Copy deck (replace generic copy; keep anything asserted by tests)

- Hero H1: `What's on.` Sub: `Concerts, conferences, matches and plays. Pick a date, pick your seats.`
- Filters panel title: `Find an event` (the `Reset filters` / `Clear filters` buttons stay).
- Results header: `Upcoming events`.
- Empty (no events): `Nothing scheduled yet` / `New events show up here as soon as they are added.` Empty (filters): keep `No events match your filters` + `Clear filters`.
- Login: title `Sign in`, sub `Your bookings are one step away.` Register: title `Create account`, sub `It takes a minute. You can book right after.`
- Auth panel: `Your seat is waiting.`
- Bookings empty: `No bookings yet` + link text `Browse events` (kept).
- 404: `This page is not on the programme.` / link `Back to events`.
- Do not change: `Account created! Sign in with your new credentials.`, `Booked N ticket(s) successfully!`, all button labels, modal titles, field labels listed in spec Section 7.

## 12. Libraries

Allowed new packages (exact-pinned): `@fontsource/barlow-condensed`, `@fontsource/ibm-plex-sans`, `@fontsource/ibm-plex-mono`. **Nothing else.** No animation library, no UI kit, no clsx/date-fns (use template strings and `Intl.DateTimeFormat`). Keep `lucide-react`. Any other package: ask first.

## 13. Process, tests and gates

New logic gets TDD (stub / RED / GREEN / REFACTOR): `formatDateParts(iso)` (weekday/day/month/time, `TZ=Asia/Kolkata`), `getSeatLevel(seatsAvailable, totalSeats)` (`ok` / `low` / `sold`, same thresholds as now), `shortBookingRef(id)`, `PasswordInput`. Pure styling = small `style(frontend): ...` commits; each leaves tests green. Existing tests must pass **unmodified**; if one truly must change, tell the student exactly which and why.

Order of work (one commit group each):
1. Tokens, fonts, `BRAND_NAME`, base styles, favicon/title.
2. UI primitives (Button, Input, Select, Tag, Modal, ConfirmDialog, Toast, Empty/Error, skeletons) + `PasswordInput`.
3. Navbar + footer + layout.
4. Ticket component + helpers + Events page (hero, toolbar, cards, states).
5. Book modal.
6. Auth pages.
7. My Bookings ticket passes.
8. Admin table and forms.
9. 404, responsive and accessibility pass, copy pass.

**Grep gate (must print nothing, excluding `components/ui/ticket.tsx`):**
```powershell
Get-ChildItem frontend/src -Recurse -Include *.tsx,*.ts,*.css |
  Where-Object { $_.Name -ne 'ticket.tsx' } |
  Select-String -Pattern 'indigo|violet|purple|fuchsia|rounded-full|rounded-2xl|rounded-3xl|backdrop-blur|bg-gradient|\bfrom-[a-z]|\bvia-[a-z]|slate-|emerald-|rose-'
```
Also run `npm test`, `typecheck`, `lint`, `format`, `build` one after the other, and check layouts at 375, 768 and 1280px plus keyboard focus order.

Definition of done: all gates pass, 0 grep hits, contrast table re-verified, walkthrough section "UI design decisions" added to `docs/walkthrough/04-frontend-core.md` (palette, fonts, ticket motif, why no gradients/pills, why no images), `INTERVIEW-NOTES.md` updated.
