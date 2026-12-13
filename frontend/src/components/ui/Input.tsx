import { InputHTMLAttributes, ReactNode, useId } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  endAdornment?: ReactNode;
}

export function Input({ label, error, endAdornment, id, className = '', ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const isDateInput = props.type === 'date';
  const isEmptyDate = isDateInput && !props.value;

  const heightClass = /\bh-\S+/.test(className) ? '' : 'h-10';

  const inputElement = (
    <input
      id={inputId}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? errorId : undefined}
      className={`${heightClass} w-full rounded-xs border bg-surface px-3 text-sm text-ink transition-colors duration-150 placeholder:text-ink-3 focus:outline-none ${
        endAdornment ? 'pr-11' : ''
      } ${
        error ? 'border-danger focus:border-danger' : 'border-line-strong focus:border-ink'
      } ${className}`}
      {...props}
    />
  );

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-[11px] font-semibold tracking-wider whitespace-nowrap text-ink-2 uppercase"
      >
        {label}
      </label>
      {isDateInput ? (
        <div className="date-input-wrap relative" data-empty={isEmptyDate ? 'true' : 'false'}>
          {inputElement}
          <span
            aria-hidden="true"
            className="date-input-hint pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-ink-3"
          >
            Select date
          </span>
          {endAdornment && (
            <div className="absolute inset-y-0 right-1 flex items-center">{endAdornment}</div>
          )}
        </div>
      ) : endAdornment ? (
        <div className="relative">
          {inputElement}
          <div className="absolute inset-y-0 right-1 flex items-center">{endAdornment}</div>
        </div>
      ) : (
        inputElement
      )}
      {error && (
        <p id={errorId} role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
