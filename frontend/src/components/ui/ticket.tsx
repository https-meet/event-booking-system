import { ReactNode } from 'react';
import { EventCategory } from '../../types/event';
import { FormattedDateParts } from '../../utils/formatDateTime';
import { getCategoryAccentClass } from './badgeTones';

export type TicketStamp = 'SOLD_OUT' | 'STARTED' | null;

export interface TicketProps {
  category: EventCategory;
  dateParts: FormattedDateParts;
  muted?: boolean;
  dashed?: boolean;
  stamp?: TicketStamp;
  children: ReactNode;
  aside?: ReactNode;
  testId?: string;
}

/**
 * Printed box-office ticket container with a colored date stub, dashed vertical
 * perforation, top/bottom semicircle paper notches (isolated rounded-full), and
 * optional decorative CSS stamp.
 */
export function Ticket({
  category,
  dateParts,
  muted = false,
  dashed = false,
  stamp = null,
  children,
  aside,
  testId,
}: TicketProps) {
  const stubBgClass = muted ? 'bg-ink-3' : getCategoryAccentClass(category);
  const outerBorderClass = dashed
    ? 'border-dashed border-ink-3'
    : 'border-line hover:border-ink transition-colors duration-150';

  return (
    <article
      data-testid={testId}
      className={`relative flex overflow-hidden rounded-xs border bg-surface shadow-[0_1px_0_rgba(22,24,29,0.06)] ${outerBorderClass}`}
    >
      {/* Left date stub */}
      <div
        aria-hidden="true"
        className={`flex w-[72px] shrink-0 flex-col justify-between p-3 text-white sm:w-[88px] sm:p-3.5 ${stubBgClass}`}
      >
        <div>
          <span className="block font-mono text-[11px] font-medium tracking-wider uppercase opacity-90">
            {dateParts.weekday}
          </span>
          <span className="mt-1 block font-display text-[44px] leading-none font-bold tabular-nums">
            {dateParts.day}
          </span>
          <span className="mt-0.5 block font-mono text-[11px] font-medium tracking-wider uppercase opacity-90">
            {dateParts.month}
          </span>
        </div>
        <span className="mt-4 block font-mono text-[11px] leading-tight tabular-nums opacity-95">
          {dateParts.time}
        </span>
      </div>

      {/* Perforation seam + semicircle notches */}
      <div
        aria-hidden="true"
        className="relative w-0 shrink-0 border-l border-dashed border-line-strong"
      >
        <span className="absolute -top-2 -left-2 h-4 w-4 rounded-full border border-line bg-paper" />
        <span className="absolute -bottom-2 -left-2 h-4 w-4 rounded-full border border-line bg-paper" />
      </div>

      {/* Main ticket body */}
      <div className="relative flex min-w-0 flex-1 flex-col justify-between p-4 sm:flex-row sm:items-stretch sm:gap-4 sm:p-5">
        <div
          className={`flex min-w-0 flex-1 flex-col justify-between ${muted ? 'opacity-70' : ''}`}
        >
          {children}
        </div>

        {aside && (
          <div className="mt-4 flex shrink-0 flex-col justify-between border-t border-dashed border-line-strong pt-3 sm:mt-0 sm:w-44 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
            {aside}
          </div>
        )}

        {stamp === 'SOLD_OUT' && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 -rotate-6 rounded-xs border-2 border-danger px-2 py-0.5 font-display text-xs font-bold tracking-widest text-danger uppercase after:content-['SOLD_OUT']"
          />
        )}
        {stamp === 'STARTED' && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 -rotate-6 rounded-xs border-2 border-ink-3 px-2 py-0.5 font-display text-xs font-bold tracking-widest text-ink-3 uppercase after:content-['STARTED']"
          />
        )}
      </div>
    </article>
  );
}

/**
 * Horizontal perforated tear line with side semicircle paper notches, keeping
 * rounded-full notch styling isolated inside ticket.tsx per design rules.
 */
export function TicketPerforation({ notchBgClass = 'bg-paper' }: { notchBgClass?: string }) {
  return (
    <div
      aria-hidden="true"
      className="relative h-0 w-full border-t border-dashed border-line-strong"
    >
      <span
        className={`absolute -top-2 -left-2 h-4 w-4 rounded-full border border-line ${notchBgClass}`}
      />
      <span
        className={`absolute -top-2 -right-2 h-4 w-4 rounded-full border border-line ${notchBgClass}`}
      />
    </div>
  );
}
