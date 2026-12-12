import { describe, expect, it } from 'vitest';
import { buildEventSearchParams, EMPTY_EVENT_FILTER_DRAFT } from './filterParams';

describe('buildEventSearchParams', () => {
  it('omits empty fields so an empty draft produces {}', () => {
    expect(buildEventSearchParams(EMPTY_EVENT_FILTER_DRAFT)).toEqual({});
  });

  it('converts local YYYY-MM-DD day boundaries to full UTC ISO timestamps and rupees to paise', () => {
    const result = buildEventSearchParams({
      name: '  Arijit ',
      venue: ' Stadium ',
      category: 'CONCERT',
      dateFrom: '2026-12-25',
      dateTo: '2026-12-26',
      minPriceRupees: '500',
      maxPriceRupees: '1500.50',
    });

    const expectedFrom = new Date(2026, 11, 25, 0, 0, 0, 0).toISOString();
    const expectedTo = new Date(2026, 11, 26, 23, 59, 59, 999).toISOString();

    expect(result).toEqual({
      name: 'Arijit',
      venue: 'Stadium',
      category: 'CONCERT',
      dateFrom: expectedFrom,
      dateTo: expectedTo,
      minPrice: 50000,
      maxPrice: 150050,
    });
  });
});
