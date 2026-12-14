import { describe, expect, it } from 'vitest';
import { sideJobWageAfter, sideJobWageAt } from './sideJobWages.ts';

describe('side job wages', () => {
  it.each([
    [1200, 1200, 0, 0, 60],
    [1200, 1319, 119, 20_000, 1],
    [1200, 1320, 120, 40_000, 60],
    [1200, 1380, 180, 60_000, 60],
    [1200, 1440, 240, 80_000, undefined],
    [1201, 1440, 239, 60_000, undefined],
    [1270, 1329, 59, 0, 1],
    [1270, 1330, 60, 20_000, 60],
    [1381, 1381, 0, 0, undefined],
    [1381, 1560, 59, 0, undefined],
  ])('settles %i through %i with %i minutes and %i won',
    (start, current, minutes, cash, nextPayInMinutes) => {
      expect(sideJobWageAt(start, current)).toMatchObject({
        endMinute: Math.min(current, 1440),
        minutes,
        cash,
        nextPayInMinutes,
      });
    });

  it('stops at midnight even when the game clock or the timer runs late', () => {
    const midnight = { endMinute: 1440, minutes: 239, cash: 60_000, nextPayInMinutes: undefined, maxDurationMs: 29_875 };
    expect(sideJobWageAt(1201, 1500)).toEqual(midnight);
    expect(sideJobWageAfter(1201, 90_000)).toEqual(midnight);
  });

  it('limits a shift starting at 20:00 to 30 real seconds and one at 22:00 to 15', () => {
    expect(sideJobWageAfter(1200, 1_000)).toEqual({
      endMinute: 1208, minutes: 8, cash: 0, nextPayInMinutes: 52, maxDurationMs: 30_000,
    });
    expect(sideJobWageAfter(1200, 30_000)).toEqual(sideJobWageAt(1200, 1440));
    expect(sideJobWageAfter(1320, 1_000)?.maxDurationMs).toBe(15_000);
    expect(sideJobWageAfter(1320, 15_000)).toEqual(sideJobWageAt(1320, 1440));
  });

  it('counts a full hour from a fractional start without rounding the duration for pay', () => {
    expect(sideJobWageAt(1270.25, 1330.2499999999998)).toMatchObject({
      minutes: 59.99999999999977, cash: 0, nextPayInMinutes: 2.2737367544323206e-13,
    });
    expect(sideJobWageAt(1270.25, 1330.25)).toMatchObject({ minutes: 60, cash: 20_000, nextPayInMinutes: 60 });
    expect(sideJobWageAfter(1270.25, 7_500)).toEqual(sideJobWageAt(1270.25, 1330.25));
  });

  it.each([
    [7_500, 7_499.999999999999, 20_000],
    [15_000, 14_999.999999999998, 40_000],
    [22_500, 22_499.999999999996, 60_000],
    [30_000, 29_999.999999999996, 80_000],
  ])('credits the hour at %i ms, after a partial shift at %f ms',
    (threshold, before, cash) => {
      expect(sideJobWageAfter(1200, before)?.cash).toBe(cash - 20_000);
      expect(sideJobWageAfter(1200, before)?.nextPayInMinutes).toBeGreaterThan(0);
      expect(sideJobWageAfter(1200, threshold)?.cash).toBe(cash);
    });

  it.each([Number.NaN, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY, -1, 1199.999, 1440, 1441])(
    'rejects invalid start minute %f', start => {
      expect(sideJobWageAt(start, 1440)).toBeUndefined();
      expect(sideJobWageAfter(start, 30_000)).toBeUndefined();
    });

  it.each([Number.NaN, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY])(
    'rejects non-finite time %f', invalid => {
      expect(sideJobWageAt(1200, invalid)).toBeUndefined();
      expect(sideJobWageAfter(1200, invalid)).toBeUndefined();
    });

  it('rejects time before the shift starts', () => {
    expect(sideJobWageAt(1200, 1199.999)).toBeUndefined();
    expect(sideJobWageAfter(1200, -0.001)).toBeUndefined();
  });
});
