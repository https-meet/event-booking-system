import { User } from '../../types/user';

export interface FooterLinkItem {
  to: string;
  label: string;
}

const AUTH_ROUTES = new Set(['/login', '/register']);

/**
 * Computes Footer navigation links:
 * - none on /login and /register (brand and copyright only)
 * - Events + My Bookings (+ Admin for admins) when signed in
 * - Login + Register for anonymous visitors on other routes
 */
export function getFooterLinks(pathname: string, user: User | null): FooterLinkItem[] {
  if (AUTH_ROUTES.has(pathname)) {
    return [];
  }

  if (user) {
    const links: FooterLinkItem[] = [
      { to: '/', label: 'Events' },
      { to: '/bookings', label: 'My Bookings' },
    ];
    if (user.role === 'ADMIN') {
      links.push({ to: '/admin', label: 'Admin' });
    }
    return links;
  }

  return [
    { to: '/login', label: 'Login' },
    { to: '/register', label: 'Register' },
  ];
}
