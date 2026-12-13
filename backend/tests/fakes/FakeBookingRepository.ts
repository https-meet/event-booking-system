import { randomUUID } from 'node:crypto';
import { BookingRepository } from '../../src/modules/bookings/bookings.repository';
import {
  BookingRecord,
  BookingWithEventRecord,
  CancelBookingOutcome,
  CreateBookingOutcome,
  CreateBookingTransactionInput,
} from '../../src/modules/bookings/booking.types';
import { FakeEventRepository } from './FakeEventRepository';

/**
 * In-memory BookingRepository double coordinating seat counts with FakeEventRepository.
 */
export class FakeBookingRepository implements BookingRepository {
  private readonly bookings: BookingRecord[] = [];

  constructor(private readonly eventRepo: FakeEventRepository) {}

  seedBooking(booking: BookingRecord): void {
    this.bookings.push({ ...booking });
  }

  async createBookingTransaction(
    input: CreateBookingTransactionInput,
  ): Promise<CreateBookingOutcome> {
    const decremented = this.eventRepo.decrementSeatsIfAvailable(input.eventId, input.tickets);
    if (!decremented) {
      return { status: 'INSUFFICIENT_SEATS' };
    }

    const booking: BookingRecord = {
      id: randomUUID(),
      userId: input.userId,
      eventId: input.eventId,
      tickets: input.tickets,
      unitPriceMinor: input.unitPriceMinor,
      totalPriceMinor: input.totalPriceMinor,
      bookedAt: new Date(input.bookedAt.getTime()),
      cancelledAt: null,
      status: 'CONFIRMED',
    };
    this.bookings.push(booking);
    return { status: 'CREATED', booking: { ...booking } };
  }

  async findByUserIdWithEvent(userId: string): Promise<BookingWithEventRecord[]> {
    const userBookings = this.bookings
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());

    const result: BookingWithEventRecord[] = [];
    for (const booking of userBookings) {
      const event = await this.eventRepo.findById(booking.eventId);
      if (!event) continue;
      result.push({
        ...booking,
        event: {
          id: event.id,
          code: event.code,
          name: event.name,
          venue: event.venue,
          category: event.category,
          startsAt: event.startsAt,
          imageUrl: event.imageUrl,
        },
      });
    }
    return result;
  }

  async findByIdWithEvent(id: string): Promise<BookingWithEventRecord | null> {
    const booking = this.bookings.find((b) => b.id === id);
    if (!booking) {
      return null;
    }

    const event = await this.eventRepo.findById(booking.eventId);
    if (!event) {
      return null;
    }

    return {
      ...booking,
      event: {
        id: event.id,
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        startsAt: event.startsAt,
        imageUrl: event.imageUrl,
      },
    };
  }

  async cancelBookingTransaction(
    bookingId: string,
    eventId: string,
    tickets: number,
    cancelledAt: Date,
  ): Promise<CancelBookingOutcome> {
    const booking = this.bookings.find((b) => b.id === bookingId);
    if (!booking || booking.status !== 'CONFIRMED') {
      return { status: 'ALREADY_CANCELLED' };
    }

    booking.status = 'CANCELLED';
    booking.cancelledAt = new Date(cancelledAt.getTime());
    this.eventRepo.incrementSeats(eventId, tickets);
    return { status: 'CANCELLED', booking: { ...booking } };
  }
}
