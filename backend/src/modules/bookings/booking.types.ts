import { EventCategory } from '../events/event.types';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPriceMinor: number;
  totalPriceMinor: number;
  bookedAt: Date;
  cancelledAt: Date | null;
  status: BookingStatus;
}

export interface PublicBooking {
  id: string;
  eventId: string;
  tickets: number;
  unitPriceMinor: number;
  totalPriceMinor: number;
  bookedAt: Date;
  cancelledAt: Date | null;
  status: BookingStatus;
}

export interface BookingEventSummary {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  imageUrl: string | null;
}

export interface BookingWithEventRecord extends BookingRecord {
  event: BookingEventSummary;
}

export interface PublicBookingWithEvent extends PublicBooking {
  cancellable: boolean;
  event: BookingEventSummary;
}

export interface CreateBookingTransactionInput {
  userId: string;
  eventId: string;
  tickets: number;
  unitPriceMinor: number;
  totalPriceMinor: number;
  bookedAt: Date;
}

export type CreateBookingOutcome =
  { status: 'CREATED'; booking: BookingRecord } | { status: 'INSUFFICIENT_SEATS' };

export type CancelBookingOutcome =
  { status: 'CANCELLED'; booking: BookingRecord } | { status: 'ALREADY_CANCELLED' };
