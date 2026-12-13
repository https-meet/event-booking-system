import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authContext from '../../context/AuthContext';
import { BRAND_NAME } from '../../config/brand';
import { Footer } from './Footer';

function renderFooter(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Footer />
    </MemoryRouter>,
  );
}

describe('Footer link visibility', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('shows only brand and copyright on /login and /register', () => {
    vi.spyOn(authContext, 'useAuth').mockReturnValue({
      user: null,
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    const { rerender } = renderFooter('/login');
    expect(screen.getByText(BRAND_NAME)).toBeInTheDocument();
    expect(screen.queryAllByRole('link')).toHaveLength(0);

    rerender(
      <MemoryRouter initialEntries={['/register']}>
        <Footer />
      </MemoryRouter>,
    );
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('shows Events and My Bookings for logged-in users, and Admin only for admins', () => {
    vi.spyOn(authContext, 'useAuth').mockReturnValue({
      user: { id: 'u1', name: 'Meet', email: 'meet@example.com', role: 'USER' },
      token: 'tok',
      isAuthenticated: true,
      isAdmin: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    const { rerender } = renderFooter('/');
    expect(screen.getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'My Bookings' })).toHaveAttribute('href', '/bookings');
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();

    vi.spyOn(authContext, 'useAuth').mockReturnValue({
      user: { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' },
      token: 'tok',
      isAuthenticated: true,
      isAdmin: true,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    rerender(
      <MemoryRouter initialEntries={['/']}>
        <Footer />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin');
  });

  it('shows Login and Register for anonymous visitors on non-auth routes', () => {
    vi.spyOn(authContext, 'useAuth').mockReturnValue({
      user: null,
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    renderFooter('/missing');
    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/register');
    expect(screen.queryByRole('link', { name: 'Events' })).not.toBeInTheDocument();
  });
});
