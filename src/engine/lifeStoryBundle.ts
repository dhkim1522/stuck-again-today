import {
  BUNDLE_CARD_LIST, BUNDLE_CARDS, COWORKER_DINNER_ATTENDED,
} from '../data/lifeStoryBundle.ts';
import { COWORKER_DINNER_ID, LIFE_CARDS } from '../data/lifeCards.ts';
import { MILESTONES } from '../data/milestones.ts';
import { TIME } from '../data/time.ts';
import type { LifeFact } from './chapterLife.ts';
import { addFlow, type Account } from './account/state.ts';
import { dateToEpochDay, epochDayToDate, weekday, type Calendar } from './calendar.ts';
import { advance, compareTime, playerStart, sleep, type GameTime } from './clock.ts';
import { weekendAfter } from './blindDateWindows.ts';
import { specialDaysOf } from './conditions.ts';
import { shareholderEligible } from './shareholderStory.ts';

export type BundleStep = keyof typeof BUNDLE_CARDS;
export type BundleChoice = {
  [Step in BundleStep]: keyof (typeof BUNDLE_CARDS)[Step]['choices'];
}[BundleStep];

type BundleCard = (typeof BUNDLE_CARD_LIST)[BundleStep];
type BundleAction = BundleCard['choices'][string];

type Timing = { from: GameTime; until: GameTime; weekendDate?: string };
export type BundleWindow = Timing & { step: BundleStep; card: BundleCard; canReserve?: boolean };
export type BundleDecision = {
  id: string; selectionId?: string; minutes: number; to: GameTime; action: BundleAction; cost: number; moves: boolean;
};

const steps = Object.keys(BUNDLE_CARD_LIST) as BundleStep[];
const timings = new WeakMap<Calendar, Map<string, Timing>>();
const roomMove = MILESTONES.find(milestone => milestone.id === 'move-tworoom')!;
const dinner = LIFE_CARDS.find(card => card.id === COWORKER_DINNER_ID)!;

export function bundleFactIds(facts: readonly LifeFact[]): string[] {
  const ids = facts.map(fact => fact.id);
  if (facts.some(fact => fact.age === 29 && fact.storyId === COWORKER_DINNER_ID &&
      fact.id.startsWith('life-card-') && fact.text === `${dinner.title} · ${dinner.choices![0].label}`)) {
    ids.push(COWORKER_DINNER_ATTENDED);
  }
  return ids;
}

export function livesInTwoRoom(account: Pick<Account, 'forks'>) {
  return account.forks?.some(fork => fork.id === roomMove.id && fork.choice === 'yes') ?? false;
}

export const leaseMoveTerms = {
  cost: -(roomMove.yes.cash ?? 0),
  rentIncrease: roomMove.yes.rent ?? 0,
};

export function isBundleStep(value: unknown): value is BundleStep {
  return typeof value === 'string' && Object.hasOwn(BUNDLE_CARD_LIST, value);
}

export function isBundleChoice(step: BundleStep, value: unknown): value is BundleChoice {
  return typeof value === 'string' && Object.hasOwn(BUNDLE_CARD_LIST[step].choices, value);
}

export function bundleFactId(step: BundleStep, outcome: BundleChoice | 'missed'): string {
  return `${step}:${outcome}`;
}

function bundleStart(start: Exclude<BundleCard['start'], { weekendAfter: string } | { fixed: string }>, startDay: number, deadline: GameTime, calendar: Calendar): number {
  if ('afterStart' in start) return startDay + start.afterStart;
  if ('beforeDeadline' in start) return Math.max(startDay, deadline.day - start.beforeDeadline);
  if ('date' in start) {
    const year = calendar.dateOf(startDay).slice(0, 4);
    return playerStart(calendar, `${year}-${start.date}`).day;
  }

  const first = start.payday === 'first';
  for (let day = first ? startDay : deadline.day; day >= startDay && day <= deadline.day; day += first ? 1 : -1) {
    if (specialDaysOf(calendar, day, startDay).includes('payday')) return day;
  }
  return deadline.day + 1;
}

