import { Clock } from '../../shared/services/Clock';
import { EventRepository } from './event.repository';
import {
  EventCategory,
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

/**
 * Enforces business rules for creating, searching, updating, deleting, and adding seats to events.
 */
export class EventService {
  constructor(
    private readonly eventRepo: EventRepository,
    private readonly clock: Clock,
  ) {}

  async createEvent(_input: CreateEventServiceInput): Promise<PublicEvent> {
    void this.eventRepo;
    void this.clock;
    return EMPTY_PUBLIC_EVENT;
  }

  async listUpcoming(): Promise<PublicEvent[]> {
    return [];
  }

  async searchUpcoming(_filters: EventSearchFilters): Promise<PublicEvent[]> {
    return [];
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
