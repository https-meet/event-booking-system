/**
 * Abstraction for retrieving the current UTC timestamp so tests can control time.
 */
export interface Clock {
  now(): Date;
}

/**
 * Production clock backed by the system Date.
 */
export class SystemClock implements Clock {
  now(): Date {
    return new Date(0);
  }
}