function bundleTiming(step: BundleStep, card: BundleCard, startDay: number, deadline: GameTime, calendar: Calendar) {
  let dates = timings.get(calendar);
  if (!dates) {
    dates = new Map();
    timings.set(calendar, dates);
  }
  const key = `${step}:${startDay}:${deadline.day}:${deadline.minute}`;
  const saved = dates.get(key);
  if (saved) return saved;
  if ('weekendAfter' in card.start) {
    const year = calendar.dateOf(startDay).slice(0, 4);
    const startEpoch = dateToEpochDay(`${year}-${card.start.weekendAfter}`);
    const saturday = startEpoch + 6 - weekday(startEpoch);
    const firstClose = playerStart(calendar, epochDayToDate(saturday)).day - 1;
    const from = { day: firstClose, minute: TIME.afterClose };
    const datesForWeekend = firstClose < startDay ? weekendAfter(calendar, startDay)
      : { from, until: sleep(from), weekendDate: epochDayToDate(saturday) };
    const until = compareTime(datesForWeekend.until, deadline) <= 0 ? datesForWeekend.until : deadline;
    const timing = { ...datesForWeekend, until };
    dates.set(key, timing);
    return timing;
  }
  const day = 'fixed' in card.start ? calendar.indexOf(card.start.fixed) : bundleStart(card.start, startDay, deadline, calendar);
  const from = { day, minute: card.minute };
  const end = {
    day: 'fixed' in card.start ? calendar.indexOf(card.start.end) : day + card.days,
    minute: card.untilMinute ?? TIME.afterClose,
  };
  const until = compareTime(end, deadline) <= 0 ? end : deadline;
  const timing = { from, until };
  dates.set(key, timing);
  return timing;
}

export function attendedCoworkerDinner(account: Pick<Account, 'startDay' | 'cards'>): boolean {
  return account.cards.some(card => card.card === COWORKER_DINNER_ID && card.day === account.startDay &&
    card.choice === 0 && !card.missed && !card.pending);
}

export function bundleWindows(
  age: number, account: Pick<Account, 'startDay' | 'cards' | 'forks' | 'holdings' | 'ledger'>, deadline: GameTime, ids: readonly string[], calendar: Calendar,
): BundleWindow[] {
  return steps.flatMap(step => {
    const card = BUNDLE_CARD_LIST[step];
    if (card.age !== age || card.requires && !card.requires.some(id => ids.includes(id)) ||
        card.excludes?.some(id => ids.includes(id)) || card.dinner && !attendedCoworkerDinner(account) ||
        ids.some(id => id.startsWith(step + ':'))) return [];
    const timing = bundleTiming(step, card, account.startDay, deadline, calendar);
    if (timing.from.day < account.startDay || compareTime(timing.from, timing.until) >= 0) return [];
    return [{ step, card, ...timing, ...(step === 'shareholder-reservation' && { canReserve: shareholderEligible(account, calendar) }) }];
  });
}

export function bundleActive(window: BundleWindow, at: GameTime): boolean {
  return compareTime(at, window.from) >= 0 && compareTime(at, window.until) < 0;
}

export function resolveBundleChoice(
  window: BundleWindow, choice: BundleChoice, at: GameTime, deadline: GameTime, account?: Pick<Account, 'forks'>,
): BundleDecision | undefined {
  if (!bundleActive(window, at) || !Object.hasOwn(window.card.choices, choice)) return;
  if (window.step === 'shareholder-reservation' && choice === 'reserve' && !window.canReserve) return;
  if (window.step === 'household-renewal' && choice === 'view' && account && livesInTwoRoom(account)) return;
  const moves = window.step === 'lease-contract' && choice === 'move';
  if (moves && account && livesInTwoRoom(account)) return;
  const action = window.card.choices[choice]!;
  const minutes = action.minutes ?? 0;
  const to = window.weekendDate ? sleep(at) : advance(at, minutes);
  if ((!window.weekendDate && to.day !== at.day) || compareTime(to, deadline) >= 0) return;
  const id = bundleFactId(window.step, choice);
  const cost = moves ? leaseMoveTerms.cost : action.cost ?? 0;
  return { id, ...(action.selected && { selectionId: `${window.step}-selection:${choice}` }), minutes, to, action, cost, moves };
}

/** Applies the same cash and housing rules to the client draft and verified replay. */
export function applyBundleEffect(account: Account, step: BundleStep, decision: BundleDecision, at: GameTime) {
  if ((decision.cost > 0 && account.cash < decision.cost) || (decision.moves && livesInTwoRoom(account))) return false;
  if (decision.cost) addFlow(account, { ...at, kind: 'card', card: step, note: decision.action.label, amount: -decision.cost });
  if (decision.moves) {
    const pending = account.forks?.find(fork => fork.id === roomMove.id && fork.pending);
    if (pending) Object.assign(pending, { pending: false, choice: 'yes' });
    else (account.forks ??= []).push({ id: roomMove.id, day: at.day, pending: false, choice: 'yes' });
  }
  return true;
}

export function missedBundleWindows(windows: readonly BundleWindow[], at: GameTime) {
  return windows.flatMap(window => window.card.missed && compareTime(at, window.until) >= 0
    ? [{ window, id: bundleFactId(window.step, 'missed'), at: window.until, text: window.card.missed }]
    : []);
}
