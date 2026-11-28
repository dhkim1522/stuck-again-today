import {
  BUNDLE_CARD_LIST, BUNDLE_CARDS,
} from '../data/lifeStoryBundle.ts';
import { COWORKER_DINNER_ID } from '../data/lifeCards.ts';
import { TIME } from '../data/time.ts';
import type { Account } from './player.ts';
import type { Calendar } from './calendar.ts';
import { advance, compareTime, playerStart, type GameTime } from './clock.ts';
import { specialDaysOf } from './conditions.ts';

export type BundleStep = keyof typeof BUNDLE_CARDS;
export type BundleChoice = {
  [Step in BundleStep]: keyof (typeof BUNDLE_CARDS)[Step]['choices'];
}[BundleStep];

type BundleCard = (typeof BUNDLE_CARD_LIST)[BundleStep];
type BundleAction = BundleCard['choices'][string];

type Timing = { from: GameTime; until: GameTime };
export type BundleWindow = Timing & { step: BundleStep; card: BundleCard };

const steps = Object.keys(BUNDLE_CARD_LIST) as BundleStep[];
const timings = new WeakMap<Calendar, Map<string, Timing>>();

export function isBundleStep(value: unknown): value is BundleStep {
  return typeof value === 'string' && Object.hasOwn(BUNDLE_CARD_LIST, value);
}

export function isBundleChoice(step: BundleStep, value: unknown): value is BundleChoice {
  return typeof value === 'string' && Object.hasOwn(BUNDLE_CARD_LIST[step].choices, value);
}

export function bundleFactId(step: BundleStep, outcome: BundleChoice | 'missed'): string {
  return `${step}:${outcome}`;
}

function bundleStart(card: BundleCard, startDay: number, deadline: GameTime, calendar: Calendar): number {
  const start = card.start;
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
  const day = bundleStart(card, startDay, deadline, calendar);
  const from = { day, minute: card.minute };
  const end = { day: day + card.days, minute: card.untilMinute ?? TIME.afterClose };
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
  age: number, account: Pick<Account, 'startDay' | 'cards'>, deadline: GameTime, ids: readonly string[], calendar: Calendar,
): BundleWindow[] {
  return steps.flatMap(step => {
    const card = BUNDLE_CARD_LIST[step];
    if (card.age !== age || card.requires && !card.requires.some(id => ids.includes(id)) ||
        card.excludes?.some(id => ids.includes(id)) || card.dinner && !attendedCoworkerDinner(account) ||
        ids.some(id => id.startsWith(step + ':'))) return [];
    const timing = bundleTiming(step, card, account.startDay, deadline, calendar);
    return timing.from.day >= account.startDay && compareTime(timing.from, timing.until) < 0 ? [{ step, card, ...timing }] : [];
  });
}

export function bundleActive(window: BundleWindow, at: GameTime): boolean {
  return compareTime(at, window.from) >= 0 && compareTime(at, window.until) < 0;
}

export function resolveBundleChoice(
  window: BundleWindow, choice: BundleChoice, at: GameTime, deadline: GameTime,
): { id: string; selectionId?: string; minutes: number; to: GameTime; action: BundleAction } | undefined {
  if (!bundleActive(window, at) || !Object.hasOwn(window.card.choices, choice)) return;
  const action = window.card.choices[choice]!;
  const minutes = action.minutes ?? 0;
  const to = advance(at, minutes);
  if (to.day !== at.day || compareTime(to, deadline) >= 0) return;
  const id = bundleFactId(window.step, choice);
  return { id, ...(action.selected && { selectionId: `${window.step}-selection:${choice}` }), minutes, to, action };
}

export function missedBundleWindows(windows: readonly BundleWindow[], at: GameTime) {
  return windows.flatMap(window => window.card.missed && compareTime(at, window.until) >= 0
    ? [{ window, id: bundleFactId(window.step, 'missed'), at: window.until, text: window.card.missed }]
    : []);
}
