import { Link } from 'react-router-dom';
import { BRAND_NAME } from '../../config/brand';

export function Footer() {
  return (
    <footer className="border-t border-line bg-paper py-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-sm text-ink-2 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <span className="font-display text-lg font-bold tracking-wide text-ink uppercase">
            {BRAND_NAME}
          </span>
          <span className="font-mono text-xs text-ink-3">© 2026</span>
        </div>
        <nav aria-label="Footer navigation" className="flex items-center gap-5">
          <Link
            to="/"
            className="text-sm text-ink-2 transition-colors duration-150 hover:text-ink hover:underline"
          >
            Events
          </Link>
          <Link
            to="/bookings"
            className="text-sm text-ink-2 transition-colors duration-150 hover:text-ink hover:underline"
          >
            My Bookings
          </Link>
        </nav>
      </div>
    </footer>
  );
}
