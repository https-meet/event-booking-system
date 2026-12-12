import { bookTicketsSchema } from '../../src/modules/bookings/bookings.schemas';

describe('bookTicketsSchema', () => {
  it('accepts positive whole numbers >= 1', () => {
    expect(bookTicketsSchema.parse({ tickets: 1 })).toEqual({ tickets: 1 });
    expect(bookTicketsSchema.parse({ tickets: 5 })).toEqual({ tickets: 5 });
  });

  it('rejects 0, negative, decimal, string, null, missing, and extra fields', () => {
    expect(() => bookTicketsSchema.parse({ tickets: 0 })).toThrow();
    expect(() => bookTicketsSchema.parse({ tickets: -1 })).toThrow();
    expect(() => bookTicketsSchema.parse({ tickets: 1.5 })).toThrow();
    expect(() => bookTicketsSchema.parse({ tickets: '2' })).toThrow();
    expect(() => bookTicketsSchema.parse({ tickets: null })).toThrow();
    expect(() => bookTicketsSchema.parse({})).toThrow();
    expect(() => bookTicketsSchema.parse({ tickets: 1, extra: true })).toThrow();
  });
});
