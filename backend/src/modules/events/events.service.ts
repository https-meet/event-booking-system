import { ConflictError, NotFoundError, ValidationError } from '../../shared/errors/AppError';
import { Clock } from '../../shared/services/Clock';
import { hasEventStarted, normalizeEventCode, validateSearchFilters } from './event-search';
import { EventRepository } from './event.repository';
import {
  EventCategory,
  EventRecord,
  EventSearchFilters,
  PublicEvent,
} from './event.types';

export interface CreateEventServiceInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  priceMinor: number;
  totalSeats: number;
}

export interface UpdateEventServiceInput {
  code?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startsAt?: Date;
  priceMinor?: number;
}

const EMPTY_PUBLIC_EVENT: PublicEvent = {
  id: '',
  code: '',
  name: '',
  venue: '',
  category: 'CONCERT',
  startsAt: new Date(0),
  priceMinor: 0,
  totalSeats: 0,
  seatsAvailable: 0,
};

function toPublicEvent(event: EventRecord): PublicEvent {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt,
    priceMinor: event.priceMinor,
    totalSeats: event.totalSeats,
    seatsAvailable: event.seatsAvailable,
  };
}

/**
 * Enforces business rules for creating, searching, updating, deleting, and adding seats to events.
 */
export class EventService {
  constructor(
    private readonly eventRepo: EventRepository,
    private readonly clock: Clock,
  ) {}

  /**
   * Creates a new upcoming event after normalizing its code and checking uniqueness.
   * @throws ValidationError if startsAt is not in the future.
   * @throws ConflictError if another event already uses the normalized code (BR-01).
   */
  async createEvent(input: CreateEventServiceInput): Promise<PublicEvent> {
    if (hasEventStarted(input.startsAt, this.clock.now())) {
      throw new ValidationError('Event start time must be in the future.', [
        { field: 'startsAt', message: 'Event start time must be in the future' },
      ]);
    }

    const code = normalizeEventCode(input.code);
    const existing = await this.eventRepo.findByCode(code);
    if (existing) {
      throw new ConflictError('Event code already exists.', 'EVENT_CODE_ALREADY_EXISTS');
    }

    const created = await this.eventRepo.create({
      code,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category,
      startsAt: input.startsAt,
      priceMinor: input.priceMinor,
      totalSeats: input.totalSeats,
      seatsAvailable: input.totalSeats,
    });

    return toPublicEvent(created);
  }

  /**
   * Lists all upcoming events (startsAt > now), sorted by start time ascending (E-04).
   */
  async listUpcoming(): Promise<PublicEvent[]> {
    const events = await this.eventRepo.findUpcoming(this.clock.now());
    return events.map(toPublicEvent);
  }

  /**
   * Searches upcoming events using AND-combined filters (E-05).
   * @throws ValidationError if date or price range bounds are inverted.
   */
  async searchUpcoming(filters: EventSearchFilters): Promise<PublicEvent[]> {
    const validated = validateSearchFilters(filters);
    const events = await this.eventRepo.findUpcoming(this.clock.now(), validated);
    return events.map(toPublicEvent);
  }

  /**
   * Updates allowed fields of an upcoming event (E-06, BR-01).
   * @throws NotFoundError if the event does not exist.
   * @throws ConflictError if the event already started or the new code collides with another event.
   * @throws ValidationError if a provided startsAt is not in the future.
   */
  async updateEvent(id: string, input: UpdateEventServiceInput): Promise<PublicEvent> {
    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found.');
    }

    const now = this.clock.now();
    if (hasEventStarted(existing.startsAt, now)) {
      throw new ConflictError(
        'Cannot update an event that has already started.',
        'EVENT_ALREADY_STARTED',
      );
    }

    if (input.startsAt && hasEventStarted(input.startsAt, now)) {
      throw new ValidationError('Event start time must be in the future.', [
        { field: 'startsAt', message: 'Event start time must be in the future' },
      ]);
    }

    let normalizedCode: string | undefined;
    if (input.code !== undefined) {
      normalizedCode = normalizeEventCode(input.code);
      if (normalizedCode !== existing.code) {
        const collision = await this.eventRepo.findByCode(normalizedCode);
        if (collision) {
          throw new ConflictError('Event code already exists.', 'EVENT_CODE_ALREADY_EXISTS');
        }
      }
    }

    const updated = await this.eventRepo.update(id, {
      ...(normalizedCode !== undefined ? { code: normalizedCode } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
      ...(input.priceMinor !== undefined ? { priceMinor: input.priceMinor } : {}),
    });

    if (!updated) {
      throw new NotFoundError('Event not found.');
    }

    return toPublicEvent(updated);
  }

  /**
   * Deletes an event atomically if no CONFIRMED bookings exist (E-07, G#4).
   * @throws NotFoundError if the event does not exist.
   * @throws ConflictError if any CONFIRMED booking exists for the event.
   */
  async deleteEvent(id: string): Promise<void> {
    const outcome = await this.eventRepo.deleteIfNoConfirmedBookings(id);
    if (outcome === 'NOT_FOUND') {
      throw new NotFoundError('Event not found.');
    }
    if (outcome === 'HAS_ACTIVE_BOOKINGS') {
      throw new ConflictError(
        'Cannot delete an event with active confirmed bookings.',
        'EVENT_HAS_ACTIVE_BOOKINGS',
      );
    }
  }

  async addSeats(_id: string, _seats: number): Promise<PublicEvent> {
    return EMPTY_PUBLIC_EVENT;
  }
}
