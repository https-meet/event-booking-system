const SEAT_COUNT = 50;
const STATIC_HIGHLIGHT_INDEXES = new Set([13, 14, 24, 25, 36]);

/**
 * Purely decorative box-office ticket and 10x5 seat map shown on desktop Auth panels.
 * Non-interactive, aria-hidden, CSS-only animations, and static under prefers-reduced-motion.
 */
export function AuthShowcase() {
  return (
    <div aria-hidden="true" data-testid="auth-showcase" className="space-y-4">
      <div className="auth-ticket-print rounded-xs border border-line-strong bg-paper/5 p-3">
        <div className="flex items-center justify-between border-b border-dashed border-line-strong pb-2 font-mono text-[11px] tracking-wider">
          <span className="text-paper/90">ADMIT ONE</span>
          <span className="text-ticket">BOX OFFICE</span>
        </div>
        <div className="mt-2.5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="block h-2.5 w-28 bg-paper/85" />
            <span className="block h-2 w-20 bg-line-strong" />
          </div>
          <span className="h-6 w-12 rounded-xs bg-ticket" />
        </div>
      </div>

      <div className="space-y-2 rounded-xs border border-dashed border-line-strong p-3">
        <div className="grid grid-cols-10 gap-1.5">
          {Array.from({ length: SEAT_COUNT }, (_, index) => {
            const isStaticHighlight = STATIC_HIGHLIGHT_INDEXES.has(index);
            const delaySeconds = ((index * 7) % SEAT_COUNT) * 0.24;

            return (
              <span
                key={index}
                className={`auth-seat-dot block h-3 w-full rounded-xs ${
                  isStaticHighlight ? 'auth-seat-dot--static' : ''
                }`}
                style={{ animationDelay: `-${delaySeconds.toFixed(2)}s` }}
              />
            );
          })}
        </div>
        <p className="font-mono text-[11px] text-paper/75">
          Sample seats. Pick yours after you sign in.
        </p>
      </div>
    </div>
  );
}
