import { Express } from 'express';
import { buildApplication } from '../../src/composition-root';
import { EnvConfig } from '../../src/config/env';
import { PrismaClient } from '../../src/generated/prisma/client';
import { Clock } from '../../src/shared/services/Clock';
import { JwtTokenService } from '../../src/shared/services/TokenService';

export interface TestAppContext {
  app: Express;
  prisma: PrismaClient;
  tokenService: JwtTokenService;
}

export interface CreateTestAppOptions {
  clock?: Clock;
}

/**
 * Builds an Express app wired to TEST_DATABASE_URL with fast test bcrypt rounds (4)
 * and an explicit test JWT configuration.
 */
export function createTestApp(options: CreateTestAppOptions = {}): TestAppContext {
  const testDbUrl = process.env.TEST_DATABASE_URL;
  if (!testDbUrl) {
    throw new Error('TEST_DATABASE_URL must be set for integration tests.');
  }

  const testConfig: EnvConfig = {
    DATABASE_URL: testDbUrl,
    TEST_DATABASE_URL: testDbUrl,
    JWT_SECRET: 'integration-test-jwt-secret',
    JWT_EXPIRES_IN: '1h',
    BCRYPT_ROUNDS: 4,
    PORT: 4000,
    FRONTEND_ORIGIN: 'http://localhost:5173',
  };

  const { app, prisma } = buildApplication(testConfig, { clock: options.clock });
  const tokenService = new JwtTokenService(testConfig.JWT_SECRET, testConfig.JWT_EXPIRES_IN);
  return { app, prisma, tokenService };
}
