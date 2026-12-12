import { parseEnv } from '../../src/config/env';

describe('parseEnv configuration validation', () => {
  const validEnv: NodeJS.ProcessEnv = {
    DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/ticketbooking_dev',
    JWT_SECRET: 'super-secret-value',
    FRONTEND_ORIGIN: 'http://localhost:5173',
  };

  it('parses required variables and applies defaults for optional settings', () => {
    const config = parseEnv(validEnv);

    expect(config).toEqual({
      DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/ticketbooking_dev',
      JWT_SECRET: 'super-secret-value',
      JWT_EXPIRES_IN: '1d',
      BCRYPT_ROUNDS: 10,
      PORT: 4000,
      FRONTEND_ORIGIN: 'http://localhost:5173',
    });
  });

  it('coerces PORT and BCRYPT_ROUNDS strings to integers', () => {
    const config = parseEnv({
      ...validEnv,
      PORT: '5050',
      BCRYPT_ROUNDS: '12',
      JWT_EXPIRES_IN: '2h',
    });

    expect(config.PORT).toBe(5050);
    expect(config.BCRYPT_ROUNDS).toBe(12);
    expect(config.JWT_EXPIRES_IN).toBe('2h');
  });

  it('throws a descriptive error when required variables are missing', () => {
    expect(() => parseEnv({ FRONTEND_ORIGIN: 'http://localhost:5173' })).toThrow(
      /DATABASE_URL.*JWT_SECRET|Invalid environment configuration/i,
    );
  });

  it('throws when PORT is invalid', () => {
    expect(() => parseEnv({ ...validEnv, PORT: 'not-a-number' })).toThrow(
      /Invalid environment configuration/i,
    );
  });
});
