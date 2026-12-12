import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth.api';
import { ApiError } from '../api/client';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';

vi.mock('../api/auth.api');

describe('LoginPage and RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('LoginPage validates fields inline, shows API error, and redirects back to requested path on success', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.loginApi)
      .mockRejectedValueOnce(new ApiError('Invalid email or password.', 401, 'INVALID_CREDENTIALS'))
      .mockResolvedValueOnce({
        token: 'jwt-123',
        user: { id: 'u1', name: 'Meet', email: 'meet@example.com', role: 'USER' },
      });

    render(
      <AuthProvider>
        <MemoryRouter
          initialEntries={[{ pathname: '/login', state: { from: { pathname: '/bookings' } } }]}
        >
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/bookings" element={<div>Bookings Destination</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email/i), 'meet@example.com');
    await user.type(screen.getByLabelText(/password/i), 'WrongPass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/password/i));
    await user.type(screen.getByLabelText(/password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Bookings Destination')).toBeInTheDocument();
    });
  });

  it('RegisterPage enforces password min 8 chars, shows duplicate email error, and redirects to /login on success', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.registerApi)
      .mockRejectedValueOnce(
        new ApiError('Email is already registered.', 409, 'EMAIL_ALREADY_REGISTERED'),
      )
      .mockResolvedValueOnce({
        user: { id: 'u2', name: 'Meet', email: 'new@example.com', role: 'USER' },
      });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/register']}>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    await user.type(screen.getByLabelText(/full name/i), 'Meet');
    await user.type(screen.getByLabelText(/email/i), 'new@example.com');
    await user.type(screen.getByLabelText(/password/i), 'short');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/password/i));
    await user.type(screen.getByLabelText(/password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Email is already registered.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });
  });
});
