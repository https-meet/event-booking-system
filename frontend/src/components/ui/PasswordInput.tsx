import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input, InputProps } from './Input';

export type PasswordInputProps = Omit<InputProps, 'type' | 'endAdornment'>;

/**
 * Accessible password field with a square show/hide button that avoids aria-label
 * collisions with /password/i label queries.
 */
export function PasswordInput({ id, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <Input
      id={inputId}
      type={visible ? 'text' : 'password'}
      endAdornment={
        <button
          type="button"
          aria-pressed={visible}
          aria-controls={inputId}
          onClick={() => setVisible((prev) => !prev)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xs text-ink-2 transition-colors duration-150 hover:bg-paper hover:text-ink"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="sr-only">{visible ? 'Hide password' : 'Show password'}</span>
        </button>
      }
      {...props}
    />
  );
}
