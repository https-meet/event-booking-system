import { EventCategory } from '../types/event';

export type PosterPattern = 'stripes' | 'grid' | 'blocks' | 'rings';

export interface PosterArtSpec {
  pattern: PosterPattern;
  rotationDeg: number;
  spacing: number;
  accentVar: string;
  monogram: string;
}

/**
 * Generates deterministic flat-SVG parameters seeded from the event code and category.
 * Stub implementation to drive strict TDD.
 */
export function posterArt(_code: string, _category: EventCategory): PosterArtSpec {
  return {
    pattern: 'stripes',
    rotationDeg: 0,
    spacing: 20,
    accentVar: 'var(--color-ink)',
    monogram: '',
  };
}
