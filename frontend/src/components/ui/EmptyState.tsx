import { ReactNode } from 'react';

function TornTicketMark() {
  return (
    <svg
      width="44"
      height="24"
      viewBox="0 0 44 24"
      fill="none"
      className="mb-3 text-ink-3"
      aria-hidden="true"
    >
      <path
        d="M2 4H30V9.5C28.5 9.5 27.5 10.6 27.5 12C27.5 13.4 28.5 14.5 30 14.5V20H2V14.5C3.5 14.5 4.5 13.4 4.5 12C4.5 10.6 3.5 9.5 2 9.5V4Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M12 5V19" stroke="currentColor" strokeWidth="1.25" strokeDasharray="2 2" />
      <path
        d="M34 6L41 8L39.5 13L42 18L35 19"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeDasharray="2 2"
      />
    </svg>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xs border border-dashed border-line-strong bg-surface p-6 text-left sm:p-8">
      <TornTicketMark />
      <h3 className="font-display text-2xl font-bold tracking-wide text-ink uppercase">{title}</h3>
      <p className="mt-1.5 max-w-lg text-sm text-ink-2">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
