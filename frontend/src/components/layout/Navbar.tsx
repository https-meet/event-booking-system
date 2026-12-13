import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BRAND_NAME } from '../../config/brand';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';

function TicketMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      className="shrink-0"
      aria-hidden="true"
    >
      <path
        d="M1 3H19V8C17.8 8 17 8.9 17 10C17 11.1 17.8 12 19 12V17H1V12C2.2 12 3 11.1 3 10C3 8.9 2.2 8 1 8V3Z"
        className="fill-ticket stroke-ink"
        strokeWidth="1.25"
      />
      <path d="M6.5 4V16" className="stroke-ink" strokeWidth="1.25" strokeDasharray="2 2" />
    </svg>
  );
}

function getInitials(name?: string): string {
  const trimmed = name?.trim() ?? '';
  if (!trimmed) return 'U';
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    setMenuOpen(false);
    navigate('/login');
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center border-b-2 py-1 text-sm font-medium no-underline transition-colors duration-150 hover:no-underline visited:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
      isActive ? 'border-ink text-ink' : 'border-transparent text-ink-2 hover:text-ink'
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `block border-b py-3 text-sm font-medium no-underline transition-colors duration-150 hover:no-underline visited:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
      isActive ? 'border-b-2 border-ink text-ink' : 'border-line text-ink-2 hover:text-ink'
    }`;

  return (
    <header className="border-b border-line bg-paper">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 font-display text-[22px] font-bold tracking-wide text-ink uppercase no-underline transition-colors duration-150 hover:text-ink-2 hover:no-underline visited:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <TicketMark />
          <span>{BRAND_NAME}</span>
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          {isAuthenticated ? (
            <>
              <NavLink to="/" end className={navLinkClass}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              )}
              <div className="ml-2 flex items-center gap-2.5 border-l border-line pl-4">
                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-xs bg-ink font-mono text-xs font-medium text-paper"
                >
                  {getInitials(user?.name)}
                </span>
                <span className="text-sm font-medium text-ink">{user?.name}</span>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  Logout
                </Button>
              </div>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navLinkClass}>
                Login
              </NavLink>
              <NavLink to="/register" className={navLinkClass}>
                Register
              </NavLink>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xs border border-line-strong text-ink transition-colors duration-150 hover:border-ink md:hidden"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </nav>

      {menuOpen && (
        <div className="border-t border-line bg-paper px-4 pb-3 md:hidden">
          {isAuthenticated ? (
            <>
              <NavLink to="/" end className={mobileLinkClass} onClick={() => setMenuOpen(false)}>
                Events
              </NavLink>
              <NavLink
                to="/bookings"
                className={mobileLinkClass}
                onClick={() => setMenuOpen(false)}
              >
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={mobileLinkClass} onClick={() => setMenuOpen(false)}>
                  Admin
                </NavLink>
              )}
              <div className="flex items-center justify-between pt-3">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-xs bg-ink font-mono text-xs font-medium text-paper"
                  >
                    {getInitials(user?.name)}
                  </span>
                  <span className="text-xs font-medium text-ink-2">{user?.email}</span>
                </div>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  Logout
                </Button>
              </div>
            </>
          ) : (
            <>
              <NavLink to="/login" className={mobileLinkClass} onClick={() => setMenuOpen(false)}>
                Login
              </NavLink>
              <NavLink
                to="/register"
                className={mobileLinkClass}
                onClick={() => setMenuOpen(false)}
              >
                Register
              </NavLink>
            </>
          )}
        </div>
      )}
    </header>
  );
}
