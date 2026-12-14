import type { SideJobKind } from '../data/sideJobs.ts';
import { addFlow, type Account, type GameWorld } from './account/state.ts';
import { compareTime, type GameTime } from './clock.ts';
import { canTakeDesignatedDrive } from './designatedDriver.ts';
import { canTakeRecoveryEvening } from './recovery.ts';
import { hourlyJobReceipt } from './hourlyJobReceipt.ts';

export interface ActiveSideJob {
  kind: SideJobKind;
  from: GameTime;
  elapsedMs: number;
}

export function canStartHourlyJob(a: Account, world: GameWorld, at: GameTime, deadline: GameTime, kind: SideJobKind) {
  if (compareTime(at, a.at) < 0) return false;
  return kind === 'designatedDrive' ? canTakeDesignatedDrive(a, at, deadline)
    : kind === 'shopShift' && canTakeRecoveryEvening(a, world, at, deadline, kind);
}

export function completeHourlyJob(a: Account, world: GameWorld, at: GameTime, deadline: GameTime, kind: SideJobKind, elapsedMs: number) {
  const receipt = hourlyJobReceipt(at, elapsedMs);
  if (!receipt || !canStartHourlyJob(a, world, at, deadline, kind)) return;
  const timing = { startMinute: receipt.from.minute, elapsedMs };
  addFlow(a, { ...receipt.to, kind, amount: receipt.cash, ...timing });
  if (a.recovery) {
    if (kind === 'shopShift') a.recovery.shifts++;
    a.recovery.events.push({ kind, age: a.lifeEventAge!, date: world.calendar.dateOf(at.day),
      minute: receipt.to.minute, amount: receipt.cash, ...timing });
  }
  return receipt;
}
