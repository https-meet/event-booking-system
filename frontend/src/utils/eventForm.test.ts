import { describe, expect, it } from 'vitest';
import {
  buildCreateEventPayload,
  buildUpdateEventPayload,
  isoToLocalDateTimeInput,
  localDateTimeInputToIso,
  paiseToRupeesInput,
  rupeesToPaise,
} from './eventForm';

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
});
