import { validHourlyRecord } from './hourlyJobReceipt.ts';
import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import { isRecoveryLifeMarket } from '../data/lifeMarkets.ts';
import { MONEY } from '../data/money.ts';
import { dateToEpochDay, epochDayToDate } from './calendar.ts';
import { RECOVERY } from '../data/recovery.ts';
import { TIME } from '../data/time.ts';
import { sellAt } from './account/credit.ts';
import { addFlow, type Account, type GameWorld } from './account/state.ts';
import { portfolio } from './account/valuation.ts';
import type { ChapterMarket } from './chapterProgress.ts';
import { advance, compareTime, type GameTime } from './clock.ts';

export type RecoveryEvening = 'budgetWeek' | 'shopShift';
export type RecoveryEventKind = 'grace' | 'cleared' | 'bankrupt' | 'recovered' | 'rebuy' | 'saving' | RecoveryEvening | 'designatedDrive';
export interface RecoveryEvent {
  kind: RecoveryEventKind;
  age: number;
  date: string;
  minute: number;
  amount: number;
  startMinute?: number;
  elapsedMs?: number;
  before?: number;
  liquidated?: number;
  adjusted?: number;
}
export interface RecoveryState {
  phase: 'normal' | 'grace' | 'repaying' | 'recovered';
  remaining: number | null;
  lastConfirmed?: number;
  budgetStart?: number;
  adjusted: number;
  saved: number;
  shifts: number;
  firstRebuy: boolean;
  events: RecoveryEvent[];
}

export function initializeRecovery(a: Account, market: ChapterMarket, previous?: Account) {
  if (!isRecoveryLifeMarket(market)) return;
  const state = previous?.recovery;
  if (state) {
    a.recovery = structuredClone(state);
    delete a.recovery.lastConfirmed;
    delete a.recovery.budgetStart;
  } else {
    a.recovery = { phase: 'normal', remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false, events: [] };
  }
}

export function recoveryStatus(a: Account, _world: GameWorld, _at: GameTime) {
  const state = a.recovery;
  const phase = state?.phase ?? 'normal';
  return {
    phase: (phase === 'normal' || phase === 'recovered') && a.cash < 0 ? 'shortfall' as const : phase,
    unpaid: Math.max(0, -a.cash), remaining: state?.remaining ?? null, adjusted: state?.adjusted ?? 0,
    saved: state?.saved ?? 0, shifts: state?.shifts ?? 0, firstRebuy: state?.firstRebuy ?? false,
  };
}

function event(a: Account, date: string, at: GameTime, kind: RecoveryEventKind, amount: number, detail?: Pick<RecoveryEvent, 'before' | 'liquidated' | 'adjusted'>) {
  a.recovery!.events.push({ kind, age: a.lifeEventAge!, date, minute: at.minute, amount, ...detail });
}

export function canConfirmRecoveryClose(a: Account, at: GameTime): boolean {
  const state = a.recovery;
  const day = a.days.at(-1);
  const finalDay = a.lifeEventDays === undefined ? Infinity : a.startDay + a.lifeEventDays - 1;
  return !!(state && at.day < finalDay && state.phase !== 'repaying' && day && day.day === at.day && day.cash < 0 && day.total <= 0 &&
    a.cash < 0 && state.lastConfirmed !== at.day && at.minute >= TIME.afterClose &&
    at.minute < TIME.forcedSleepMinute && compareTime(at, a.at) >= 0);
}

/** Wall-clock catch-up can clear a resolved crisis, but never consumes a grace day. */
export function resolveRecoveryAtClose(a: Account, date: string, at: GameTime, total: number) {
  const state = a.recovery;
  if (!state) return;
  if (state.phase === 'repaying' && a.cash >= 0) {
    state.phase = 'recovered';
    event(a, date, at, 'recovered', a.cash);
  } else if (state.phase === 'grace' && (a.cash >= 0 || total > 0)) {
    state.phase = state.events.some(e => e.kind === 'recovered') ? 'recovered' : 'normal';
    state.remaining = null;
    event(a, date, at, 'cleared', a.cash);
  }
}

export function confirmRecoveryClose(a: Account, world: GameWorld, at: GameTime): boolean {
  if (!canConfirmRecoveryClose(a, at) || portfolio(a, world, at).total > 0) return false;
  const state = a.recovery!;
  const date = world.calendar.dateOf(at.day);
  state.lastConfirmed = at.day;
  if (state.phase !== 'grace') {
    state.phase = 'grace';
    state.remaining = RECOVERY.graceCloses;
    event(a, date, at, 'grace', -a.cash);
    return true;
  }
  state.remaining = (state.remaining ?? RECOVERY.graceCloses) - 1;
  if (state.remaining > 0) return true;
  const before = -a.cash;
  let liquidated = 0;
  for (const [stock, { qty }] of Object.entries(a.holdings)) {
    liquidated += sellAt(a, at, stock, qty, world.day(at.day).stocks[stock]!.close).amount;
  }
  const residual = Math.max(0, -a.cash);
  const adjusted = state.events.some(e => e.kind === 'bankrupt') ? 0 : Math.floor(residual / RECOVERY.adjustmentDivisor);
  if (adjusted) addFlow(a, { ...at, kind: 'recoveryAdjustment', amount: adjusted });
  state.adjusted += adjusted;
  state.phase = 'repaying';
  state.remaining = null;
  event(a, date, at, 'bankrupt', residual - adjusted, { before, liquidated, adjusted });
  return true;
}

