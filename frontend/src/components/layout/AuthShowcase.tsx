import { HolographicTicket } from './HolographicTicket';

/**
 * Purely decorative holographic ADMIT ONE ticket showcased on the desktop Auth panel.
 * aria-hidden, non-interactive, and static when prefers-reduced-motion is enabled.
 */
export function AuthShowcase() {
  return (
    <div
      aria-hidden="true"
      data-testid="auth-showcase"
      className="flex items-center justify-center"
    >
      <HolographicTicket />
    </div>
  );
}
