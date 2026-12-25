import {
  BUNDLE_CARD_LIST, BUNDLE_CARDS, COWORKER_DINNER_ATTENDED, PERSONAL_LATE_LIFE_CARDS,
} from '../data/lifeStoryBundle.ts';
import { COWORKER_DINNER_ID, LIFE_CARDS } from '../data/lifeCards.ts';
import { MILESTONES } from '../data/milestones.ts';
import { LEGACY_REUNION_RELATIONSHIP_START, REUNION_RELATIONSHIP } from '../data/romanceStoryCopy.ts';
import { STORY_CARD_RULES, STORY_CARD_VARIANTS, STORY_CARDS, STORY_HIDDEN_CHOICES } from '../data/stories/index.ts';
import { TIME } from '../data/time.ts';
import type { LifeFact } from './chapterLife.ts';
import { addFlow, type Account } from './account/state.ts';
import { dateToEpochDay, epochDayToDate, weekday, type Calendar } from './calendar.ts';
import { advance, compareTime, playerStart, sleep, type GameTime } from './clock.ts';
import { blindDateRelationship, weekendAfter } from './blindDateWindows.ts';
import { isEmployed, noteRetireOfferApplication } from './employment.ts';
import { retireOfferContext, retireOfferWindow } from './earlyRetirement.ts';
import { RETIRE_OFFER_APPLY } from '../data/stories/earlyRetirement.ts';
import { specialDaysOf } from './conditions.ts';
import { CURRENT_LIFE_STORY_SET, type LifeStorySet } from './lifeVerification.ts';
import { proofRoomContext } from './proofRoomStory.ts';
import { canStartRelationship, isRomanceBundle, isRomanceFollowUp } from './romanceRelationships.ts';
import { shareholderEligible } from './shareholderStory.ts';
import { isNewStoryMarket, matchesStory } from './storyConditions.ts';

export type BundleStep = keyof typeof BUNDLE_CARDS;
export type BundleChoice = {
  [Step in BundleStep]: keyof (typeof BUNDLE_CARDS)[Step]['choices'];
}[BundleStep];

type BundleCard = (typeof BUNDLE_CARD_LIST)[BundleStep];
type BundleAction = BundleCard['choices'][string];

type Timing = { from: GameTime; until: GameTime; weekendDate?: string; bookingDate?: string };
export type BundleWindow = Timing & { step: BundleStep; card: BundleCard; choices: readonly BundleChoice[]; canReserve?: boolean };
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

/** 새 이야기(`src/data/stories/`)의 카드인지. 이 카드는 life-v3 시장으로 시작한 판에만 열린다. */
export function isStoryStep(step: string): boolean {
  return Object.hasOwn(STORY_CARDS, step);
}

const NEW_STORIES: ReadonlySet<string> = new Set(Object.values(STORY_CARDS).map(card => card.story));
/**
 * 주말 약속을 연애 이야기처럼 다루는 이야기. 주말 화면에서 다른 곳을 고르면 「가지 않음」이 남고,
 * 경마 화면과 일정표가 약속을 알린다. 연애 이야기와 새 이야기(life-v3에만 열린다)의 주말 장소다.
 */
export function isStoryAppointment(story: string): boolean {
  return isRomanceBundle(story) || NEW_STORIES.has(story);
}

/** 기록 ID의 앞부분. 나이가 다른 같은 장면은 카드 키가 달라도 같은 앞부분을 쓴다. */
export function bundleFactStep(step: BundleStep): string {
  return BUNDLE_CARD_LIST[step].factStep ?? step;
}

export function bundleFactId(step: BundleStep, outcome: BundleChoice | 'missed'): string {
  return `${bundleFactStep(step)}:${outcome}`;
}

