import { BRAND_NAME } from '../../config/brand';

interface SeatCoord {
  x: number;
  y: number;
  rotateDeg: number;
  isStaticHighlight: boolean;
  delaySeconds: number;
}

const SEAT_ROWS: ReadonlyArray<{ radius: number; count: number; spreadDeg: number }> = [
  { radius: 56, count: 7, spreadDeg: 34 },
  { radius: 74, count: 9, spreadDeg: 38 },
  { radius: 92, count: 11, spreadDeg: 42 },
  { radius: 110, count: 13, spreadDeg: 45 },
];

const STATIC_HIGHLIGHT_INDEXES = new Set([9, 10, 20, 21, 31]);

function buildCurvedSeats(): SeatCoord[] {
  const cx = 140;
  const cy = 8;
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

const BARCODE_BARS: ReadonlyArray<{ x: number; width: number }> = [
  { x: 2, width: 2 },
  { x: 6, width: 1 },
  { x: 9, width: 3 },
  { x: 14, width: 1 },
  { x: 17, width: 2 },
  { x: 21, width: 3 },
  { x: 26, width: 1 },
  { x: 29, width: 2 },
  { x: 33, width: 1 },
  { x: 36, width: 3 },
  { x: 41, width: 2 },
];

/**
 * Purely decorative Admit-one ticket with barcode and curved seat map facing a STAGE.
 * Inline SVG + CSS only, aria-hidden, non-interactive, and static under prefers-reduced-motion.
 */
export function AuthShowcase() {
  return (
    <div aria-hidden="true" data-testid="auth-showcase" className="space-y-3.5">
      <div className="auth-ticket-print flex items-stretch justify-between overflow-hidden rounded-xs border border-line-strong bg-paper/5">
        <div className="flex flex-1 flex-col justify-between px-3.5 py-2.5">
          <span className="font-mono text-[10px] tracking-widest text-ticket uppercase">
            {BRAND_NAME}
          </span>
          <span className="my-1 font-display text-xl leading-none font-bold tracking-wide text-paper uppercase">
            Admit one
          </span>
          <span className="font-mono text-[10px] tracking-wider text-paper/75 uppercase">
            Box office
          </span>
        </div>

        <div className="flex items-center border-l border-dashed border-line-strong bg-paper px-3 py-2">
          <svg
            data-testid="auth-ticket-barcode"
            width="44"
            height="44"
            viewBox="0 0 44 44"
            aria-hidden="true"
            className="block"
          >
            {BARCODE_BARS.map((bar) => (
              <rect
                key={bar.x}
                x={bar.x}
                y="2"
                width={bar.width}
                height="40"
                fill="var(--color-ink)"
              />
            ))}
          </svg>
        </div>
      </div>

      <div className="space-y-2 rounded-xs border border-dashed border-line-strong p-3">
        <svg
          data-testid="auth-seat-map"
          viewBox="0 0 280 132"
          className="block w-full"
          aria-hidden="true"
        >
          <path d="M 52 10 Q 140 30 228 10 L 214 34 Q 140 50 66 34 Z" fill="var(--color-ticket)" />
          <text
            x="140"
            y="34"
            textAnchor="middle"
            fill="var(--color-ink)"
            fontFamily="var(--font-mono)"
            fontSize="10"
            fontWeight="700"
            letterSpacing="3"
          >
            STAGE
          </text>

          {CURVED_SEATS.map((seat, index) => (
            <rect
              key={index}
              x={seat.x - 5}
              y={seat.y - 5}
              width="10"
              height="10"
              rx="2"
              transform={`rotate(${seat.rotateDeg} ${seat.x} ${seat.y})`}
              className={`auth-seat-rect ${seat.isStaticHighlight ? 'auth-seat-rect--static' : ''}`}
              style={{ animationDelay: `-${seat.delaySeconds.toFixed(2)}s` }}
            />
          ))}
        </svg>

        <p className="font-mono text-[11px] text-paper/75">
          Sample seats. Pick yours after you sign in.
        </p>
      </div>
    </div>
  );
}
