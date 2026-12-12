import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate';
import { TokenService } from '../../shared/services/TokenService';
import { BookingsController } from './bookings.controller';

/**
 * Creates Express routes for bookings endpoints (/api/bookings).
 */
export function createBookingsRouter(
  controller: BookingsController,
  tokenService: TokenService,
): Router {
  const router = Router();

  router.use(authenticate(tokenService));

  router.get('/me', controller.listMine);
  router.post('/:id/cancel', controller.cancel);

  return router;
}