function covered(state: RecoveryState | undefined, epoch: number) {
  const start = state?.budgetStart;
  return start !== undefined && start <= epoch && epoch < start + RECOVERY.budgetDays;
}

export function isBudgetActive(a: Account, world: GameWorld, at: GameTime): boolean {
  return covered(a.recovery, world.calendar.epochDayOf(at.day));
}

export function budgetCoversRace(a: Account, world: GameWorld, at: GameTime): boolean {
  // The wager is placed this evening, for the weekend immediately following.
  return isBudgetActive(a, world, at) || covered(a.recovery, world.calendar.epochDayOf(at.day) + 1);
}

export function budgetSaving(a: Account, today: number, perDay: number) {
  const state = a.recovery;
  const start = state?.budgetStart;
  if (!state || start === undefined) return 0;
  const last = Math.min(today, start + RECOVERY.budgetDays - 1);
  const first = Math.max(a.livingPaidThrough + 1, start);
  const saved = Math.max(0, last - first + 1) * Math.min(RECOVERY.dailySaving, perDay);
  if (saved > 0) {
    state.saved += saved;
    event(a, epochDayToDate(today), { ...a.at, minute: MONEY.morningMinute }, 'saving', saved);
  }
  return saved;
}

export function canTakeRecoveryEvening(a: Account, world: GameWorld, at: GameTime, deadline: GameTime, action: RecoveryEvening): boolean {
  if (!a.recovery || at.day < a.startDay || at.day >= deadline.day || at.minute < TIME.afterClose ||
      at.minute >= RECOVERY.eveningCutoff || compareTime(at, a.at) < 0 || a.days.at(-1)?.day !== at.day) return false;
  if (action === 'shopShift' && !(a.lifeEventAge === 67 && a.retired)) return false;
  if (action === 'budgetWeek' && covered(a.recovery, world.calendar.epochDayOf(at.day) + 1)) return false;
  return !a.ledger.some(e => e.day === at.day && (e.kind === 'budgetWeek' || e.kind === 'designatedDrive' || e.kind === 'shopShift'));
}

export function completeRecoveryEvening(a: Account, world: GameWorld, at: GameTime, deadline: GameTime, action: RecoveryEvening) {
  if (!canTakeRecoveryEvening(a, world, at, deadline, action)) return;
  const shift = action === 'shopShift';
  const to = advance(at, shift ? RECOVERY.shiftMinutes : RECOVERY.budgetMinutes);
  const cash = shift ? RECOVERY.shiftPay : 0;
  addFlow(a, { ...to, kind: action, amount: cash });
  if (shift) a.recovery!.shifts++;
  else a.recovery!.budgetStart = world.calendar.epochDayOf(at.day) + 1;
  event(a, world.calendar.dateOf(at.day), to, action, cash);
  return { to, cash };
}

export function recordRecoveryBuy(a: Account, world: GameWorld, at: GameTime, amount: number) {
  const state = a.recovery;
  if (!state || state.firstRebuy || (state.phase !== 'recovered' &&
      !(state.phase === 'grace' && state.events.some(e => e.kind === 'recovered')))) return;
  state.firstRebuy = true;
  event(a, world.calendar.dateOf(at.day), at, 'rebuy', amount);
}

