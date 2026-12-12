import { describe, expect, it } from 'vitest';
import {
  buildEventSearchParams,
  EMPTY_EVENT_FILTER_DRAFT,
  validateEventFilters,
} from './filterParams';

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

describe('validateEventFilters', () => {
  it('rejects malformed and non-calendar dates without calling toISOString on an invalid Date', () => {
    const result = validateEventFilters({
      ...EMPTY_EVENT_FILTER_DRAFT,
      dateFrom: '2026-13-45',
      dateTo: '2026-02-30',
    });

    expect(result.isValid).toBe(false);
    expect(result.errors.dateFrom).toMatch(/valid date/i);
    expect(result.errors.dateTo).toMatch(/valid date/i);
    expect(result.params.dateFrom).toBeUndefined();
    expect(result.params.dateTo).toBeUndefined();

    const incomplete = validateEventFilters({
      ...EMPTY_EVENT_FILTER_DRAFT,
      dateFrom: 'abc',
      dateTo: '2026-12',
    });
    expect(incomplete.isValid).toBe(false);
    expect(incomplete.errors.dateFrom).toMatch(/valid date/i);
    expect(incomplete.errors.dateTo).toMatch(/valid date/i);
  });

  it('rejects dateFrom later than dateTo with an error on dateTo', () => {
    const result = validateEventFilters({
      ...EMPTY_EVENT_FILTER_DRAFT,
      dateFrom: '2026-12-30',
      dateTo: '2026-12-20',
    });

    expect(result.isValid).toBe(false);
    expect(result.errors.dateTo).toMatch(/after/i);
  });

  it('rejects negative, non-numeric, >2 decimal prices and minPrice greater than maxPrice', () => {
    const badPrices = validateEventFilters({
      ...EMPTY_EVENT_FILTER_DRAFT,
      minPriceRupees: '-50',
      maxPriceRupees: 'abc',
    });

    expect(badPrices.isValid).toBe(false);
    expect(badPrices.errors.minPriceRupees).toBeTruthy();
    expect(badPrices.errors.maxPriceRupees).toBeTruthy();

    const rangeBad = validateEventFilters({
      ...EMPTY_EVENT_FILTER_DRAFT,
      minPriceRupees: '1000',
      maxPriceRupees: '500',
    });

    expect(rangeBad.isValid).toBe(false);
    expect(rangeBad.errors.maxPriceRupees).toMatch(/less than|greater/i);
  });

  it('rejects prices above MAX_PRICE_MINOR (INR 10,00,000) and allows exact boundary', () => {
    const overLimit = validateEventFilters({
      ...EMPTY_EVENT_FILTER_DRAFT,
      minPriceRupees: '1000001',
      maxPriceRupees: '1000000.01',
    });

    expect(overLimit.isValid).toBe(false);
    expect(overLimit.errors.minPriceRupees).toMatch(/10,00,000/);
    expect(overLimit.errors.maxPriceRupees).toMatch(/10,00,000/);

    const atLimit = validateEventFilters({
      ...EMPTY_EVENT_FILTER_DRAFT,
      maxPriceRupees: '1000000',
    });
    expect(atLimit.isValid).toBe(true);
    expect(atLimit.params.maxPrice).toBe(100_000_000);
  });
});
