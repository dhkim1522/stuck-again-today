import { SIDE_JOB_WAGES } from '../data/sideJobWages.ts';
import { TIME } from '../data/time.ts';

const minutesPerHour = 60;
const realMsPerGameMinute = 1_000 / SIDE_JOB_WAGES.gameMinutesPerSecond;

export interface SideJobWage {
  endMinute: number;
  minutes: number;
  cash: number;
  nextPayInMinutes: number | undefined;
  maxDurationMs: number;
}

function validStartMinute(startMinute: number): boolean {
  return Number.isFinite(startMinute) && startMinute >= TIME.afterClose && startMinute < SIDE_JOB_WAGES.closingMinute;
}

function calculateWage(startMinute: number, endMinute: number, minutes: number): SideJobWage {
  const maxMinutes = SIDE_JOB_WAGES.closingMinute - startMinute;
  const fullHours = Math.floor(minutes / minutesPerHour);
  const nextPayAt = (fullHours + 1) * minutesPerHour;
  return {
    endMinute,
    minutes,
    cash: fullHours * SIDE_JOB_WAGES.hourlyPay,
    nextPayInMinutes: nextPayAt <= maxMinutes ? nextPayAt - minutes : undefined,
    maxDurationMs: maxMinutes * realMsPerGameMinute,
  };
}

/** Both clock readings are from the shift's starting game day. */
export function sideJobWageAt(startMinute: number, currentMinute: number): SideJobWage | undefined {
  if (!validStartMinute(startMinute) || !Number.isFinite(currentMinute) || currentMinute < startMinute) return;
  const endMinute = Math.min(currentMinute, SIDE_JOB_WAGES.closingMinute);
  return calculateWage(startMinute, endMinute, endMinute - startMinute);
}

/** The caller supplies confirmed elapsed time from the start of this shift in real milliseconds. */
export function sideJobWageAfter(startMinute: number, elapsedMs: number): SideJobWage | undefined {
  if (!validStartMinute(startMinute) || !Number.isFinite(elapsedMs) || elapsedMs < 0) return;
  const maxMinutes = SIDE_JOB_WAGES.closingMinute - startMinute;
  const minutes = Math.min(elapsedMs / realMsPerGameMinute, maxMinutes);
  // Keep the elapsed duration for pay: adding it to the clock minute can round up near an hourly boundary.
  return calculateWage(startMinute, startMinute + minutes, minutes);
}
