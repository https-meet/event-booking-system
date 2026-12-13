# Optional Event Posters & Deterministic SVG Fallback

## What it does (plain English)
Events now support an optional `imageUrl` poster field without requiring image uploads or cloud storage. When an event provides a validated `https://` URL or relative `/posters/...` path, cards and booking passes display that poster with lazy loading and `referrerPolicy="no-referrer"`. When `imageUrl` is `null` or fails to load in the browser, `EventPoster` renders a deterministic flat-SVG composition (`posterArt(code, category)`) colored with that category's Box Office ink token.

Note that the seeded `/posters/*.svg` demo assets live in `frontend/public/posters/` and are served directly by the Vite frontend dev server and static production build, rather than by the Express API.

## Files involved
- **Backend schema, validation & seed:**
  - `backend/prisma/schema.prisma` & `backend/prisma/migrations/20261213041420_add_event_image_url/` → Adds nullable `imageUrl String?` on `Event`.
  - `backend/src/shared/poster-url.ts` & `backend/src/modules/events/events.schemas.ts` → Trims `imageUrl`, caps length at 500 chars, rejects whitespace/control chars, enforces `^/[^/\\]` with no backslashes for relative paths, and parses `https://` URLs with `new URL()` (requiring a hostname and rejecting embedded credentials). Rejects `javascript:`, `data:`, `http://`, `//host`, and `/\host` with `400 VALIDATION_ERROR`.
  - `backend/src/modules/events/event.types.ts`, `events.service.ts`, `backend/src/modules/bookings/booking.types.ts`, `bookings.repository.ts` → Always return `imageUrl` (`null` when absent) on Event and Booking summary responses; `PUT` clears the poster when `imageUrl: null` and keeps it unchanged when omitted.
  - `backend/prisma/seed-demo.ts` → Assigns `/posters/*.svg` paths to 7 seeded events and leaves 2 with `imageUrl: null` to showcase the `posterArt` fallback.
- **Frontend art, posters & admin form:**
  - `frontend/public/posters/*.svg` → 8 original 4:5 typographic Box Office posters using flat design tokens only.
  - `frontend/src/utils/posterArt.ts` & `frontend/src/utils/posterUrl.ts` → Deterministic FNV-1a hash generator for SVG pattern/rotation/spacing and the exact client mirror of `validatePosterImageUrl`.
  - `frontend/src/components/events/EventPoster.tsx`, `EventCard.tsx`, `EventGrid.tsx` & `frontend/src/components/ui/ticket.tsx` → Vertical poster-first ticket cards (`aspect-[4/5]`, top-left square `ink` date badge, horizontal `TicketPerforation` notch seam, opaque greyed overlay + CSS-only stamp on `Sold out`/`Started`, responsive 1 / 2 (`sm:`) / 3 (`lg:`) grid).
  - `frontend/src/pages/MyBookingsPage.tsx` → Compact 56px (`h-14 w-14`) thumbnail per booking pass with identical fallback.
  - `frontend/src/utils/eventForm.ts` & `frontend/src/components/admin/EventFormModal.tsx` → Optional `"Poster image URL"` field with live safe preview, inline validation, and delta-only submission (`imageUrl` sent on create only when non-empty, on update only when changed or cleared to `null`).

## How the pieces work together
1. **Shared edge & UI validation:** `validatePosterImageUrl` runs the exact same checks on both backend Zod transforms and frontend form validation so dangerous schemes (`javascript:`, `data:`, `http://`), protocol-relative URLs (`//evil.com`), backslash paths (`/\evil.com`), control characters, and credentialed URLs (`https://user:pass@host/...`) are blocked consistently before any URL reaches `<img>` or PostgreSQL.
2. **Broken image resilience without `useEffect` resets:** `EventPoster` stores the last failed URL (`failedUrl`) in state and derives `showImage = Boolean(imageUrl) && failedUrl !== imageUrl`. If `<img>` fires `onError`, it immediately renders the `<svg aria-hidden="true">` fallback, and when the user edits the URL in the live preview to a new valid string, `failedUrl !== imageUrl` becomes true automatically without an extra render effect.
3. **Why `posterArt` avoids `<text>` inside `EventPoster`:** Screen-reader text uses `<img alt="<event name> poster">` when a real image renders and hides the decorative fallback (`aria-hidden="true"`). Using pure flat geometric `<rect>`, `<line>`, and `<circle>` shapes inside `EventPoster` avoids duplicating card badges like `"CONCERT"` inside the DOM.

## Try it yourself
In `frontend/src/utils/posterArt.ts`, change the category mapping or add a 5th geometric pattern variant (for example `'diagonal-cross'`), then add a unit test in `frontend/src/utils/posterArt.test.ts` verifying that two codes remain deterministic across repeated calls. Run `npm test` inside `frontend/` to confirm!
