import { EventCategory } from '../types/event';

export type PosterPattern = 'stripes' | 'grid' | 'blocks' | 'rings';

export interface PosterArtSpec {
  pattern: PosterPattern;
  rotationDeg: number;
  spacing: number;
  accentVar: string;
  monogram: string;
}

const PATTERNS: readonly PosterPattern[] = ['stripes', 'grid', 'blocks', 'rings'];
const ROTATIONS = [0, 15, -15, 30, -30, 45] as const;
const SPACINGS = [16, 20, 24, 28, 32, 36] as const;

const CATEGORY_ACCENT_VARS: Record<EventCategory, string> = {
  CONCERT: 'var(--color-concert)',
  CONFERENCE: 'var(--color-conference)',
  SPORTS: 'var(--color-sports)',
  THEATRE: 'var(--color-theatre)',
};

function hashEventCode(normalizedCode: string): number {
  let hash = 2166136261;
  for (let i = 0; i < normalizedCode.length; i += 1) {
    hash ^= normalizedCode.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Generates deterministic flat-SVG geometry parameters seeded from an event's code and category.
 */
export function posterArt(code: string, category: EventCategory): PosterArtSpec {
  const normalizedCode = code.trim().toUpperCase();
  const seed = hashEventCode(normalizedCode);

  return {
    pattern: PATTERNS[seed % PATTERNS.length],
    rotationDeg: ROTATIONS[(seed >>> 4) % ROTATIONS.length],
    spacing: SPACINGS[(seed >>> 8) % SPACINGS.length],
    accentVar: CATEGORY_ACCENT_VARS[category],
    monogram: normalizedCode.slice(0, 10) || category,
  };
}
