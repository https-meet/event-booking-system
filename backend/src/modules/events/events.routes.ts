import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate';
import { requireRole } from '../../shared/middleware/requireRole';
import { validateBody, validateQuery } from '../../shared/middleware/validate';
import { TokenService } from '../../shared/services/TokenService';
import { BookingsController } from '../bookings/bookings.controller';
import { bookTicketsSchema } from '../bookings/bookings.schemas';
import { EventsController } from './events.controller';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from './events.schemas';

/**
 * Creates Express routes for events endpoints (/api/events).
 * Route order: /search is declared before any /:id route.
 */
export function createEventsRouter(
  controller: EventsController,
  tokenService: TokenService,
  bookingsController?: BookingsController,
): Router {
  const router = Router();
  const adminOnly = requireRole('ADMIN');

  router.use(authenticate(tokenService));

  router.get('/', controller.list);
  router.get('/search', validateQuery(searchEventsQuerySchema), controller.search);
  router.post('/', adminOnly, validateBody(createEventSchema), controller.create);
  router.put('/:id', adminOnly, validateBody(updateEventSchema), controller.update);
  router.delete('/:id', adminOnly, controller.remove);
  router.post('/:id/add-seats', adminOnly, validateBody(addSeatsSchema), controller.addSeats);

  if (bookingsController) {
    router.post('/:id/book', validateBody(bookTicketsSchema), bookingsController.book);
  }

  return router;
}
