import { PrismaPg } from '@prisma/adapter-pg';
import { Express } from 'express';
import { createApp } from './app';
import { EnvConfig } from './config/env';
import { PrismaClient } from './generated/prisma/client';

export interface ApplicationContainer {
  app: Express;
  prisma: PrismaClient;
}

/**
 * Composition root: instantiates real infrastructure adapters and wires the Express app.
 */
export function buildApplication(env: EnvConfig): ApplicationContainer {
  const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });
  const app = createApp({ corsOrigin: env.FRONTEND_ORIGIN });

  return { app, prisma };
}
