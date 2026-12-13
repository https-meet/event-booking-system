import { describe, expect, it } from 'vitest';
import {
  buildCreateEventPayload,
  buildUpdateEventPayload,
  isoToLocalDateTimeInput,
  localDateTimeInputToIso,
  paiseToRupeesInput,
  rupeesToPaise,
} from './eventForm';
import { validatePosterImageUrl } from './posterUrl';

describe('eventForm helpers', () => {
  describe('rupeesToPaise and paiseToRupeesInput', () => {
    it('converts rupee strings to exact integer paise without floating-point drift', () => {
      expect(rupeesToPaise('19.99')).toBe(1999);
      expect(rupeesToPaise('0')).toBe(0);
      expect(rupeesToPaise('0.00')).toBe(0);
      expect(rupeesToPaise('10.5')).toBe(1050);
      expect(rupeesToPaise('1500')).toBe(150000);
    });

    it('rejects negative values, more than 2 decimal places, and non-numeric strings', () => {
      expect(rupeesToPaise('-1')).toBeNull();
      expect(rupeesToPaise('-0.01')).toBeNull();
      expect(rupeesToPaise('19.999')).toBeNull();
      expect(rupeesToPaise('abc')).toBeNull();
      expect(rupeesToPaise('')).toBeNull();
    });

    it('formats paise back to clean rupee input strings', () => {
      expect(paiseToRupeesInput(1999)).toBe('19.99');
      expect(paiseToRupeesInput(0)).toBe('0');
      expect(paiseToRupeesInput(150000)).toBe('1500');
      expect(paiseToRupeesInput(1050)).toBe('10.50');
    });
  });

  describe('datetime-local round-trip in Asia/Kolkata', () => {
    it('converts UTC ISO string to local YYYY-MM-DDTHH:mm and back to exact UTC ISO string', () => {
      const originalIso = '2026-12-25T13:30:00.000Z';
      const localInput = isoToLocalDateTimeInput(originalIso);

      expect(localInput).toBe('2026-12-25T19:00');
      expect(localDateTimeInputToIso(localInput)).toBe(originalIso);
    });
  });

  describe('buildCreateEventPayload & buildUpdateEventPayload', () => {
    const fixedNow = new Date('2026-12-12T10:00:00.000Z');

    it('validates fields and returns CreateEventRequest with integer paise and totalSeats', () => {
      const invalid = buildCreateEventPayload(
        {
          code: '',
          name: '',
          venue: '',
          category: 'CONCERT',
          startsAtLocal: '2026-12-12T15:00',
          priceRupees: '19.999',
          totalSeats: '0',
        },
        fixedNow,
      );

      expect(invalid.payload).toBeUndefined();
      expect(invalid.errors.code).toBeTruthy();
      expect(invalid.errors.name).toBeTruthy();
      expect(invalid.errors.venue).toBeTruthy();
      expect(invalid.errors.startsAtLocal).toMatch(/future/i);
      expect(invalid.errors.priceRupees).toBeTruthy();
      expect(invalid.errors.totalSeats).toBeTruthy();

      const valid = buildCreateEventPayload(
        {
          code: '  conc-777  ',
          name: 'Sunburn Finale',
          venue: 'Vagator Ground',
          category: 'CONCERT',
          startsAtLocal: '2026-12-25T19:00',
          priceRupees: '19.99',
          totalSeats: '250',
        },
        fixedNow,
      );

      expect(valid.errors).toEqual({});
      expect(valid.payload).toEqual({
        code: 'CONC-777',
        name: 'Sunburn Finale',
        venue: 'Vagator Ground',
        category: 'CONCERT',
        startsAt: '2026-12-25T13:30:00.000Z',
        priceMinor: 1999,
        totalSeats: 250,
      });
    });

    it('omits totalSeats and seatsAvailable from UpdateEventRequest in edit mode', () => {
      const result = buildUpdateEventPayload(
        {
          code: 'conc-777',
          name: 'Sunburn Updated',
          venue: 'Main Arena',
          category: 'CONFERENCE',
          startsAtLocal: '2026-12-25T19:00',
          priceRupees: '499',
          totalSeats: '999',
        },
        fixedNow,
      );

      expect(result.errors).toEqual({});
      expect(result.payload).toEqual({
        code: 'CONC-777',
        name: 'Sunburn Updated',
        venue: 'Main Arena',
        category: 'CONFERENCE',
        startsAt: '2026-12-25T13:30:00.000Z',
        priceMinor: 49900,
      });
      expect(result.payload).not.toHaveProperty('totalSeats');
      expect(result.payload).not.toHaveProperty('seatsAvailable');
    });

    it('rejects price above MAX_PRICE_MINOR on create/edit and totalSeats above MAX_SEATS on create', () => {
      const invalidCreate = buildCreateEventPayload(
        {
          code: 'LIM-1',
          name: 'Big Event',
          venue: 'Arena',
          category: 'CONCERT',
          startsAtLocal: '2026-12-25T19:00',
          priceRupees: '1000000.01',
          totalSeats: '1000001',
        },
        fixedNow,
      );

      expect(invalidCreate.payload).toBeUndefined();
      expect(invalidCreate.errors.priceRupees).toMatch(/10,00,000/);
      expect(invalidCreate.errors.totalSeats).toMatch(/1,000,000/);

      const invalidEdit = buildUpdateEventPayload(
        {
          code: 'LIM-1',
          name: 'Big Event',
          venue: 'Arena',
          category: 'CONCERT',
          startsAtLocal: '2026-12-25T19:00',
          priceRupees: '1000001',
          totalSeats: '100',
        },
        fixedNow,
      );
      expect(invalidEdit.payload).toBeUndefined();
      expect(invalidEdit.errors.priceRupees).toMatch(/10,00,000/);
    });
  });

  describe('poster imageUrl validation and payload rules (matching backend)', () => {
    const fixedNow = new Date('2026-12-20T10:00:00.000Z');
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

    const baseValues = {
      code: 'IMG-1',
      name: 'Poster Show',
      venue: 'Main Hall',
      category: 'CONCERT' as const,
      startsAtLocal: '2026-12-25T19:00',
      priceRupees: '1000',
      totalSeats: '100',
    };

    it('accepts valid https:// and relative /... URLs in validatePosterImageUrl and forms', () => {
      for (const { input, expected } of validCases) {
        expect(validatePosterImageUrl(input)).toEqual({ valid: true, value: expected });

        const createRes = buildCreateEventPayload({ ...baseValues, imageUrl: input }, fixedNow);
        expect(createRes.errors).toEqual({});
        expect(createRes.payload?.imageUrl).toBe(expected);

        const updateRes = buildUpdateEventPayload(
          { ...baseValues, imageUrl: input },
          fixedNow,
          null,
        );
        expect(updateRes.errors).toEqual({});
        expect(updateRes.payload?.imageUrl).toBe(expected);
      }
    });

    it('rejects malformed, unsafe, credentialed, backslash, or oversized poster URLs inline', () => {
      for (const badUrl of invalidCases) {
        expect(validatePosterImageUrl(badUrl).valid).toBe(false);
        if (badUrl.trim().length > 0) {
          const createRes = buildCreateEventPayload({ ...baseValues, imageUrl: badUrl }, fixedNow);
          expect(createRes.payload).toBeUndefined();
          expect(createRes.errors.imageUrl).toBeTruthy();

          const updateRes = buildUpdateEventPayload(
            { ...baseValues, imageUrl: badUrl },
            fixedNow,
            null,
          );
          expect(updateRes.payload).toBeUndefined();
          expect(updateRes.errors.imageUrl).toBeTruthy();
        }
      }
    });

    it('includes imageUrl in create only when non-empty and in update only when changed or cleared', () => {
      const emptyCreate = buildCreateEventPayload({ ...baseValues, imageUrl: '   ' }, fixedNow);
      expect(emptyCreate.errors).toEqual({});
      expect(emptyCreate.payload).not.toHaveProperty('imageUrl');

      const unchangedUpdate = buildUpdateEventPayload(
        { ...baseValues, imageUrl: '/posters/conc-01.svg' },
        fixedNow,
        '/posters/conc-01.svg',
      );
      expect(unchangedUpdate.errors).toEqual({});
      expect(unchangedUpdate.payload).not.toHaveProperty('imageUrl');

      const clearedUpdate = buildUpdateEventPayload(
        { ...baseValues, imageUrl: '   ' },
        fixedNow,
        '/posters/conc-01.svg',
      );
      expect(clearedUpdate.errors).toEqual({});
      expect(clearedUpdate.payload?.imageUrl).toBeNull();
    });
  });
});
