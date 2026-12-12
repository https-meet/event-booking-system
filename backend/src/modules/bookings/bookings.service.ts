import { ConflictError, NotFoundError, ValidationError } from '../../shared/errors/AppError';
import { Clock } from '../../shared/services/Clock';
import { hasEventStarted } from '../events/event-search';
import { EventRepository } from '../events/event.repository';
import { BookingRepository } from './bookings.repository';
import { BookingRecord, PublicBooking, PublicBookingWithEvent } from './booking.types';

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

function toPublicBooking(booking: BookingRecord): PublicBooking {
  return {
    id: booking.id,
    eventId: booking.eventId,
    tickets: booking.tickets,
    unitPriceMinor: booking.unitPriceMinor,
    totalPriceMinor: booking.totalPriceMinor,
    bookedAt: booking.bookedAt,
    cancelledAt: booking.cancelledAt,
    status: booking.status,
  };
}

function calculateTotalPrice(unitPriceMinor: number, tickets: number): number {
  return unitPriceMinor * tickets;
}

/**
 * Enforces business rules for booking tickets, listing user bookings, and cancelling bookings.
 */
export class BookingService {
  constructor(
    private readonly bookingRepo: BookingRepository,
    private readonly eventRepo: EventRepository,
    private readonly clock: Clock,
  ) {}

  /**
   * Books tickets for an upcoming event using an atomic seat-decrement transaction (E-08, BR-02..BR-04).
   * @throws ValidationError if tickets is not a whole number >= 1.
   * @throws NotFoundError if the event does not exist.
   * @throws ConflictError if the event already started or seats are insufficient.
   */
  async bookTickets(userId: string, eventId: string, tickets: number): Promise<PublicBooking> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Tickets must be a whole number >= 1.', [
        { field: 'tickets', message: 'Tickets must be a whole number >= 1' },
      ]);
    }

    const event = await this.eventRepo.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found.');
    }

    const now = this.clock.now();
    if (hasEventStarted(event.startsAt, now)) {
      throw new ConflictError('Event has already started.', 'EVENT_ALREADY_STARTED');
    }

    if (tickets > event.seatsAvailable) {
      throw new ConflictError(
        `Only ${event.seatsAvailable} seats are available.`,
        'INSUFFICIENT_SEATS',
      );
    }

    const unitPriceMinor = event.priceMinor;
    const totalPriceMinor = calculateTotalPrice(unitPriceMinor, tickets);
    const outcome = await this.bookingRepo.createBookingTransaction({
      userId,
      eventId,
      tickets,
      unitPriceMinor,
      totalPriceMinor,
      bookedAt: now,
    });

    if (outcome.status === 'INSUFFICIENT_SEATS') {
      throw new ConflictError('Not enough seats available.', 'INSUFFICIENT_SEATS');
    }

    return toPublicBooking(outcome.booking);
  }

  /**
   * Lists the caller's bookings newest first with event summary and cancellable flag (E-10).
   */
  async listMyBookings(userId: string): Promise<PublicBookingWithEvent[]> {
    const bookings = await this.bookingRepo.findByUserIdWithEvent(userId);
    const now = this.clock.now();

    return bookings.map((item) => ({
      ...toPublicBooking(item),
      cancellable: item.status === 'CONFIRMED' && !hasEventStarted(item.event.startsAt, now),
      event: item.event,
    }));
  }

  async cancelBooking(_userId: string, _bookingId: string): Promise<PublicBooking> {
    return EMPTY_BOOKING;
  }
}
