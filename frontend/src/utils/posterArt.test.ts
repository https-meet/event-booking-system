import { describe, expect, it } from 'vitest';
import { posterArt } from './posterArt';

describe('posterArt', () => {
  it('returns identical deterministic SVG parameters for identical event code and category', () => {
    const first = posterArt('CONC-001', 'CONCERT');
    const second = posterArt('CONC-001', 'CONCERT');
    const trimmed = posterArt(' conc-001 ', 'CONCERT');

    expect(first).toEqual(second);
    expect(trimmed).toEqual(first);
    expect(first.accentVar).toBe('var(--color-concert)');
    expect(first.monogram).toBe('CONC-001');
  });

  it('produces different SVG parameters for different event codes and maps categories to token vars', () => {
    const a = posterArt('CONC-001', 'CONCERT');
    const b = posterArt('CONF-042', 'CONFERENCE');
    const c = posterArt('SPRT-777', 'SPORTS');
    const d = posterArt('THTR-909', 'THEATRE');

    expect(b.accentVar).toBe('var(--color-conference)');
    expect(c.accentVar).toBe('var(--color-sports)');
    expect(d.accentVar).toBe('var(--color-theatre)');

    expect(a).not.toEqual(b);
    expect(a.spacing).toBeGreaterThanOrEqual(14);
    expect(a.spacing).toBeLessThanOrEqual(40);
    expect([a.pattern, b.pattern, c.pattern, d.pattern].some((p) => p !== a.pattern)).toBe(true);
  });
});
