import { ReactNode } from 'react';
import { BadgeTone, TONE_CLASSES, TONE_SWATCH_CLASSES } from './badgeTones';

/**
 * Rectangular Box Office tag component supporting category swatch squares and bordered status tags.
 */
export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  const swatch = TONE_SWATCH_CLASSES[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-xs px-2 py-0.5 text-[11px] font-semibold tracking-wider uppercase ${TONE_CLASSES[tone]}`}
    >
      {swatch && <span className={`inline-block h-2 w-2 shrink-0 ${swatch}`} aria-hidden="true" />}
      {children}
    </span>
  );
}
