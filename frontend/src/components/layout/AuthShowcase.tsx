import { HolographicTicket } from './HolographicTicket';

interface SeatCoord {
  x: number;
  y: number;
  rotateDeg: number;
  isStaticHighlight: boolean;
  delaySeconds: number;
}

const SEAT_ROWS: ReadonlyArray<{ radius: number; count: number; spreadDeg: number }> = [
  { radius: 46, count: 7, spreadDeg: 34 },
  { radius: 60, count: 9, spreadDeg: 38 },
  { radius: 74, count: 11, spreadDeg: 42 },
  { radius: 88, count: 13, spreadDeg: 45 },
];

const STATIC_HIGHLIGHT_INDEXES = new Set([9, 10, 20, 21, 31]);

function buildCurvedSeats(): SeatCoord[] {
  const cx = 140;
  const cy = 6;
  const seats: SeatCoord[] = [];
  let idx = 0;

  for (const row of SEAT_ROWS) {
    for (let i = 0; i < row.count; i += 1) {
      const ratio = row.count === 1 ? 0 : (i / (row.count - 1)) * 2 - 1;
      const angleDeg = ratio * row.spreadDeg;
      const rad = (angleDeg * Math.PI) / 180;
      const x = cx + row.radius * Math.sin(rad);
      const y = cy + row.radius * Math.cos(rad);
      const total = 40;
      const delaySeconds = ((idx * 7) % total) * 0.3;

      seats.push({
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
        rotateDeg: Number((-angleDeg).toFixed(1)),
        isStaticHighlight: STATIC_HIGHLIGHT_INDEXES.has(idx),
        delaySeconds,
      });
      idx += 1;
    }
  }

  return seats;
}

const CURVED_SEATS = buildCurvedSeats();

/**
 * Purely decorative holographic ADMIT ONE ticket and compact curved seat map facing
 * a STAGE shape. Inline SVG + CSS only, aria-hidden, non-interactive, static when
 * prefers-reduced-motion is enabled.
 */
export function AuthShowcase() {
  return (
    <div aria-hidden="true" data-testid="auth-showcase" className="space-y-3">
      <HolographicTicket />

      <div className="space-y-1.5 rounded-xs border border-dashed border-line-strong px-3 py-2.5">
        <svg
          data-testid="auth-seat-map"
          viewBox="0 0 280 106"
          className="mx-auto block max-h-[104px] w-full"
          aria-hidden="true"
        >
          <path d="M 62 8 Q 140 24 218 8 L 206 28 Q 140 42 74 28 Z" fill="var(--color-ticket)" />
          <text
            x="140"
            y="27"
            textAnchor="middle"
            fill="var(--color-ink)"
            fontFamily="var(--font-mono)"
            fontSize="9"
            fontWeight="700"
            letterSpacing="3"
          >
            STAGE
          </text>

          {CURVED_SEATS.map((seat, index) => (
            <rect
              key={index}
              x={seat.x - 4}
              y={seat.y - 4}
              width="8"
              height="8"
              rx="1.5"
              transform={`rotate(${seat.rotateDeg} ${seat.x} ${seat.y})`}
              className={`auth-seat-rect ${seat.isStaticHighlight ? 'auth-seat-rect--static' : ''}`}
              style={{ animationDelay: `-${seat.delaySeconds.toFixed(2)}s` }}
            />
          ))}
        </svg>

        <p className="text-center font-mono text-[11px] text-paper/75">
          Sample seats. Pick yours after you sign in.
        </p>
      </div>
    </div>
  );
}
