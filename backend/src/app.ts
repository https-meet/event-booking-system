import express, { Express } from 'express';

/**
 * Builds and returns the Express application instance.
 */
export function createApp(): Express {
  const app = express();
  return app;
}
