import { PrismaClient } from '../../generated/prisma/client';
import {
  BookingWithEventRecord,
  CancelBookingOutcome,
  CreateBookingOutcome,
  CreateBookingTransactionInput,
} from './booking.types';

/**
 * Persistence contract for booking transactions and queries.
 */
export interface BookingRepository {
  createBookingTransaction(input: CreateBookingTransactionInput): Promise<CreateBookingOutcome>;
  findByUserIdWithEvent(userId: string): Promise<BookingWithEventRecord[]>;
  findByIdWithEvent(id: string): Promise<BookingWithEventRecord | null>;
  cancelBookingTransaction(
    bookingId: string,
    eventId: string,
    tickets: number,
    cancelledAt: Date,
  ): Promise<CancelBookingOutcome>;
}

const EVENT_SUMMARY_SELECT = {
  id: true,
  code: true,
  name: true,
  venue: true,
  category: true,
  startsAt: true,
  imageUrl: true,
} as const;

/**
 * PostgreSQL booking repository backed by Prisma ORM transactions.
 */
export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createBookingTransaction(
    input: CreateBookingTransactionInput,
  ): Promise<CreateBookingOutcome> {
    return this.prisma.$transaction(async (tx) => {
      // Single atomic conditional update prevents overbooking under concurrent requests.
      const updated = await tx.event.updateMany({
        where: {
          id: input.eventId,
          seatsAvailable: { gte: input.tickets },
        },
        data: {
          seatsAvailable: { decrement: input.tickets },
        },
      });

      if (updated.count === 0) {
        return { status: 'INSUFFICIENT_SEATS' };
      }

      const booking = await tx.booking.create({
        data: {
          userId: input.userId,
          eventId: input.eventId,
          tickets: input.tickets,
          unitPriceMinor: input.unitPriceMinor,
          totalPriceMinor: input.totalPriceMinor,
          bookedAt: input.bookedAt,
          status: 'CONFIRMED',
        },
      });

      return { status: 'CREATED', booking };
    });
  }

  async findByUserIdWithEvent(userId: string): Promise<BookingWithEventRecord[]> {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { event: { select: EVENT_SUMMARY_SELECT } },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async findByIdWithEvent(id: string): Promise<BookingWithEventRecord | null> {
    return this.prisma.booking.findUnique({
      where: { id },
      include: { event: { select: EVENT_SUMMARY_SELECT } },
    });
  }

  async cancelBookingTransaction(
    bookingId: string,
    eventId: string,
    tickets: number,
    cancelledAt: Date,
  ): Promise<CancelBookingOutcome> {
    return this.prisma.$transaction(async (tx) => {
      // Conditional update ensures concurrent cancels cannot restore seats twice.
      const updated = await tx.booking.updateMany({
        where: {
          id: bookingId,
          status: 'CONFIRMED',
        },
        data: {
          status: 'CANCELLED',
          cancelledAt,
        },
      });

      if (updated.count === 0) {
        return { status: 'ALREADY_CANCELLED' };
      }

      await tx.event.update({
        where: { id: eventId },
        data: {
          seatsAvailable: { increment: tickets },
        },
      });

      const booking = await tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
      return { status: 'CANCELLED', booking };
    });
  }
}
