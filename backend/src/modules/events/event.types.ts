export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';

export interface EventRecord {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  priceMinor: number;
  totalSeats: number;
  seatsAvailable: number;
  imageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  priceMinor: number;
  totalSeats: number;
  seatsAvailable: number;
  imageUrl: string | null;
}

export interface CreateEventRecordInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  priceMinor: number;
  totalSeats: number;
  seatsAvailable: number;
  imageUrl?: string | null;
}

export interface UpdateEventRecordInput {
  code?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startsAt?: Date;
  priceMinor?: number;
  imageUrl?: string | null;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export type DeleteEventOutcome = 'DELETED' | 'NOT_FOUND' | 'HAS_ACTIVE_BOOKINGS';

export type AddSeatsOutcome =
  | { status: 'UPDATED'; event: EventRecord }
  | { status: 'NOT_FOUND' }
  | { status: 'CAPACITY_EXCEEDED' };
