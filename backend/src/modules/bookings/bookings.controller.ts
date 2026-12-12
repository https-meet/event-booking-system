import { Request, Response } from 'express';
import { UnauthorizedError } from '../../shared/errors/AppError';
import { BookTicketsBody } from './bookings.schemas';
import { BookingService } from './bookings.service';

function requireUserId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required.');
  }
  return req.user.sub;
}

/**
 * Thin HTTP controller translating Express booking requests into BookingService calls.
 */
export class BookingsController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const body = req.body as BookTicketsBody;
    const booking = await this.bookingService.bookTickets(
      userId,
      String(req.params.id),
      body.tickets,
    );
    res.status(201).json({ booking });
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const bookings = await this.bookingService.listMyBookings(userId);
    res.status(200).json({ bookings });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const booking = await this.bookingService.cancelBooking(userId, String(req.params.id));
    res.status(200).json({ booking });
  };
}
