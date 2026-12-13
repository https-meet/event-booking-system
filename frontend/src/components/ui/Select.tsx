import { SelectHTMLAttributes, useId } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
}

export function Select({ label, options, id, className = '', ...props }: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const heightClass = /\bh-\S+/.test(className) ? '' : 'h-10';

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={selectId}
        className="block text-[11px] font-semibold tracking-wider whitespace-nowrap text-ink-2 uppercase"
      >
        {label}
      </label>
      <select
        id={selectId}
        className={`${heightClass} w-full rounded-xs border border-line-strong bg-surface pr-7 pl-2.5 text-sm text-ink transition-colors duration-150 focus:border-ink focus:outline-none ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
