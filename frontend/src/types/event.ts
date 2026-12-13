export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  priceMinor: number;
  totalSeats: number;
  seatsAvailable: number;
  imageUrl: string | null;
}

export interface EventsListResponse {
  events: EventItem[];
}

export interface EventResponse {
  event: EventItem;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface CreateEventRequest {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  priceMinor: number;
  totalSeats: number;
  imageUrl?: string | null;
}

export interface UpdateEventRequest {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  priceMinor: number;
  imageUrl?: string | null;
}

export interface AddSeatsRequest {
  seats: number;
}
