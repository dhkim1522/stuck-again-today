import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import type { GameTime } from './clock.ts';
import { sideJobWageAfter } from './sideJobWages.ts';

export function hourlyJobReceipt(at: GameTime, elapsedMs: number) {
  const from = { day: at.day, minute: Math.floor(at.minute) };
  const wage = sideJobWageAfter(from.minute, elapsedMs);
  if (!wage || elapsedMs > wage.maxDurationMs || !Number.isInteger(wage.minutes)) return;
  const minutes = wage.minutes;
  const to = { day: from.day, minute: Math.max(at.minute, from.minute + minutes) };
  return { from, to, minutes, cash: wage.cash };
}

export function validHourlyRecord(start: unknown, elapsed: unknown, end: number, cash: unknown) {
  if (typeof start !== 'number' || !Number.isInteger(start) || start >= DESIGNATED_DRIVER.cutoffMinute || typeof elapsed !== 'number') return false;
  const receipt = hourlyJobReceipt({ day: 0, minute: start }, elapsed);
  return !!receipt && receipt.cash === cash && (receipt.to.minute === end || receipt.minutes === 0 && Math.floor(end) === start);
}
