import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import { TIME } from '../data/time.ts';
import { addFlow, type Account } from './account/state.ts';
import { advance, compareTime, type GameTime } from './clock.ts';

export function designatedDriveReceipt(from: GameTime) {
  const { minutes, pay } = DESIGNATED_DRIVER;
  return { from, to: advance(from, minutes), minutes, cash: pay };
}

/** The life clock only contains trading days, so weekends and holidays never have an evening call. */
export function canTakeDesignatedDrive(account: Account, from: GameTime, deadline: GameTime): boolean {
  const age = account.lifeEventAge;
  return age !== undefined && age >= 29 && age <= 55 && !account.retired &&
    from.day >= account.startDay && from.day < deadline.day &&
    !(age === 29 && from.day === account.startDay) &&
    from.minute >= TIME.afterClose && from.minute < DESIGNATED_DRIVER.cutoffMinute &&
    account.days.some(day => day.day === from.day) &&
    !account.ledger.some(entry => (entry.kind === 'designatedDrive' || entry.kind === 'budgetWeek') && entry.day === from.day);
}

export function completeDesignatedDrive(account: Account, from: GameTime, deadline: GameTime) {
  if (compareTime(from, account.at) < 0 || !canTakeDesignatedDrive(account, from, deadline)) return;
  const receipt = designatedDriveReceipt(from);
  addFlow(account, { ...receipt.to, kind: 'designatedDrive', amount: receipt.cash });
  if (account.recovery) account.recovery.events.push({ kind: 'designatedDrive', age: account.lifeEventAge!,
    date: account.days.at(-1)!.date, minute: receipt.to.minute, amount: receipt.cash });
  return receipt;
}