export function validRecoveryState(value: unknown): value is RecoveryState {
  if (!value || typeof value !== 'object') return false;
  const state = value as RecoveryState;
  const count = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0;
  const phases = ['normal', 'grace', 'repaying', 'recovered'];
  const kinds: RecoveryEventKind[] = ['grace', 'cleared', 'bankrupt', 'recovered', 'rebuy', 'saving', 'shopShift', 'budgetWeek', 'designatedDrive'];
  if (!phases.includes(state.phase) || !count(state.adjusted) || !count(state.saved) || !count(state.shifts) ||
      typeof state.firstRebuy !== 'boolean' || !Array.isArray(state.events) ||
      (state.lastConfirmed !== undefined && !count(state.lastConfirmed)) ||
      (state.budgetStart !== undefined && !Number.isSafeInteger(state.budgetStart)) ||
      (state.phase === 'grace' ? !count(state.remaining) || state.remaining! < 1 || state.remaining! > RECOVERY.graceCloses : state.remaining !== null)) return false;
  const stateKeys = ['phase', 'remaining', 'lastConfirmed', 'budgetStart', 'adjusted', 'saved', 'shifts', 'firstRebuy', 'events'];
  if (!Object.keys(state).every(key => stateKeys.includes(key))) return false;
  let phase: RecoveryState['phase'] = 'normal';
  let adjusted = 0;
  let shifts = 0;
  let firstRebuy = false;
  let bankruptcies = 0;
  let saved = 0;
  let budgetAllowance = 0;
  let latestBudget = -Infinity;
  let earlierDate = '';
  let earlierMinute = 0;
  let earlierAge = 0;
  let eveningDate = '';
  for (const e of state.events) {
    if (!e || !kinds.includes(e.kind) || ![29, 35, 45, 55, 67].includes(e.age) ||
        typeof e.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || e.date < earlierDate ||
        !Number.isFinite(Date.parse(e.date)) || new Date(e.date).toISOString().slice(0, 10) !== e.date ||
        !Number.isFinite(e.minute) || e.minute < TIME.wakeMinute || e.minute >= TIME.forcedSleepMinute ||
        !Number.isSafeInteger(e.amount)) return false;
    if (e.age < earlierAge || (e.date === earlierDate && e.minute < earlierMinute)) return false;
    const hourly = e.startMinute !== undefined || e.elapsedMs !== undefined;
    if (hourly && ((e.kind !== 'shopShift' && e.kind !== 'designatedDrive') ||
        !validHourlyRecord(e.startMinute, e.elapsedMs, e.minute, e.amount))) return false;
    if (e.kind === 'budgetWeek' || e.kind === 'shopShift' || e.kind === 'designatedDrive') {
      const duration = e.kind === 'budgetWeek' ? RECOVERY.budgetMinutes :
        e.kind === 'shopShift' ? RECOVERY.shiftMinutes : DESIGNATED_DRIVER.minutes;
      const start = hourly ? e.startMinute! : e.minute - duration;
      if (start < TIME.afterClose || start >= RECOVERY.eveningCutoff || eveningDate === e.date) return false;
      eveningDate = e.date;
    }
    earlierMinute = e.minute;
    earlierAge = e.age;
    const keys = ['kind', 'date', 'minute', 'age', 'amount'];
    if (hourly) keys.push('startMinute', 'elapsedMs');
    if (e.kind === 'bankrupt') keys.push('before', 'liquidated', 'adjusted');
    if (!Object.keys(e).every(key => keys.includes(key))) return false;
    earlierDate = e.date;
    switch (e.kind) {
      case 'grace':
        if (phase !== 'normal' && phase !== 'recovered' || e.amount <= 0) return false;
        phase = 'grace';
        break;
      case 'cleared':
        if (phase !== 'grace') return false;
        phase = bankruptcies ? 'recovered' : 'normal';
        break;
      case 'bankrupt':
        if (phase !== 'grace' || (e.before !== undefined && (!count(e.before) || e.before < e.amount + (e.adjusted ?? 0))) || !count(e.liquidated) || !count(e.adjusted) || e.amount < 0 ||
            (bankruptcies ? e.adjusted !== 0 : e.adjusted !== Math.floor((e.amount + e.adjusted!) / RECOVERY.adjustmentDivisor))) return false;
        adjusted += e.adjusted!;
        bankruptcies++;
        phase = 'repaying';
        break;
      case 'recovered':
        if (phase !== 'repaying' || e.amount < 0) return false;
        phase = 'recovered';
        break;
      case 'rebuy':
        if (!bankruptcies || firstRebuy || phase === 'repaying' || e.amount <= 0) return false;
        firstRebuy = true;
        break;
      case 'shopShift':
        if (e.age !== 67 || !hourly && e.amount !== RECOVERY.shiftPay) return false;
        shifts++;
        break;
      case 'saving':
        if (e.minute !== MONEY.morningMinute || e.amount <= 0 || e.amount > budgetAllowance ||
            dateToEpochDay(e.date) <= latestBudget) return false;
        saved += e.amount;
        budgetAllowance -= e.amount;
        break;
      case 'budgetWeek':
        if (e.amount !== 0 || dateToEpochDay(e.date) < latestBudget + RECOVERY.budgetDays) return false;
        latestBudget = dateToEpochDay(e.date);
        budgetAllowance = RECOVERY.budgetDays * RECOVERY.dailySaving;
        break;
      case 'designatedDrive':
        if (e.age === 67 || !hourly && e.amount !== DESIGNATED_DRIVER.pay) return false;
        break;
    }
  }
  return (state.budgetStart === undefined || state.budgetStart === latestBudget + 1) &&
    state.saved === saved && state.phase === phase && state.shifts === shifts && state.adjusted === adjusted && state.firstRebuy === firstRebuy;
}
