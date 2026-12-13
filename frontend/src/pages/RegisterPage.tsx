import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { ApiError } from '../api/client';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { PasswordInput } from '../components/ui/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { evaluatePasswordRules, getRegisterPasswordError } from '../utils/password';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordRules = evaluatePasswordRules(password);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setApiError(null);

    const nextErrors: { name?: string; email?: string; password?: string } = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || trimmedName.length > 80) {
      nextErrors.name = 'Full name must be between 1 and 80 characters.';
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    const passwordError = getRegisterPasswordError(password);
    if (passwordError) {
      nextErrors.password = passwordError;
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const created = await register({ name: trimmedName, email: trimmedEmail, password });
      navigate('/login', { replace: true, state: { registeredEmail: created.email } });
    } catch (err) {
      setApiError(err instanceof ApiError ? err.message : 'Unable to register right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Create account" subtitle="It takes a minute. You can book right after.">
      {apiError && (
        <div
          role="alert"
          className="mb-4 rounded-xs border border-line border-l-4 border-l-danger bg-surface px-3 py-2 text-sm font-medium text-danger"
        >
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <Input
          label="Full name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldErrors.name}
          placeholder="Meet Chauhan"
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          placeholder="you@example.com"
        />
        <div className="space-y-1.5">
          <PasswordInput
            label="Password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
          />
          <ul className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 text-xs">
            {passwordRules.map((rule) => (
              <li
                key={rule.id}
                data-testid={`pw-rule-${rule.id}`}
                data-met={rule.met ? 'true' : 'false'}
                className={`flex items-center gap-1.5 ${
                  rule.met ? 'font-medium text-success' : 'text-ink-2'
                }`}
              >
                {rule.met ? (
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <svg
                    width="6"
                    height="6"
                    viewBox="0 0 6 6"
                    aria-hidden="true"
                    className="mx-1 shrink-0"
                  >
                    <circle cx="3" cy="3" r="2.2" fill="currentColor" />
                  </svg>
                )}
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
        </div>
        <Button type="submit" loading={submitting} className="w-full">
          Create account
        </Button>
      </form>

      <p className="mt-4 text-sm text-ink-2">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-ink underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
