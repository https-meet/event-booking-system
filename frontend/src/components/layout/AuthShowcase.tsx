import { BRAND_NAME } from '../../config/brand';
import { TicketPerforation } from '../ui/ticket';

const BARCODE_BARS = [
  { x: 0, w: 3 },
  { x: 6, w: 2 },
  { x: 11, w: 4 },
  { x: 18, w: 2 },
  { x: 23, w: 3 },
  { x: 29, w: 2 },
  { x: 34, w: 4 },
  { x: 41, w: 2 },
  { x: 47, w: 3 },
  { x: 53, w: 2 },
  { x: 58, w: 4 },
  { x: 65, w: 2 },
  { x: 70, w: 3 },
  { x: 76, w: 2 },
  { x: 81, w: 4 },
  { x: 88, w: 2 },
  { x: 93, w: 3 },
  { x: 99, w: 4 },
];

/**
 * Decorative box-office ticket pass rendered on the desktop Auth panel using
 * our shared TicketPerforation seam, ticket yellow stub, BRAND_NAME, and SVG barcode.
 */
export function AuthShowcase() {
  return (
    <div
      aria-hidden="true"
      data-testid="auth-showcase"
      className="flex items-center justify-center select-none"
    >
      <div className="w-[184px] overflow-hidden rounded-xs border border-line-strong bg-surface text-ink">
        <div className="bg-ticket px-4 py-3 text-center">
          <span className="font-display text-2xl leading-none font-bold tracking-wider uppercase">
            ADMIT ONE
          </span>
        </div>

        <TicketPerforation notchBgClass="bg-ink" />

        <div className="px-4 py-5 text-center">
          <span className="block font-display text-2xl leading-none font-bold tracking-wide text-ink uppercase">
            {BRAND_NAME}
          </span>

          <div data-testid="auth-ticket-barcode" className="mt-5 flex justify-center text-ink">
            <svg width="104" height="28" viewBox="0 0 104 28" aria-hidden="true">
              {BARCODE_BARS.map((bar) => (
                <rect key={bar.x} x={bar.x} y={0} width={bar.w} height={28} fill="currentColor" />
              ))}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
