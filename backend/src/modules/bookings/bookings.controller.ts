import { Request, Response } from 'express';
import { UnauthorizedError } from '../../shared/errors/AppError';
import { BookTicketsBody } from './bookings.schemas';
import { BookingService } from './bookings.service';

/**
 * Thin HTTP controller translating Express booking requests into BookingService calls.
 */
export class BookingsController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }

    const body = req.body as BookTicketsBody;
    const booking = await this.bookingService.bookTickets(
      req.user.sub,
      String(req.params.id),
      body.tickets,
    );
    res.status(201).json({ booking });
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }

    const bookings = await this.bookingService.listMyBookings(req.user.sub);
    res.status(200).json({ bookings });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }

    const booking = await this.bookingService.cancelBooking(
      req.user.sub,
      String(req.params.id),
    );
    res.status(200).json({ booking });
  };
}
