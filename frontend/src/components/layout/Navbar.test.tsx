import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../../context/AuthContext';
import { Navbar } from './Navbar';

function renderNavbar() {
  return render(
    <AuthProvider>
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('Navbar link visibility', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows Login and Register for anonymous visitors and hides My Bookings and Admin', () => {
    renderNavbar();

    expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Register' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'My Bookings' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('shows My Bookings for regular USER accounts but hides the Admin link', () => {
    localStorage.setItem('auth_token', 'user-token');
    localStorage.setItem(
      'auth_user',
      JSON.stringify({ id: 'u1', name: 'Meet', email: 'meet@example.com', role: 'USER' }),
    );

    renderNavbar();

    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Bookings' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('shows both My Bookings and Admin links for ADMIN accounts', () => {
    localStorage.setItem('auth_token', 'admin-token');
    localStorage.setItem(
      'auth_user',
      JSON.stringify({ id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' }),
    );

    renderNavbar();

    expect(screen.getByRole('link', { name: 'My Bookings' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument();
  });
});
