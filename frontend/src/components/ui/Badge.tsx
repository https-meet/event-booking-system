import { ReactNode } from 'react';
import { EventCategory } from '../../types/event';

type BadgeTone = 'violet' | 'blue' | 'green' | 'rose' | 'slate';

const TONE_CLASSES: Record<BadgeTone, string> = {
  violet: 'bg-violet-100 text-violet-800 border-violet-200',
  blue: 'bg-blue-100 text-blue-800 border-blue-200',
  green: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rose: 'bg-rose-100 text-rose-800 border-rose-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const CATEGORY_TONES: Record<EventCategory, BadgeTone> = {
  CONCERT: 'violet',
  CONFERENCE: 'blue',
  SPORTS: 'green',
  THEATRE: 'rose',
};

export function getCategoryTone(category: EventCategory): BadgeTone {
  return CATEGORY_TONES[category];
}

export function Badge({
  tone = 'slate',
  children,
}: {
  tone?: BadgeTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
