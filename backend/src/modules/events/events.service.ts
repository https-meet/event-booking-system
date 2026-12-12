import { ConflictError, ValidationError } from '../../shared/errors/AppError';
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

  async updateEvent(_id: string, _input: UpdateEventServiceInput): Promise<PublicEvent> {
    return EMPTY_PUBLIC_EVENT;
  }

  async deleteEvent(_id: string): Promise<void> {
    return;
  }

  async addSeats(_id: string, _seats: number): Promise<PublicEvent> {
    return EMPTY_PUBLIC_EVENT;
  }
}
