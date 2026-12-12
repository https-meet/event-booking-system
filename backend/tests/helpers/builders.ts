import { randomUUID } from 'node:crypto';
import { EventRecord } from '../../src/modules/events/event.types';

/**
 * Builds a complete EventRecord for tests with sensible defaults and overrides.
 */
export function anEvent(overrides: Partial<EventRecord> = {}): EventRecord {
  const now = new Date('2026-12-12T10:00:00.000Z');
  return {
    id: randomUUID(),
    code: 'CONC-001',
    name: 'Arijit Live',
    venue: 'Narendra Modi Stadium',
    category: 'CONCERT',
    startsAt: new Date('2026-12-25T13:30:00.000Z'),
    priceMinor: 150000,
    totalSeats: 100,
    seatsAvailable: 100,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}
