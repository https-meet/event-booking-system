import { EventCategory } from './event';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  eventId: string;
  tickets: number;
  unitPriceMinor: number;
  totalPriceMinor: number;
  bookedAt: string;
  cancelledAt: string | null;
  status: BookingStatus;
}

export interface BookingEventSummary {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  imageUrl: string | null;
}

export interface BookingWithEvent extends Booking {
  cancellable: boolean;
  event: BookingEventSummary;
}

export interface BookingResponse {
  booking: Booking;
}

export interface BookingsListResponse {
  bookings: BookingWithEvent[];
}
