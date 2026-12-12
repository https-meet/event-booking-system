import { SystemClock } from '../../src/shared/services/Clock';
import { FakeClock } from '../fakes/FakeClock';

describe('Clock implementations', () => {
  it('FakeClock returns configured time and updates when setNow is called', () => {
    const initial = new Date('2026-12-12T12:00:00.000Z');
    const clock = new FakeClock(initial);

    expect(clock.now()).toEqual(initial);

    const later = new Date('2026-12-13T12:00:00.000Z');
    clock.setNow(later);
    expect(clock.now()).toEqual(later);
  });

  it('SystemClock returns a current Date near Date.now()', () => {
    const before = Date.now();
    const clock = new SystemClock();

    const now = clock.now().getTime();
    const after = Date.now();

    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(after);
  });
});
