import { EventCategory } from '../../types/event';

export type BadgeTone =
  | 'concert'
  | 'conference'
  | 'sports'
  | 'theatre'
  | 'success'
  | 'muted'
  | 'danger'
  | 'neutral';

export const TONE_CLASSES: Record<BadgeTone, string> = {
  concert: 'border border-line bg-surface text-ink',
  conference: 'border border-line bg-surface text-ink',
  sports: 'border border-line bg-surface text-ink',
  theatre: 'border border-line bg-surface text-ink',
  success: 'border border-success bg-surface text-success',
  muted: 'border border-dashed border-ink-3 bg-surface text-ink-3',
  danger: 'border border-danger bg-surface text-danger',
  neutral: 'border border-line bg-surface text-ink-2',
};

export const TONE_SWATCH_CLASSES: Partial<Record<BadgeTone, string>> = {
  concert: 'bg-concert',
  conference: 'bg-conference',
  sports: 'bg-sports',
  theatre: 'bg-theatre',
};

const CATEGORY_TONES: Record<EventCategory, BadgeTone> = {
  CONCERT: 'concert',
  CONFERENCE: 'conference',
  SPORTS: 'sports',
  THEATRE: 'theatre',
};

export function getCategoryTone(category: EventCategory): BadgeTone {
  return CATEGORY_TONES[category];
}

export function getCategoryAccentClass(category: EventCategory): string {
  switch (category) {
    case 'CONCERT':
      return 'bg-concert';
    case 'CONFERENCE':
      return 'bg-conference';
    case 'SPORTS':
      return 'bg-sports';
    case 'THEATRE':
      return 'bg-theatre';
  }
}
