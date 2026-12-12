import { formatDateTime } from './formatDateTime';
import { formatPrice } from './formatPrice';
import { getEventBookingStatus } from './eventStatus';

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

describe('formatPrice', () => {
  it('formats whole rupee minor units in INR without trailing decimals', () => {
    expect(normalizeWhitespace(formatPrice(150000))).toBe('₹1,500');
    expect(normalizeWhitespace(formatPrice(0))).toBe('₹0');
  });

  it('includes two decimals when paise are non-zero', () => {
    expect(normalizeWhitespace(formatPrice(89950))).toBe('₹899.50');
  });
});

describe('formatDateTime', () => {
  it('formats a UTC ISO-8601 timestamp into the Asia/Kolkata local representation', () => {
    const iso = '2026-12-25T13:30:00.000Z';
    const expected = new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));

    expect(formatDateTime(iso)).toBe(expected);
  });
});

describe('getEventBookingStatus', () => {
  const now = new Date('2026-12-20T10:00:00.000Z');

  it('returns Sold out disabled when seatsAvailable is 0', () => {
    expect(
      getEventBookingStatus(
        { seatsAvailable: 0, startsAt: '2026-12-25T10:00:00.000Z' },
        now,
      ),
    ).toEqual({ disabled: true, label: 'Sold out', reason: 'SOLD_OUT' });
  });

  it('returns Started disabled when startsAt is in the past or equal to now', () => {
    expect(
      getEventBookingStatus(
        { seatsAvailable: 10, startsAt: '2026-12-20T09:59:59.000Z' },
        now,
      ),
    ).toEqual({ disabled: true, label: 'Started', reason: 'STARTED' });

    expect(
      getEventBookingStatus(
        { seatsAvailable: 10, startsAt: '2026-12-20T10:00:00.000Z' },
        now,
      ),
    ).toEqual({ disabled: true, label: 'Started', reason: 'STARTED' });
  });

  it('returns Book enabled when seats remain and startsAt is in the future', () => {
    expect(
      getEventBookingStatus(
        { seatsAvailable: 5, startsAt: '2026-12-20T10:00:01.000Z' },
        now,
      ),
    ).toEqual({ disabled: false, label: 'Book', reason: 'AVAILABLE' });
  });
});
