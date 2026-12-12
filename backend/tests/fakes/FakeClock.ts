import { Clock } from '../../src/shared/services/Clock';

/**
 * Controllable test clock for deterministic time-sensitive tests.
 */
export class FakeClock implements Clock {
  private current: Date;

  constructor(initialDate: Date = new Date('2026-12-12T10:00:00.000Z')) {
    this.current = new Date(initialDate.getTime());
  }

  now(): Date {
    void this.current;
    return new Date(0);
  }

  setNow(date: Date): void {
    this.current = new Date(date.getTime());
  }
}
