export interface EnvConfig {
  DATABASE_URL: string;
  TEST_DATABASE_URL?: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  BCRYPT_ROUNDS: number;
  PORT: number;
  FRONTEND_ORIGIN: string;
}

/**
 * Validates and parses raw environment variables into a typed configuration object.
 */
export function parseEnv(_rawEnv: NodeJS.ProcessEnv): EnvConfig {
  return {} as EnvConfig;
}
