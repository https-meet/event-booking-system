import { Clock } from '../../shared/services/Clock';
import { EventRepository } from '../events/event.repository';
import { BookingRepository } from './bookings.repository';
import { PublicBooking, PublicBookingWithEvent } from './booking.types';

const EMPTY_BOOKING: PublicBooking = {
  id: '',
  eventId: '',
  tickets: 0,
  unitPriceMinor: 0,
  totalPriceMinor: 0,
  bookedAt: new Date(0),
  cancelledAt: null,
  status: 'CONFIRMED',
};

/**
 * Enforces business rules for booking tickets, listing user bookings, and cancelling bookings.
 */
export class BookingService {
  constructor(
    private readonly bookingRepo: BookingRepository,
    private readonly eventRepo: EventRepository,
    private readonly clock: Clock,
  ) {}

  async bookTickets(_userId: string, _eventId: string, _tickets: number): Promise<PublicBooking> {
    void this.bookingRepo;
    void this.eventRepo;
    void this.clock;
    return EMPTY_BOOKING;
  }

  async listMyBookings(_userId: string): Promise<PublicBookingWithEvent[]> {
    return [];
  }

  async cancelBooking(_userId: string, _bookingId: string): Promise<PublicBooking> {
    return EMPTY_BOOKING;
  }
}
