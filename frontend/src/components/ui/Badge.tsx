import { ReactNode } from 'react';
import { BadgeTone, TONE_CLASSES } from './badgeTones';

export function Badge({ tone = 'slate', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
