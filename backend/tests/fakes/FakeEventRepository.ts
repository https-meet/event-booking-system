import { randomUUID } from 'node:crypto';
import { EventRepository } from '../../src/modules/events/event.repository';
import {
  AddSeatsOutcome,
  CreateEventRecordInput,
  DeleteEventOutcome,
  EventRecord,
  EventSearchFilters,
  UpdateEventRecordInput,
} from '../../src/modules/events/event.types';
import { ConflictError } from '../../src/shared/errors/AppError';
import { MAX_SEATS } from '../../src/shared/limits';

interface FakeBookingRef {
  eventId: string;
  status: 'CONFIRMED' | 'CANCELLED';
}

/**
 * In-memory EventRepository double for fast EventService unit tests.
 */
export class FakeEventRepository implements EventRepository {
  private readonly events: EventRecord[] = [];
  private readonly bookings: FakeBookingRef[] = [];

  seedEvent(event: EventRecord): void {
    this.events.push({ ...event });
  }

  seedBookingStatus(eventId: string, status: 'CONFIRMED' | 'CANCELLED'): void {
    this.bookings.push({ eventId, status });
  }

  decrementSeatsIfAvailable(eventId: string, tickets: number): boolean {
    const event = this.events.find((e) => e.id === eventId);
    if (!event || event.seatsAvailable < tickets) {
      return false;
    }
    event.seatsAvailable -= tickets;
    return true;
  }

  incrementSeats(eventId: string, tickets: number): void {
    const event = this.events.find((e) => e.id === eventId);
    if (event) {
      event.seatsAvailable += tickets;
    }
  }

  async findById(id: string): Promise<EventRecord | null> {
    const found = this.events.find((e) => e.id === id);
    return found ? { ...found } : null;
  }

  async findByCode(code: string): Promise<EventRecord | null> {
    const found = this.events.find((e) => e.code === code);
    return found ? { ...found } : null;
  }

  async findUpcoming(now: Date, filters: EventSearchFilters = {}): Promise<EventRecord[]> {
    return this.events
      .filter((event) => event.startsAt.getTime() > now.getTime())
      .filter((event) => {
        if (filters.name && !event.name.toLowerCase().includes(filters.name.toLowerCase())) {
          return false;
        }
        if (filters.venue && !event.venue.toLowerCase().includes(filters.venue.toLowerCase())) {
          return false;
        }
        if (filters.category && event.category !== filters.category) {
          return false;
        }
        if (filters.dateFrom && event.startsAt.getTime() < filters.dateFrom.getTime()) {
          return false;
        }
        if (filters.dateTo && event.startsAt.getTime() > filters.dateTo.getTime()) {
          return false;
        }
        if (filters.minPrice !== undefined && event.priceMinor < filters.minPrice) {
          return false;
        }
        if (filters.maxPrice !== undefined && event.priceMinor > filters.maxPrice) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .map((event) => ({ ...event }));
  }

  async create(input: CreateEventRecordInput): Promise<EventRecord> {
    if (this.events.some((e) => e.code === input.code)) {
      throw new ConflictError('Event code already exists.', 'EVENT_CODE_ALREADY_EXISTS');
    }

    const now = new Date();
    const record: EventRecord = {
      id: randomUUID(),
      ...input,
      imageUrl: input.imageUrl ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.events.push(record);
    return { ...record };
  }

  async update(id: string, input: UpdateEventRecordInput): Promise<EventRecord | null> {
    const index = this.events.findIndex((e) => e.id === id);
    if (index === -1) {
      return null;
    }

    if (input.code !== undefined) {
      const collision = this.events.some((e) => e.code === input.code && e.id !== id);
      if (collision) {
        throw new ConflictError('Event code already exists.', 'EVENT_CODE_ALREADY_EXISTS');
      }
    }

    const current = this.events[index];
    const updated: EventRecord = {
      ...current,
      ...input,
      updatedAt: new Date(),
    };
    this.events[index] = updated;
    return { ...updated };
  }

  async deleteIfNoConfirmedBookings(id: string): Promise<DeleteEventOutcome> {
    const index = this.events.findIndex((e) => e.id === id);
    if (index === -1) {
      return 'NOT_FOUND';
    }

    const hasConfirmed = this.bookings.some((b) => b.eventId === id && b.status === 'CONFIRMED');
    if (hasConfirmed) {
      return 'HAS_ACTIVE_BOOKINGS';
    }

    this.events.splice(index, 1);
    return 'DELETED';
  }

  async addSeatsWithinCap(id: string, seats: number, maxSeats: number): Promise<AddSeatsOutcome> {
    const index = this.events.findIndex((e) => e.id === id);
    if (index === -1) {
      return { status: 'NOT_FOUND' };
    }

    const current = this.events[index];
    if (current.totalSeats > maxSeats - seats) {
      return { status: 'CAPACITY_EXCEEDED' };
    }

    const updated: EventRecord = {
      ...current,
      totalSeats: current.totalSeats + seats,
      seatsAvailable: current.seatsAvailable + seats,
      updatedAt: new Date(),
    };
    this.events[index] = updated;
    return { status: 'UPDATED', event: { ...updated } };
  }

  async addSeats(id: string, seats: number): Promise<EventRecord | null> {
    const outcome = await this.addSeatsWithinCap(id, seats, MAX_SEATS);
    return outcome.status === 'UPDATED' ? outcome.event : null;
  }
}
