import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../shared/errors/AppError';
import { Clock } from '../../shared/services/Clock';
import { hasEventStarted } from '../events/event-search';
import { EventRepository } from '../events/event.repository';
import { BookingRepository } from './bookings.repository';
import { BookingRecord, PublicBooking, PublicBookingWithEvent } from './booking.types';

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

  /**
   * Cancels an upcoming CONFIRMED booking owned by the caller and restores seats (E-11, BR-05).
   * @throws NotFoundError if the booking does not exist.
   * @throws ForbiddenError if the caller does not own the booking.
   * @throws ConflictError if already cancelled or the event has already started.
   */
  async cancelBooking(userId: string, bookingId: string): Promise<PublicBooking> {
    const booking = await this.bookingRepo.findByIdWithEvent(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found.');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings.');
    }

    if (booking.status === 'CANCELLED') {
      throw new ConflictError('Booking is already cancelled.', 'BOOKING_ALREADY_CANCELLED');
    }

    const now = this.clock.now();
    if (hasEventStarted(booking.event.startsAt, now)) {
      throw new ConflictError(
        'Cannot cancel a booking after the event has started.',
        'EVENT_ALREADY_STARTED',
      );
    }

    const outcome = await this.bookingRepo.cancelBookingTransaction(
      booking.id,
      booking.eventId,
      booking.tickets,
      now,
    );

    if (outcome.status === 'ALREADY_CANCELLED') {
      throw new ConflictError('Booking is already cancelled.', 'BOOKING_ALREADY_CANCELLED');
    }

    return toPublicBooking(outcome.booking);
  }
}
