import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PasswordInput } from './PasswordInput';

describe('PasswordInput', () => {
  it('toggles visibility between password and text without breaking single-element label queries or value', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());

    render(
      <form onSubmit={onSubmit}>
        <PasswordInput label="Password" placeholder="Enter password" />
      </form>,
    );

    const input = screen.getByLabelText(/password/i);
    expect(input).toHaveAttribute('type', 'password');

    await user.type(input, 'MySecret123');
    expect(input).toHaveValue('MySecret123');

    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(toggle).toHaveAttribute('aria-controls', input.id);

    await user.click(toggle);
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('MySecret123');
    expect(onSubmit).not.toHaveBeenCalled();

    const hideToggle = screen.getByRole('button', { name: 'Hide password' });
    expect(hideToggle).toHaveAttribute('aria-pressed', 'true');

    await user.click(hideToggle);
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveValue('MySecret123');
  });

  it('propagates error announcements via aria-invalid, aria-describedby, and role="alert"', () => {
    render(<PasswordInput label="Password" error="Password must be at least 8 characters." />);

    const input = screen.getByLabelText(/password/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby');
    expect(screen.getByRole('alert')).toHaveTextContent('Password must be at least 8 characters.');
  });
});
