import cors from 'cors';
import express, { Express, NextFunction, Request, Response, Router } from 'express';
import helmet from 'helmet';
import { NotFoundError } from './shared/errors/AppError';
import { errorHandler } from './shared/middleware/errorHandler';

export interface AppOptions {
  corsOrigin?: string;
  authRouter?: Router;
  eventsRouter?: Router;
  bookingsRouter?: Router;
}

/**
 * Builds and returns the Express application with security, JSON parsing, routes, and error handling.
 */
export function createApp(options: AppOptions = {}): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors(
      options.corsOrigin
        ? {
            origin: (requestOrigin, callback) => {
              const allowed = !requestOrigin || requestOrigin === options.corsOrigin;
              callback(null, allowed);
            },
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization'],
          }
        : undefined,
    ),
  );
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  if (options.authRouter) {
    app.use('/api/auth', options.authRouter);
  }

  if (options.eventsRouter) {
    app.use('/api/events', options.eventsRouter);
  }

  if (options.bookingsRouter) {
    app.use('/api/bookings', options.bookingsRouter);
  }

  app.use((_req: Request, _res: Response, next: NextFunction) => {
    next(new NotFoundError('Route not found.'));
  });

  app.use(errorHandler);

  return app;
}
