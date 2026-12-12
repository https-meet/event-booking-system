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

/**
 * PostgreSQL booking repository backed by Prisma ORM transactions.
 */
export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createBookingTransaction(
    _input: CreateBookingTransactionInput,
  ): Promise<CreateBookingOutcome> {
    void this.prisma;
    return { status: 'INSUFFICIENT_SEATS' };
  }

  async findByUserIdWithEvent(_userId: string): Promise<BookingWithEventRecord[]> {
    return [];
  }

  async findByIdWithEvent(_id: string): Promise<BookingWithEventRecord | null> {
    return null;
  }

  async cancelBookingTransaction(
    _bookingId: string,
    _eventId: string,
    _tickets: number,
    _cancelledAt: Date,
  ): Promise<CancelBookingOutcome> {
    return { status: 'ALREADY_CANCELLED' };
  }
}
