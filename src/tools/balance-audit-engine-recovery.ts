import { TIME } from '../data/time.ts';
import { livingCosts } from '../engine/account/milestones.ts';
import type { LedgerEntry } from '../engine/account/state.ts';
import type { GameTime } from '../engine/clock.ts';
import type { Account, GameWorld } from '../engine/player.ts';
import { sync } from '../engine/player.ts';
import { canConfirmRecoveryClose, canTakeRecoveryEvening, completeRecoveryEvening,
  confirmRecoveryClose, recoveryStatus } from '../engine/recovery.ts';
import type { RecoveryAuditOutcome } from './balance-audit-comparison.ts';
import { eveningResponse, type ResponseState } from './balance-audit-response.ts';

export type ChapterRecovery = Omit<RecoveryAuditOutcome, 'finalPhase'>;
export interface RecoveryAudit {
  chapter: ChapterRecovery;
  qualifyingSinceEntry: number;
}

export function recoveryChapterStats(): ChapterRecovery {
  return {
    confirmedSettlements: 0, crisisEntries: 0, crisisCleared: 0, bankruptcies: 0,
    reinvestmentsRestored: 0, firstRebuys: 0, shopShifts: 0, shopShiftIncome: 0,
    budgetWeeks: 0, saved: 0, adjusted: 0,
  };
}

export function confirmAuditRecoveryClose(account: Account, world: GameWorld, at: GameTime, replay: RecoveryAudit) {
  const close = account.days.at(-1);
  if (!close || close.day !== at.day || at.minute < TIME.afterClose || !canConfirmRecoveryClose(account, at)) return false;
  const startedEpisode = recoveryStatus(account, world, at).phase === 'grace';
  const firstNewEvent = account.recovery!.events.length;
  if (!confirmRecoveryClose(account, world, at)) throw new Error(`Eligible recovery close was rejected on ${close.date}`);
  replay.chapter.confirmedSettlements++;
  const events = account.recovery!.events.slice(firstNewEvent);
  if (startedEpisode && close.cash < 0 && close.total <= 0) replay.qualifyingSinceEntry++;
  if (events.some(event => event.kind === 'grace')) replay.qualifyingSinceEntry = 0;
  if (events.some(event => event.kind === 'bankrupt') && replay.qualifyingSinceEntry !== 5) {
    throw new Error(`Bankruptcy followed ${replay.qualifyingSinceEntry} subsequent crisis settlements on ${close.date}`);
  }
  return true;
}

export function recoveryEveningResponse(account: Account, world: GameWorld, at: GameTime, deadline: GameTime,
  response: ResponseState) {
  if (!account.retired) return eveningResponse(account, world, at, deadline, response);
  if (account.cash >= 0) return;
  const canWork = canTakeRecoveryEvening(account, world, at, deadline, 'shopShift');
  response.stats.incomeOpportunityDays += Number(canWork);
  if (response.policy === 'hold') return;
  const action = response.policy === 'income' ? 'shopShift' : 'budgetWeek';
  if (action === 'shopShift' ? !canWork : !canTakeRecoveryEvening(account, world, at, deadline, action)) return;

  sync(account, world, at);
  const cashBefore = account.cash;
  const settlementBefore = account.days.at(-1);
  const receipt = completeRecoveryEvening(account, world, at, deadline, action);
  if (!receipt) throw new Error(`Eligible evening activity was rejected on ${world.calendar.dateOf(at.day)}`);
  sync(account, world, receipt.to);
  const minutes = receipt.to.minute - at.minute;
  if (receipt.to.day !== at.day || minutes !== (action === 'shopShift' ? 120 : 30) ||
      receipt.cash !== (action === 'shopShift' ? 80_000 : 0) || account.cash - cashBefore !== receipt.cash ||
      account.days.at(-1) !== settlementBefore) {
    throw new Error(`Unbalanced evening activity on ${world.calendar.dateOf(at.day)}`);
  }
  return { ...receipt, minutes };
}

export function observeRecoveryLedgerEntry(account: Account, entry: LedgerEntry, chapter: ChapterRecovery) {
  if (entry.kind === 'living' && entry.saved) {
    const calendarDays = Number(entry.note?.split('일')[0]);
    const regularCost = livingCosts(account).livingPerDay * calendarDays;
    if (!Number.isSafeInteger(calendarDays) || entry.saved < 0 || -entry.amount + entry.saved !== regularCost) {
      throw new Error(`Living costs and savings do not reconcile on day ${entry.day}`);
    }
    chapter.saved += entry.saved;
  } else if (entry.kind === 'recoveryAdjustment') {
    chapter.adjusted += entry.amount;
  } else if (entry.kind === 'shopShift') {
    chapter.shopShiftIncome += entry.amount;
  }
}

export function finishRecoveryChapter(account: Account, world: GameWorld, at: GameTime, chapter: ChapterRecovery): RecoveryAuditOutcome {
  const events = account.recovery!.events.filter(event => event.age === account.lifeEventAge);
  chapter.crisisEntries = events.filter(event => event.kind === 'grace').length;
  chapter.crisisCleared = events.filter(event => event.kind === 'cleared').length;
  chapter.bankruptcies = events.filter(event => event.kind === 'bankrupt').length;
  chapter.reinvestmentsRestored = events.filter(event => event.kind === 'recovered').length;
  chapter.firstRebuys = events.filter(event => event.kind === 'rebuy').length;
  const shifts = events.filter(event => event.kind === 'shopShift');
  chapter.shopShifts = shifts.length;
  chapter.budgetWeeks = events.filter(event => event.kind === 'budgetWeek').length;
  if (shifts.reduce((total, event) => total + event.amount, 0) !== chapter.shopShiftIncome) {
    throw new Error(`Shop shift receipts do not reconcile at age ${account.lifeEventAge}`);
  }
  return { ...chapter, finalPhase: recoveryStatus(account, world, at).phase };
}
