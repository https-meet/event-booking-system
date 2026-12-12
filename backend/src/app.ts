import cors from 'cors';
import express, { Express, Request, Response } from 'express';
import helmet from 'helmet';
import { errorHandler } from './shared/middleware/errorHandler';

export interface AppOptions {
  corsOrigin?: string;
}

/**
 * Builds and returns the Express application with security, JSON parsing, routes, and error handling.
 */
export function createApp(options: AppOptions = {}): Express {
  const app = express();

  app.use(helmet());
  app.use(cors(options.corsOrigin ? { origin: options.corsOrigin } : undefined));
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use(errorHandler);

  return app;
}
