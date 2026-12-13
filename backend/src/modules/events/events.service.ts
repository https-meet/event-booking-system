import { ConflictError, NotFoundError, ValidationError } from '../../shared/errors/AppError';
import { MAX_SEATS } from '../../shared/limits';
import { Clock } from '../../shared/services/Clock';
import { hasEventStarted, normalizeEventCode, validateSearchFilters } from './event-search';
import { EventRepository } from './event.repository';
import { EventCategory, EventRecord, EventSearchFilters, PublicEvent } from './event.types';

export interface CreateEventServiceInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  priceMinor: number;
  totalSeats: number;
  imageUrl?: string | null;
}

export interface UpdateEventServiceInput {
  code?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startsAt?: Date;
  priceMinor?: number;
  imageUrl?: string | null;
}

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
    imageUrl: event.imageUrl,
  };
}

function assertFutureStartTime(startsAt: Date, now: Date): void {
  if (hasEventStarted(startsAt, now)) {
    throw new ValidationError('Event start time must be in the future.', [
      { field: 'startsAt', message: 'Event start time must be in the future' },
    ]);
  }
}

/**
 * Enforces business rules for creating, searching, updating, deleting, and adding seats to events.
 */
export class EventService {
  constructor(
    private readonly eventRepo: EventRepository,
    private readonly clock: Clock,
  ) {}

  private async loadUpcomingEventForMutation(
    id: string,
    startedMessage: string,
  ): Promise<EventRecord> {
    const existing = await this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found.');
    }

    if (hasEventStarted(existing.startsAt, this.clock.now())) {
      throw new ConflictError(startedMessage, 'EVENT_ALREADY_STARTED');
    }

    return existing;
  }

  /**
   * Creates a new upcoming event after normalizing its code and checking uniqueness.
   * @throws ValidationError if startsAt is not in the future.
   * @throws ConflictError if another event already uses the normalized code (BR-01).
   */
  async createEvent(input: CreateEventServiceInput): Promise<PublicEvent> {
    assertFutureStartTime(input.startsAt, this.clock.now());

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
      imageUrl: input.imageUrl ?? null,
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
    const existing = await this.loadUpcomingEventForMutation(
      id,
      'Cannot update an event that has already started.',
    );

    if (input.startsAt) {
      assertFutureStartTime(input.startsAt, this.clock.now());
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
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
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

  /**
   * Adds seats to an upcoming event (E-09, G#13).
   * @throws ValidationError if seats is not an integer >= 1.
   * @throws NotFoundError if the event does not exist.
   * @throws ConflictError if the event has already started.
   */
  async addSeats(id: string, seats: number): Promise<PublicEvent> {
    if (!Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS) {
      throw new ValidationError(`Seats to add must be an integer between 1 and ${MAX_SEATS}.`, [
        { field: 'seats', message: `Seats must be an integer between 1 and ${MAX_SEATS}` },
      ]);
    }

    await this.loadUpcomingEventForMutation(
      id,
      'Cannot add seats to an event that has already started.',
    );

    const outcome = await this.eventRepo.addSeatsWithinCap(id, seats, MAX_SEATS);
    if (outcome.status === 'NOT_FOUND') {
      throw new NotFoundError('Event not found.');
    }
    if (outcome.status === 'CAPACITY_EXCEEDED') {
      throw new ConflictError(
        `Adding these seats would exceed maximum capacity of ${MAX_SEATS} seats.`,
        'SEAT_CAPACITY_EXCEEDED',
      );
    }

    return toPublicEvent(outcome.event);
  }
}
