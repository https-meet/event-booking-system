import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth.api';
import { AuthProvider, useAuth } from './AuthContext';

vi.mock('../api/auth.api');

function AuthConsumerProbe() {
  const { user, token, isAuthenticated, isAdmin, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth">{String(isAuthenticated)}</span>
      <span data-testid="admin">{String(isAdmin)}</span>
      <span data-testid="email">{user?.email ?? 'none'}</span>
      <span data-testid="token">{token ?? 'none'}</span>
      <button onClick={() => void login({ email: 'a@b.com', password: 'Password123' })}>
        Login
      </button>
      <button onClick={logout}>Logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('restores valid session from localStorage on mount', () => {
    localStorage.setItem('auth_token', 'stored-jwt');
    localStorage.setItem(
      'auth_user',
      JSON.stringify({ id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' }),
    );

    render(
      <AuthProvider>
        <AuthConsumerProbe />
      </AuthProvider>,
    );

    expect(screen.getByTestId('auth')).toHaveTextContent('true');
    expect(screen.getByTestId('admin')).toHaveTextContent('true');
    expect(screen.getByTestId('email')).toHaveTextContent('admin@example.com');
    expect(screen.getByTestId('token')).toHaveTextContent('stored-jwt');
  });

  it('persists token and user on login and clears them on logout', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.loginApi).mockResolvedValue({
      token: 'fresh-jwt',
      user: { id: 'u1', name: 'Meet', email: 'a@b.com', role: 'USER' },
    });

    render(
      <AuthProvider>
        <AuthConsumerProbe />
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(screen.getByTestId('auth')).toHaveTextContent('true');
    });
    expect(screen.getByTestId('admin')).toHaveTextContent('false');
    expect(localStorage.getItem('auth_token')).toBe('fresh-jwt');

    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(screen.getByTestId('auth')).toHaveTextContent('false');
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(localStorage.getItem('auth_user')).toBeNull();
  });
});