function bundleStart(start: Exclude<BundleCard['start'], { weekendAfter: string } | { beforeWeekend: string } |
  { afterWeekend: string } | { fixed: string }>, startDay: number, deadline: GameTime, calendar: Calendar): number {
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

function calendarWeekend(calendar: Calendar, startDay: number, date: string) {
  const year = calendar.dateOf(startDay).slice(0, 4);
  const epochDay = dateToEpochDay(`${year}-${date}`);
  const saturday = epochDayToDate(epochDay + 6 - weekday(epochDay));
  const prior = playerStart(calendar, saturday).day - 1;
  if (prior < startDay) return weekendAfter(calendar, startDay);
  const from = { day: prior, minute: TIME.afterClose };
  return { from, until: sleep(from), weekendDate: saturday };
}

function pickTiming(card: BundleCard, startDay: number, deadline: GameTime, calendar: Calendar, start = card.start): Timing {
  const { minute, days, booking } = card;
  if ('fixed' in start) return {
    from: { day: calendar.indexOf(start.fixed), minute },
    until: { day: calendar.indexOf(start.end), minute: card.untilMinute ?? TIME.afterClose },
  };
  if ('weekendAfter' in start) return calendarWeekend(calendar, startDay, start.weekendAfter);
  if ('beforeWeekend' in start) {
    const { from, weekendDate } = calendarWeekend(calendar, startDay, start.beforeWeekend);
    return { from: { day: Math.max(startDay, from.day - days), minute }, until: from, bookingDate: weekendDate };
  }
  const day = 'afterWeekend' in start ? calendarWeekend(calendar, startDay, start.afterWeekend).until.day
    : bundleStart(start, startDay, deadline, calendar);
  return { from: { day, minute }, until: { day: day + days, minute: card.untilMinute ?? TIME.afterClose },
    ...(booking ? { bookingDate: calendarWeekend(calendar, startDay, booking).weekendDate } : {}) };
}

function bundleTiming(step: string, card: BundleCard, startDay: number, deadline: GameTime, calendar: Calendar,
  legacyReunion: boolean,
) {
  let dates = timings.get(calendar);
  if (!dates) {
    dates = new Map();
    timings.set(calendar, dates);
  }
  const key = `${step}:${startDay}:${deadline.day}:${deadline.minute}${legacyReunion ? ':legacy' : ''}`;
  const saved = dates.get(key);
  if (saved) return saved;
  const timing = pickTiming(card, startDay, deadline, calendar, legacyReunion ? LEGACY_REUNION_RELATIONSHIP_START : card.start);
  if (compareTime(timing.until, deadline) > 0) timing.until = deadline;
  dates.set(key, timing);
  return timing;
}

/**
 * 그 나이 묶음 카드가 뜨는 날(주말 약속 제외). 판의 기록과 상관없이 모든 카드를 센다.
 * 점심 내기(`src/engine/lunchBet.ts`)가 다른 이야기 카드와 같은 날 열리지 않게 쉬는 날을 고를 때 쓴다.
 */
export function bundleCardDays(age: number, startDay: number, deadline: GameTime, calendar: Calendar): number[] {
  return bundleCardOpenings(age, startDay, deadline, calendar).filter(opening => !opening.moved).map(opening => opening.day);
}

/**
 * 그 나이 묶음 카드가 열릴 수 있는 날(주말 약속 제외). 판의 기록과 상관없이 모든 카드와,
 * 새 이야기가 날을 옮기는 변형(`moved`, 희망퇴직하고 나간 판의 05-01)까지 센다. 이야기끼리 같은 날 겹치는지 볼 때 쓴다.
 */
export function bundleCardOpenings(age: number, startDay: number, deadline: GameTime, calendar: Calendar,
): { step: BundleStep; story: BundleCard['story']; day: number; moved: boolean }[] {
  return steps.flatMap(step => {
    const card = BUNDLE_CARD_LIST[step];
    if (card.age !== age) return [];
    const starts = [...card.variants ?? [], ...STORY_CARD_VARIANTS[step] ?? []].filter(variant => variant.start);
    return [undefined, ...starts].flatMap(variant => {
      const moved = variant ? storyStart(step, card, [], variant) : card;
      const timing = bundleTiming(variant ? `${step}:moved` : step, moved!, startDay, deadline, calendar, false);
      return timing.weekendDate || timing.from.day < startDay ? []
        : [{ step, story: card.story, day: timing.from.day, moved: !!variant }];
    });
  });
}

export function attendedCoworkerDinner(account: Pick<Account, 'startDay' | 'cards'>): boolean {
  return account.cards.some(card => card.card === COWORKER_DINNER_ID && card.day === account.startDay &&
    card.choice === 0 && !card.missed && !card.pending);
}

type BundleAccount = Pick<Account, 'startDay' | 'cards' | 'forks' | 'holdings' | 'ledger' | 'employment' | 'retired'> &
  Partial<Pick<Account, 'at'>>;

/** 조건 판정에 쓰는 기록. 저장된 기록에 소개팅 관계처럼 여러 기록으로 정해지는 값을 더한다. */
function storyContext(ids: readonly string[], age: number, account: BundleAccount, calendar: Calendar): string[] {
  const context = [...ids, `@blind-date:${blindDateRelationship(ids)}`, ...retireOfferContext(age, account, calendar, ids)];
  context.push(...proofRoomContext(age, account, calendar));
  // 45세 4월 카드에서 교제 중이던 판이 관계를 마쳤는지. 그 판에만 「내 집 열쇠」 문장이 나온다(3편 13절).
  if (ids.includes(APRIL_END) && blindDateRelationship(ids.filter(id => id !== APRIL_END)) === 'dating') context.push('@blind-date:april-dating');
  return context;
}
const APRIL_END = 'blind-date-april-end';

/** 새 이야기의 결말이 기존 카드를 다시 열거나 닫는지 */
function storyCardRule(step: string, context: readonly string[]): 'open' | 'close' | undefined {
  return STORY_CARD_RULES.find(rule => rule.steps.includes(step) && matchesStory(rule.when, context))?.rule;
}

function storyCard(
  step: string, card: BundleCard, context: readonly string[],
): { card: BundleCard; hidden: readonly string[] } {
  const variants = [...card.variants ?? [], ...STORY_CARD_VARIANTS[step] ?? []]
    .filter(variant => matchesStory(variant.when, context));
  if (!variants.length) return { card, hidden: [] };
  const choices: Record<string, BundleAction> = { ...card.choices };
  for (const variant of variants) {
    for (const [choice, copy] of Object.entries(variant.choices ?? {})) {
      if (choices[choice]) choices[choice] = { ...choices[choice], ...copy };
    }
  }
  const merged = variants.reduce<BundleCard>((next, variant) => ({
    ...next,
    ...(variant.title !== undefined && { title: variant.title }),
    ...(variant.text !== undefined && { text: variant.text }),
    ...(variant.missed !== undefined && { missed: variant.missed }),
    ...(variant.art !== undefined && { art: variant.art }),
    ...(variant.place !== undefined && { place: variant.place }),
  }), { ...card, choices });
  return { card: merged, hidden: variants.flatMap(variant => variant.hide ?? []) };
}

/** 맞는 변형 중 시작일을 옮기는 마지막 것을 카드에 적용한다. */
function storyStart(step: BundleStep, card: BundleCard, context: readonly string[],
  variant = [...card.variants ?? [], ...STORY_CARD_VARIANTS[step] ?? []]
    .filter(item => item.start && matchesStory(item.when, context)).at(-1),
): BundleCard | undefined {
  if (!variant?.start) return;
  return {
    ...card, start: variant.start,
    ...(variant.minute !== undefined && { minute: variant.minute }),
    ...(variant.days !== undefined && { days: variant.days }),
    ...(variant.untilMinute !== undefined && { untilMinute: variant.untilMinute }),
  } as BundleCard;
}

function windowsFor(
  age: number, account: BundleAccount, deadline: GameTime, ids: readonly string[], calendar: Calendar,
  storySet: LifeStorySet, newStories: boolean, at: GameTime | undefined,
): BundleWindow[] {
  const context = newStories ? storyContext(ids, age, account, calendar) : ids;
  const windows: BundleWindow[] = [];
  for (const step of steps) {
    const original = BUNDLE_CARD_LIST[step];
    const isStory = isStoryStep(step);
    if (isStory && (!newStories || original.when && !matchesStory(original.when, context))) continue;
    let card = original;
    const factStep = bundleFactStep(step);
    const rule = newStories ? storyCardRule(step, context) : undefined;
    if (card.age !== age || rule === 'close' || (storySet < 5 && isRomanceFollowUp(step)) ||
        card.requires && !card.requires.some(id => ids.includes(id)) ||
        rule !== 'open' && card.excludes?.some(id => ids.includes(id)) || card.dinner && !attendedCoworkerDinner(account) ||
        ids.some(id => id.startsWith(factStep + ':'))) continue;
    // 새 이야기가 기존 카드의 날짜를 옮기는 변형(희망퇴직한 판의 은퇴 소식). 옮긴 카드는 월급날 조건과 개인판 문장을 쓰지 않는다.
    const moved = newStories ? storyStart(step, card, context) : undefined;
    if (moved) card = moved;
    let timing = bundleTiming(moved ? `${step}:moved` : step, card, account.startDay, deadline, calendar,
      step === REUNION_RELATIONSHIP && storySet < 5);
    if (timing.from.day < account.startDay || compareTime(timing.from, timing.until) >= 0) continue;
    const salaryDay = !moved && 'payday' in original.start;
    const hasSalary = !salaryDay || !account.at || account.at.day < timing.from.day ||
      account.ledger.some(entry => entry.kind === 'salary' && entry.day === timing.from.day);
    const workStory = isEmployed(account) && hasSalary;
    if (salaryDay && !workStory && !PERSONAL_LATE_LIFE_CARDS[step]) continue;
    if (age === 55 && !moved && !workStory && PERSONAL_LATE_LIFE_CARDS[step]) {
      card = { ...original, ...PERSONAL_LATE_LIFE_CARDS[step] };
    }
    let hidden: readonly string[] = [];
    if (newStories) ({ card, hidden } = storyCard(step, card, context));
    if (isStory) {
      const story = retireOfferWindow(card, timing, account, age);
      if (!story) continue;
      ({ card, timing } = story);
    }
    const choices = Object.keys(card.choices).filter((choice): choice is BundleChoice => {
      const action = card.choices[choice]!;
      return (!action.requires || action.requires.some(id => ids.includes(id))) &&
        (!newStories || !hidden.includes(choice) && matchesStory(action.when, context)) &&
        !(choice === 'no' && timing.weekendDate && isStoryAppointment(card.story)) &&
        (choice !== 'dating' || canStartRelationship(card.story, ids, blindDateRelationship(ids) === 'dating'));
    });
    windows.push({ step, card, ...timing, choices,
      ...(step === 'shareholder-reservation' && { canReserve: shareholderEligible(account, calendar) }) });
  }
  if (!newStories) return windows;
  const hidden = hiddenStoryChoices(windows.filter(window => isStoryStep(window.step)), context, at);
  return hidden.length ? windows.map(window => isStoryStep(window.step) ? window
    : { ...window, choices: window.choices.filter(choice => !hidden.includes(choice)) }) : windows;
}

/** 이야기 도중 다른 카드에서 숨길 선택지. 그 이야기의 카드가 하나라도 아직 닫히지 않았을 때만 숨긴다. */
function hiddenStoryChoices(story: readonly BundleWindow[], context: readonly string[], at: GameTime | undefined): string[] {
  return STORY_HIDDEN_CHOICES.filter(rule => matchesStory(rule.when, context) &&
    story.some(window => window.card.story === rule.story && (!at || compareTime(at, window.until) < 0)))
    .map(rule => rule.choice);
}

export type StoryAutoFact = { id: string; text: string; day: number; window: BundleWindow };

/**
 * 새 이야기 카드가 시각만으로 남기는 기록: 창이 열릴 때의 숨은 값(`marks`)과 기한이 지난 카드의 `:missed`.
 * 클라이언트와 서버 재생이 같은 시각으로 부르면 같은 목록을 돌려준다. 이미 있는 기록은 다시 만들지 않는다.
 */
export function storyAutoFacts(
  age: number, account: BundleAccount, deadline: GameTime, ids: readonly string[], calendar: Calendar,
  at: GameTime | undefined = account.at,
): StoryAutoFact[] {
  if (!at || !isNewStoryMarket(calendar)) return [];
  const known = [...ids];
  const added: StoryAutoFact[] = [];
  for (let round = 0; round < 32; round++) {
    const context = storyContext(known, age, account, calendar);
    const next: StoryAutoFact[] = [];
    for (const window of windowsFor(age, account, deadline, known, calendar, CURRENT_LIFE_STORY_SET, true, at)) {
      if (!isStoryStep(window.step)) continue;
      if (compareTime(at, window.from) >= 0) {
        for (const mark of window.card.marks ?? []) {
          const prefix = mark.fact.slice(0, mark.fact.indexOf(':') + 1);
          if (known.some(id => id.startsWith(prefix)) || next.some(fact => fact.id.startsWith(prefix))) continue;
          if (matchesStory(mark.when, context)) next.push({ id: mark.fact, text: '', day: window.from.day, window });
        }
      }
      if (compareTime(at, window.until) >= 0) {
        next.push({ id: bundleFactId(window.step, 'missed'), text: window.card.missed ?? '', day: window.until.day, window });
      }
    }
    if (!next.length) break;
    for (const fact of next) {
      if (known.includes(fact.id)) continue;
      known.push(fact.id);
      added.push(fact);
    }
  }
  return added;
}

export function bundleWindows(
  age: number, account: BundleAccount, deadline: GameTime, ids: readonly string[], calendar: Calendar,
  storySet: LifeStorySet = CURRENT_LIFE_STORY_SET, at: GameTime | undefined = account.at,
): BundleWindow[] {
  if (!isNewStoryMarket(calendar)) return windowsFor(age, account, deadline, ids, calendar, storySet, false, at);
  const known = [...ids, ...storyAutoFacts(age, account, deadline, ids, calendar, at).map(fact => fact.id)];
  return windowsFor(age, account, deadline, known, calendar, storySet, true, at);
}

/** 소개팅 창처럼 묶음 카드 밖의 선택지에도 같은 숨김을 적용한다. */
export function storyHidesChoice(
  choice: string, age: number, account: BundleAccount, deadline: GameTime, ids: readonly string[], calendar: Calendar,
  at: GameTime | undefined = account.at,
): boolean {
  if (!isNewStoryMarket(calendar) || !STORY_HIDDEN_CHOICES.some(rule => rule.choice === choice)) return false;
  const known = [...ids, ...storyAutoFacts(age, account, deadline, ids, calendar, at).map(fact => fact.id)];
  const story = windowsFor(age, account, deadline, known, calendar, CURRENT_LIFE_STORY_SET, true, at)
    .filter(window => isStoryStep(window.step));
  return hiddenStoryChoices(story, storyContext(known, age, account, calendar), at).includes(choice);
}

export function bundleActive(window: BundleWindow, at: GameTime): boolean {
  return compareTime(at, window.from) >= 0 && compareTime(at, window.until) < 0;
}

export function resolveBundleChoice(
  window: BundleWindow, choice: BundleChoice, at: GameTime, deadline: GameTime, account?: Pick<Account, 'forks'>,
): BundleDecision | undefined {
  if (!bundleActive(window, at) || !window.choices.includes(choice)) return;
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
  return { id, ...(action.selected && { selectionId: `${bundleFactStep(window.step)}-selection:${choice}` }), minutes, to, action, cost, moves };
}

/** Applies the same cash and housing rules to the client draft and verified replay. */
export function applyBundleEffect(account: Account, step: BundleStep, decision: BundleDecision, at: GameTime) {
  if ((decision.cost > 0 && account.cash < decision.cost) || (decision.moves && livesInTwoRoom(account))) return false;
  if (decision.cost) addFlow(account, { ...at, kind: 'card', card: step, note: decision.action.label, amount: -decision.cost });
  if (decision.id === RETIRE_OFFER_APPLY) noteRetireOfferApplication(account, at);
  if (decision.moves) {
    const pending = account.forks?.find(fork => fork.id === roomMove.id && fork.pending);
    if (pending) Object.assign(pending, { pending: false, choice: 'yes' });
    else (account.forks ??= []).push({ id: roomMove.id, day: at.day, pending: false, choice: 'yes' });
  }
  return true;
}

/** 새 이야기 카드의 놓침은 `storyAutoFacts`가 맡는다. */
export function missedBundleWindows(windows: readonly BundleWindow[], at: GameTime) {
  return windows.flatMap(window => window.card.missed && !isStoryStep(window.step) && compareTime(at, window.until) >= 0
    ? [{ window, id: bundleFactId(window.step, 'missed'), at: window.until, text: window.card.missed }]
    : []);
}

export function declinedRomanceWeekends(windows: readonly BundleWindow[], at: GameTime) {
  return windows.flatMap(window => {
    const action = window.card.choices.no;
    return window.weekendDate && action && isStoryAppointment(window.card.story) && bundleActive(window, at)
      ? [{ window, id: bundleFactId(window.step, 'no'), text: action.fact }] : [];
  });
}
