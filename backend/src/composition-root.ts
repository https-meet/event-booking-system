import { PrismaPg } from '@prisma/adapter-pg';
import { Express } from 'express';
import { createApp } from './app';
import { EnvConfig } from './config/env';
import { PrismaClient } from './generated/prisma/client';
import { AuthController } from './modules/auth/auth.controller';
import { createAuthRouter } from './modules/auth/auth.routes';
import { AuthService } from './modules/auth/auth.service';
import { BookingsController } from './modules/bookings/bookings.controller';
import { PrismaBookingRepository } from './modules/bookings/bookings.repository';
import { createBookingsRouter } from './modules/bookings/bookings.routes';
import { BookingService } from './modules/bookings/bookings.service';
import { PrismaEventRepository } from './modules/events/event.repository';
import { EventsController } from './modules/events/events.controller';
import { createEventsRouter } from './modules/events/events.routes';
import { EventService } from './modules/events/events.service';
import { PrismaUserRepository } from './modules/users/user.repository';
import { Clock, SystemClock } from './shared/services/Clock';
import { BcryptPasswordHasher } from './shared/services/PasswordHasher';
import { JwtTokenService } from './shared/services/TokenService';

export interface ApplicationContainer {
  app: Express;
  prisma: PrismaClient;
}

export interface ApplicationOverrides {
  clock?: Clock;
}

/**
 * Composition root: instantiates real infrastructure adapters and wires the Express app.
 */
export function buildApplication(
  env: EnvConfig,
  overrides: ApplicationOverrides = {},
): ApplicationContainer {
  const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });
  const clock = overrides.clock ?? new SystemClock();

  const userRepo = new PrismaUserRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher(env.BCRYPT_ROUNDS);
  const tokenService = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
  const authService = new AuthService(userRepo, passwordHasher, tokenService);
  const authController = new AuthController(authService);
  const authRouter = createAuthRouter(authController);

  const eventRepo = new PrismaEventRepository(prisma);
  const eventService = new EventService(eventRepo, clock);
  const eventsController = new EventsController(eventService);

  const bookingRepo = new PrismaBookingRepository(prisma);
  const bookingService = new BookingService(bookingRepo, eventRepo, clock);
  const bookingsController = new BookingsController(bookingService);
  const bookingsRouter = createBookingsRouter(bookingsController, tokenService);

  const eventsRouter = createEventsRouter(eventsController, tokenService, bookingsController);

  const app = createApp({
    corsOrigin: env.FRONTEND_ORIGIN,
    authRouter,
    eventsRouter,
    bookingsRouter,
  });

  return { app, prisma };
}
