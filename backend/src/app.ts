import express, { Express, Request, Response } from 'express';

/**
 * Builds and returns the Express application instance.
 */
export function createApp(): Express {
  const app = express();

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  return app;
}
