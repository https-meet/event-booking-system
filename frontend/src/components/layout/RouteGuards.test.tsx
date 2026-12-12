import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../../context/AuthContext';
import { AdminRoute } from './AdminRoute';
import { ProtectedRoute } from './ProtectedRoute';

function LoginLocationProbe() {
  const location = useLocation();
  const state = location.state as { from?: { pathname?: string } } | null;
  return <div>Login Page (from: {state?.from?.pathname ?? 'none'})</div>;
}

function HomeNoticeProbe() {
  const location = useLocation();
  const state = location.state as { notice?: string } | null;
  return <div>Home Page (notice: {state?.notice ?? 'none'})</div>;
}

function renderWithRoutes(initialPath: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={<LoginLocationProbe />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<HomeNoticeProbe />} />
            <Route path="/bookings" element={<div>Bookings Page</div>} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<div>Admin Panel</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('Route guards', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('redirects anonymous users to /login and preserves requested path in location state', () => {
    renderWithRoutes('/bookings');

    expect(screen.getByText('Login Page (from: /bookings)')).toBeInTheDocument();
  });

  it('allows authenticated USER to access protected routes but redirects from /admin to / with notice', () => {
    localStorage.setItem('auth_token', 'user-jwt');
    localStorage.setItem(
      'auth_user',
      JSON.stringify({ id: 'u1', name: 'Meet', email: 'u@example.com', role: 'USER' }),
    );

    renderWithRoutes('/admin');

    expect(screen.getByText('Home Page (notice: Admin access required.)')).toBeInTheDocument();
  });

  it('allows ADMIN users to access /admin', () => {
    localStorage.setItem('auth_token', 'admin-jwt');
    localStorage.setItem(
      'auth_user',
      JSON.stringify({ id: 'a1', name: 'Admin', email: 'a@example.com', role: 'ADMIN' }),
    );

    renderWithRoutes('/admin');

    expect(screen.getByText('Admin Panel')).toBeInTheDocument();
  });
});
