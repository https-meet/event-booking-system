import { NextFunction, Request, Response } from 'express';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../../src/modules/events/events.schemas';
import { ValidationError } from '../../src/shared/errors/AppError';
import { MAX_PRICE_MINOR, MAX_SEATS } from '../../src/shared/limits';
import { validatePosterImageUrl } from '../../src/shared/poster-url';
import { getValidatedQuery, validateQuery } from '../../src/shared/middleware/validate';

describe('Events schemas and validateQuery middleware', () => {
  it('createEventSchema normalizes code to uppercase, trims strings, and normalizes lowercase category', () => {
    const parsed = createEventSchema.parse({
      code: '  conc-001 ',
      name: '  Arijit Live  ',
      venue: '  Ahmedabad Stadium ',
      category: 'concert',
      startsAt: '2026-12-25T13:30:00.000Z',
      priceMinor: 150000,
      totalSeats: 500,
    });

    expect(parsed).toEqual({
      code: 'CONC-001',
      name: 'Arijit Live',
      venue: 'Ahmedabad Stadium',
      category: 'CONCERT',
      startsAt: new Date('2026-12-25T13:30:00.000Z'),
      priceMinor: 150000,
      totalSeats: 500,
    });
  });

  it('createEventSchema rejects invalid category, negative price, non-integer/zero totalSeats, and unknown fields', () => {
    expect(() =>
      createEventSchema.parse({
        code: 'E-1',
        name: 'Show',
        venue: 'Hall',
        category: 'FESTIVAL',
        startsAt: '2026-12-25T13:30:00.000Z',
        priceMinor: 100,
        totalSeats: 10,
      }),
    ).toThrow();

    expect(() =>
      createEventSchema.parse({
        code: 'E-1',
        name: 'Show',
        venue: 'Hall',
        category: 'CONCERT',
        startsAt: '2026-12-25T13:30:00.000Z',
        priceMinor: -1,
        totalSeats: 10,
      }),
    ).toThrow();

    expect(() =>
      createEventSchema.parse({
        code: 'E-1',
        name: 'Show',
        venue: 'Hall',
        category: 'CONCERT',
        startsAt: '2026-12-25T13:30:00.000Z',
        priceMinor: 100,
        totalSeats: 0,
      }),
    ).toThrow();
  });

  it('updateEventSchema rejects empty body and seat fields (totalSeats, seatsAvailable)', () => {
    expect(() => updateEventSchema.parse({})).toThrow();
    expect(() => updateEventSchema.parse({ totalSeats: 50 })).toThrow();
    expect(() => updateEventSchema.parse({ seatsAvailable: 50 })).toThrow();
  });

  it('addSeatsSchema accepts positive integer and rejects 0, negatives, and decimals', () => {
    expect(addSeatsSchema.parse({ seats: 25 })).toEqual({ seats: 25 });
    expect(() => addSeatsSchema.parse({ seats: 0 })).toThrow();
    expect(() => addSeatsSchema.parse({ seats: -5 })).toThrow();
    expect(() => addSeatsSchema.parse({ seats: 1.5 })).toThrow();
  });

  it('searchEventsQuerySchema parses UTC date-only bounds and rejects invalid ranges/params', () => {
    const parsed = searchEventsQuerySchema.parse({
      category: 'sports',
      dateFrom: '2026-12-20',
      dateTo: '2026-12-25',
      minPrice: '500',
      maxPrice: '2000',
    });

    expect(parsed).toEqual({
      category: 'SPORTS',
      dateFrom: new Date('2026-12-20T00:00:00.000Z'),
      dateTo: new Date('2026-12-25T23:59:59.999Z'),
      minPrice: 500,
      maxPrice: 2000,
    });

    expect(() =>
      searchEventsQuerySchema.parse({ dateFrom: '2026-12-26', dateTo: '2026-12-20' }),
    ).toThrow();
    expect(() => searchEventsQuerySchema.parse({ minPrice: '2000', maxPrice: '500' })).toThrow();
    expect(() => searchEventsQuerySchema.parse({ category: 'bad' })).toThrow();
    expect(() => searchEventsQuerySchema.parse({ dateFrom: 'not-a-date' })).toThrow();
    expect(() => searchEventsQuerySchema.parse({ minPrice: 'abc' })).toThrow();
  });

  it('validateQuery stores parsed query in res.locals without reassigning read-only req.query', () => {
    const rawQuery = { dateTo: '2026-12-25', category: 'concert' };
    const req = {} as Request;
    Object.defineProperty(req, 'query', {
      get: () => rawQuery,
      enumerable: true,
    });
    const res = { locals: {} } as Response;
    const next = jest.fn() as NextFunction;

    validateQuery(searchEventsQuerySchema)(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(getValidatedQuery(res)).toEqual({
      dateTo: new Date('2026-12-25T23:59:59.999Z'),
      category: 'CONCERT',
    });
  });

  it('validateQuery forwards ValidationError when query validation fails', () => {
    const req = { query: { minPrice: 'invalid' } } as unknown as Request;
    const res = { locals: {} } as Response;
    const next = jest.fn() as NextFunction;

    validateQuery(searchEventsQuerySchema)(req, res, next);

    const err = (next as jest.Mock).mock.calls[0][0];
    expect(err).toBeInstanceOf(ValidationError);
  });

  it('rejects priceMinor > MAX_PRICE_MINOR, totalSeats > MAX_SEATS, and huge/non-finite numbers (1e21, Infinity, "1e400")', () => {
    const base = {
      code: 'LIM-1',
      name: 'Limits',
      venue: 'Hall',
      category: 'CONCERT',
      startsAt: '2026-12-25T10:00:00.000Z',
      priceMinor: 1000,
      totalSeats: 100,
    };

    expect(() => createEventSchema.parse({ ...base, priceMinor: MAX_PRICE_MINOR + 1 })).toThrow();
    expect(() => createEventSchema.parse({ ...base, totalSeats: MAX_SEATS + 1 })).toThrow();
    expect(() => createEventSchema.parse({ ...base, priceMinor: 1e21 })).toThrow();
    expect(() => createEventSchema.parse({ ...base, priceMinor: Infinity })).toThrow();
    expect(() => createEventSchema.parse({ ...base, priceMinor: '1e400' })).toThrow();
    expect(() => updateEventSchema.parse({ priceMinor: MAX_PRICE_MINOR + 1 })).toThrow();
    expect(() => updateEventSchema.parse({ priceMinor: 1e21 })).toThrow();
    expect(() => searchEventsQuerySchema.parse({ maxPrice: '1e400' })).toThrow();
  });

  it('rejects addSeatsSchema seats > MAX_SEATS, 1e21, Infinity, and "1e400"', () => {
    expect(() => addSeatsSchema.parse({ seats: MAX_SEATS + 1 })).toThrow();
    expect(() => addSeatsSchema.parse({ seats: 1e21 })).toThrow();
    expect(() => addSeatsSchema.parse({ seats: Infinity })).toThrow();
    expect(() => addSeatsSchema.parse({ seats: '1e400' })).toThrow();
  });

  describe('optional poster imageUrl validation (shared rules)', () => {
    const validCases = [
      {
        input: 'https://cdn.example.com/posters/conc-01.jpg',
        expected: 'https://cdn.example.com/posters/conc-01.jpg',
      },
      {
        input: '  https://example.com/show.png?w=800  ',
        expected: 'https://example.com/show.png?w=800',
      },
      {
        input: 'https://example.com/@artist/poster.webp',
        expected: 'https://example.com/@artist/poster.webp',
      },
      { input: '/posters/conc-01.svg', expected: '/posters/conc-01.svg' },
      { input: '  /posters/conf-01.svg  ', expected: '/posters/conf-01.svg' },
    ];

    const invalidCases = [
      '',
      '   ',
      'http://example.com/poster.png',
      'javascript:alert(1)',
      'data:image/svg+xml,<svg></svg>',
      '//evil.com/x.png',
      '/\\evil.com',
      '/posters\\bad.svg',
      '/',
      'https://',
      'https://user:pass@host/x.png',
      'https://user@host/x.png',
      'https://@host/x.png',
      'https://example.com/my poster.png',
      'https://example.com/a\nb.png',
      `https://example.com/${String.fromCharCode(0)}bad.png`,
      `https://example.com/${'a'.repeat(485)}`,
    ];

    const baseCreate = {
      code: 'IMG-1',
      name: 'Poster Show',
      venue: 'Main Hall',
      category: 'CONCERT',
      startsAt: '2026-12-25T10:00:00.000Z',
      priceMinor: 1000,
      totalSeats: 100,
    };

    it('accepts valid https:// and relative /... URLs in validatePosterImageUrl, createEventSchema, and updateEventSchema', () => {
      for (const { input, expected } of validCases) {
        expect(validatePosterImageUrl(input)).toEqual({ valid: true, value: expected });

        const created = createEventSchema.parse({ ...baseCreate, imageUrl: input });
        expect(created.imageUrl).toBe(expected);

        const updated = updateEventSchema.parse({ imageUrl: input });
        expect(updated.imageUrl).toBe(expected);
      }

      expect(createEventSchema.parse({ ...baseCreate, imageUrl: null }).imageUrl).toBeNull();
      expect(updateEventSchema.parse({ imageUrl: null }).imageUrl).toBeNull();
    });

    it('rejects malformed, unsafe, credentialed, backslash, or oversized imageUrl values', () => {
      for (const badUrl of invalidCases) {
        expect(validatePosterImageUrl(badUrl).valid).toBe(false);
        expect(() => createEventSchema.parse({ ...baseCreate, imageUrl: badUrl })).toThrow();
        expect(() => updateEventSchema.parse({ imageUrl: badUrl })).toThrow();
      }
    });
  });
});
