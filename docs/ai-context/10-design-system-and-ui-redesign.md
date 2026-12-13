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
| `accent` | `#F26B1D` | **Purchase actions only**: card `Book` button and `Confirm booking` modal button (hover `#E0600F`, pressed `#D9580A`, ink text, 1px ink border) |

Measured WCAG contrast ratios: ink on paper 15.7, ink on surface 17.0, ink-2 on paper 7.6, **ink-3 on paper 4.8** (use only for text ≥ 14px), ink on ticket yellow 9.8, **ink on accent `#F26B1D` 5.83**, **ink on accent hover `#E0600F` 4.95**, white on concert 6.0, white on conference 11.5, white on sports 6.4, white on theatre 10.9, danger on surface 6.3, success on surface 6.3, caution on surface 6.1. `line` (1.3:1) is decorative only. Interactive input borders use `line-strong` (3.3:1). If the agent adjusts any hex, it must re-verify these pairings with a small script and record the results in the walkthrough.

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
| `Button` | Height 40px (sm 32px), `rounded-xs`, 14px/500. `primary`: ink bg, paper text, hover `#2B2E35`. `accent` (**purchase actions only**: card `Book` + modal `Confirm booking`): `#F26B1D` bg (`hover #E0600F`, `active #D9580A`), ink text, 1px ink border. `secondary`: transparent, 1px ink border. `ghost`: no border, underline on hover. `danger`: danger bg, white text (plus `dangerOutline` for My Bookings `Cancel booking`). Disabled: `line` bg, `ink-3` text, `cursor-not-allowed` (used for Sold out/Started). Loading keeps the spinner, same props |
| `Input` / `Select` | `surface` bg, 1px `line-strong`, 2px radius, 40px high, label above (12px uppercase `ink-2`), error text `danger` 13px with `role="alert"`. Keep `aria-invalid`, `aria-describedby` |
| `PasswordInput` (new) | Wraps `Input`. Trailing square button inside the field toggles `type` password/text. See section 9 |
| `Badge` → **Tag** | Rectangular, 11px uppercase tracking-wider 600, no pill. Category tag = 8px colour square + text. Status tag = text with 1px border: Confirmed (`success`), Cancelled (`ink-3`, dashed border). Keep component name and `tone` prop so call sites and tests do not change; remap tones to the new colours |
| Seat meter | 4px high rectangular track `line`; fill `ink` (healthy), `caution` (≤ 20 % left), `danger` (0). Text: `120 of 500 left` mono. Low (≤ 20 %) shows a **"Few left"** text tag. Same thresholds as the current code |
| `Modal` / `ConfirmDialog` | `surface`, 4px radius, 1px `ink` border, header with display title and a 1px rule, backdrop `rgba(22,24,29,0.55)` **without blur**. Keep all roles/aria/Escape behaviour |
| `Toast` | Bottom-left on desktop, full width on mobile; `surface` with 3px left border (`success`/`danger`); `role="status"` kept |
| `EmptyState` / `ErrorState` | 1px dashed `line-strong` box, left-aligned display heading + one sentence + action. No circle icons. May include a small inline SVG of a torn ticket (flat, `ink` line, no fill gradients) |
| `Navbar` | Light: `paper` bg, 1px bottom `line`, height 64px, **not sticky-blurred**. Left: brand mark (a 20px `ticket`-yellow square with a notch, inline SVG) + `BRAND_NAME` in display 22px uppercase. Links: 14px, active = 2px `ink` underline offset 20px. Right: user as a square initials box (28px, 2px radius, ink bg) + name; `Logout` ghost button. Mobile: the same toggle/labels as today, as a full-width list with 1px dividers |
| Footer | One line: brand, "© 2026", links to Events and My Bookings. 1px top rule. No columns |
| Skeletons | Ticket-shaped: stub block + 3 grey bars, `animate-pulse` at low contrast |

## 8. Screens

### Events dashboard (`/`)
1. **Hero** (on `paper`, not a coloured band): small label with today's weekday/date in mono, H1 (display 56px uppercase, max two lines), one-sentence sub, and a 4px `ticket` yellow bar under the H1. Left-aligned. Height compact (≈ 200px).
2. **Filter toolbar** directly under the hero: a `surface` panel with 1px `ink` border, **not floating, no shadow, no overlap**. Row 1: Event name (wide) + Category select + Reset filters ghost button. Row 2: Venue, Min price, Max price, Date from, Date to. **Keep every field always visible** (no collapsing/accordion) because tests locate these labels; hiding them could break tests. Keep the live validation + the server-error banner as is.
3. **Results header**: `Upcoming events` display 32px + mono count (`8 events`). 1px rule below.
4. **Grid** of ticket cards: 1 column (mobile), **2 columns from 1024px**. Gap 24px.
5. States: ticket-shaped skeletons; empty and error states as in section 7; the inline `Please check your filters.` banner behaviour is unchanged.

### Event card details
Price: display 24px `₹1,500`, with small `per ticket` caption (12px `ink-3`). **Free events (price 0)** show `Free` instead. The Book button keeps the same text and states. "Few left" tag at ≤ 20 % seats.

### Book modal
Ticket-style summary: event name (display), date/venue lines, dashed rule, quantity stepper made of two square 40px buttons and a mono number, dashed rule, a **total row** (label left, display price right, `data-testid="booking-total"` kept). Confirm = primary, Cancel = secondary.

### Auth pages (`/login`, `/register`)
Two columns from 1024px: **left panel** (`ink` bg, `paper` text): `BRAND_NAME` wordmark, big display line ("Your seat is waiting."), and a faint dashed ticket outline in `line-strong` as decoration (CSS only). **Right**: form on `paper`, left-aligned, max-w-sm, display title (`Sign in` / `Create account`), one-line sub. Stacks on mobile with the brand panel reduced to a compact header. All labels/buttons/messages from spec Section 7 stay. Both password fields use `PasswordInput`. Register keeps the `Minimum 8 characters` hint and shows a live check mark (text "8+ characters ✓" in `success` using an inline SVG check, not an emoji) when satisfied.

### My Bookings (`/bookings`)
Each booking is a **ticket pass** (reuse the ticket component, horizontal): stub shows the event date; body shows tag(s), event name, venue, event time, `Booked on …`; a dashed vertical rule, then a right column: `TICKETS 2`, total price (display, `data-testid="booking-total"`), and `Cancel booking` (danger, **only when `cancellable`**). Add a mono **reference** `REF A1B2C3D4` (first 8 chars of the id, uppercase, via a tested helper `shortBookingRef`). Cancelled bookings: grey stub, dashed border, `Cancelled` tag, no stamp.

### Admin (`/admin`)
Dense and calm: table on `surface`, 1px border, sticky-free; header row 12px uppercase `ink-2` with a 1px `ink` bottom border; rows separated by `line`; hover row `paper`; event code in mono; category as a tag. Row actions are **text buttons** (`Edit`, `Add seats`, `Delete` in `danger` text), not heavy filled buttons. Keep the wrapper `div.overflow-x-auto` immediately around the `<table>` (a test asserts it). Modals as in section 7.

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
