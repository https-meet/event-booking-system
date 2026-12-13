import { AuthUser } from '../../types/user';

export interface FooterLinkItem {
  to: string;
  label: string;
}

/**
 * Computes Footer navigation links from the current path and authenticated user.
 * Stub implementation to drive strict TDD.
 */
export function getFooterLinks(_pathname: string, _user: AuthUser | null): FooterLinkItem[] {
  return [];
}
