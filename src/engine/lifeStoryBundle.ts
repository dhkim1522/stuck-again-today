import {
  BUNDLE_CARD_LIST, BUNDLE_CARDS, COWORKER_DINNER_ATTENDED, PERSONAL_LATE_LIFE_CARDS, type DynamicStart, type Start, type StaticStart,
} from '../data/lifeStoryBundle.ts';
import { COWORKER_DINNER_ID, LIFE_CARDS } from '../data/lifeCards.ts';
import { MILESTONES } from '../data/milestones.ts';
import { LEGACY_REUNION_RELATIONSHIP_START, REUNION_RELATIONSHIP } from '../data/romanceStoryCopy.ts';
import { STORY_CARD_RULES, STORY_CARD_VARIANTS, STORY_CARDS, STORY_DEFERRALS, STORY_HIDDEN_CHOICES, STORY_YIELDS } from '../data/stories/index.ts';
import { BRIDGE_STORY } from '../data/stories/bridge.ts';
import { THREE_DAYS_DAWN_FACTS, THREE_DAYS_STORY } from '../data/stories/threeDays.ts';
import { TIME } from '../data/time.ts';
import type { LifeFact } from './chapterLife.ts';
import { addFlow, type Account } from './account/state.ts';
import { dateToEpochDay, epochDayToDate, weekday, type Calendar } from './calendar.ts';
import { advance, compareTime, playerStart, sleep, type GameTime } from './clock.ts';
import { blindDateRelationship, weekendAfter } from './blindDateWindows.ts';
import { bridgeContext, bridgePlan, type BridgeEnv, type BridgeOpening, type BridgePlan } from './bridgeStory.ts';
import { isEmployed, noteRetireOfferApplication } from './employment.ts';
import { retireOfferContext, retireOfferWindow } from './earlyRetirement.ts';
import { RETIRE_OFFER_APPLY } from '../data/stories/earlyRetirement.ts';
import { specialDaysOf } from './conditions.ts';
import { CURRENT_LIFE_STORY_SET, type LifeStorySet } from './lifeVerification.ts';
import { proofRoomContext } from './proofRoomStory.ts';
import { canStartRelationship, isRomanceBundle, isRomanceFollowUp } from './romanceRelationships.ts';
import { shareholderEligible } from './shareholderStory.ts';
import { hashKey } from './rng.ts';
import { isNewStoryMarket, matchesStory } from './storyConditions.ts';
import {
  THREE_DAYS_OUTFIT_CARD, THREE_DAYS_SPAN, threeDaysActive, threeDaysContext, threeDaysOutfit, threeDaysRebuy, threeDaysStart,
} from './threeDays.ts';
import type { WardrobeOutfitItem, WardrobeShopItemId } from '../data/wardrobeShop.ts';

export type BundleStep = keyof typeof BUNDLE_CARDS;
export type BundleChoice = {
  [Step in BundleStep]: keyof (typeof BUNDLE_CARDS)[Step]['choices'];
}[BundleStep];

type BundleCard = (typeof BUNDLE_CARD_LIST)[BundleStep];
type BundleAction = BundleCard['choices'][string];

type Timing = { from: GameTime; until: GameTime; weekendDate?: string; bookingDate?: string };
/** 사흘의 옷 길에서 내놓는 옷과 값, 지금 옷장에 있는지(`threeDaysOutfit`) */
type OutfitOffer = { item: WardrobeOutfitItem; value: number; owned: boolean };
export type BundleWindow = Timing & {
  step: BundleStep; card: BundleCard; choices: readonly BundleChoice[]; canReserve?: boolean; outfit?: OutfitOffer;
};
export type BundleDecision = {
  id: string; selectionId?: string; minutes: number; to: GameTime; action: BundleAction; cost: number; moves: boolean;
  outfit?: { kind: NonNullable<BundleAction['outfit']>; item: WardrobeOutfitItem; value: number };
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

export function bundleFactId(step: BundleStep, outcome: BundleChoice | 'missed' | 'closed'): string {
  return `${bundleFactStep(step)}:${outcome}`;
}

function bundleStart(start: Exclude<StaticStart, { weekendAfter: string } | { beforeWeekend: string } |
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

function isDynamicStart(start: Start): start is DynamicStart {
  return 'threeDays' in start || 'rebuy' in start || 'bridge' in start;
}

function pickTiming(card: BundleCard, startDay: number, deadline: GameTime, calendar: Calendar, start: StaticStart,
  booking: string | undefined = card.booking): Timing {
  const { minute, days } = card;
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
  const start = legacyReunion ? LEGACY_REUNION_RELATIONSHIP_START : card.start;
  if (isDynamicStart(start)) throw new Error(`${step}: 계좌로 정하는 시작일은 dynamicTiming으로 계산한다`);
  const timing = pickTiming(card, startDay, deadline, calendar, start);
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
 * 그 판의 큰일 뒤 장면(`src/data/stories/bridge.ts`)이 열리는 날. 사건과 기록으로 정해져 `bundleCardDays`에는 없다.
 * 점심 내기가 이 날도 쉬게 할 때 쓴다(8편 0절 가3). 날과 시각은 `bridgeCardTimes`.
 */
export function bridgeCardDays(
  age: number, account: BundleAccount, deadline: GameTime, ids: readonly string[], calendar: Calendar,
): number[] {
  return [...new Set(bridgeCardTimes(age, account, deadline, ids, calendar).map(time => time.day))];
}

/**
 * 그 판의 다 카드가 열리는(그날 결산을 봐야 정해지는 다4·다5는 열릴 수 있는) 때. 날 순서다.
 * 입력마다 계좌의 생활 카드 기록에 적고(`noteBridgeTimes`), 점심 내기와 생활 카드 시각이 그 기록을 읽는다.
 */
export function bridgeCardTimes(
  age: number, account: BundleAccount, deadline: GameTime, ids: readonly string[], calendar: Calendar,
): GameTime[] {
  if (!isNewStoryMarket(calendar)) return [];
  const context = storyContext(ids, age, account, calendar);
  const pending: GameTime[] = [];
  const plans = bridgePlan(age, account, deadline, context, calendar, bridgeEnv(age, account, deadline, context, calendar), pending);
  return [...[...plans.values()].flatMap(plan => 'from' in plan ? [plan.from] : []), ...pending]
    .sort((x, y) => x.day - y.day || x.minute - y.minute);
}

/**
 * 그 나이 묶음 카드가 열릴 수 있는 날과 시각(주말 약속 제외). 판의 기록과 상관없이 모든 카드와,
 * 새 이야기가 날을 옮기는 변형(`moved`, 희망퇴직하고 나간 판의 05-01)까지 센다. 이야기끼리 같은 날 겹치는지 볼 때 쓴다.
 * `account`를 주면 그 계좌의 사흘(이야기 2)이 여는 날과, 사흘 때문에 밀린 날(`STORY_DEFERRALS`)로 센다.
 */
export function bundleCardOpenings(age: number, startDay: number, deadline: GameTime, calendar: Calendar,
  account?: BundleAccount,
): { step: BundleStep; story: BundleCard['story']; day: number; minute: number; moved: boolean }[] {
  return steps.flatMap(step => {
    const card = BUNDLE_CARD_LIST[step];
    if (card.age !== age) return [];
    // 사흘처럼 계좌로 정하는 카드는 달력만으로 날을 알 수 없어 계좌가 없으면 세지 않는다
    if (isDynamicStart(card.start)) {
      const timing = account && dynamicTiming(card, card.start, account, deadline, calendar);
      return timing ? [{ step, story: card.story, day: timing.from.day, minute: timing.from.minute, moved: false }] : [];
    }
    const starts = [...card.variants ?? [], ...STORY_CARD_VARIANTS[step] ?? []].filter(variant => variant.start);
    return [undefined, ...starts].flatMap(variant => {
      const moved = variant ? storyStart(step, card, [], variant) : card;
      let timing: Timing | null = bundleTiming(variant ? `${step}:moved` : step, moved!, startDay, deadline, calendar, false);
      if (account && !variant && isStoryStep(step)) timing = deferredTiming(step, card, account, deadline, calendar, timing);
      return !timing || timing.weekendDate || timing.from.day < startDay ? []
        : [{ step, story: card.story, day: timing.from.day, minute: timing.from.minute, moved: !!variant }];
    });
  });
}

const deferredDays = new WeakMap<Calendar, Map<string, ReadonlySet<number>>>();

/**
 * 사흘 때문에 날을 옮긴 새 이야기 카드(`STORY_DEFERRALS`, `STORY_YIELDS`)가 이 계좌에서 새로 열리게 된 날.
 * 달력만 보는 일정(`bundleCardDays`)에는 없는 날이라, 점심 내기가 이 날도 쉰다(0편 5절 「다른 이야기 카드가 열리는 날」).
 */
export function deferredStoryDays(age: number, account: BundleAccount, deadline: GameTime, calendar: Calendar): ReadonlySet<number> {
  const first = threeDaysStart(account, calendar);
  if (first === undefined) return new Set();
  let cache = deferredDays.get(calendar);
  if (!cache) deferredDays.set(calendar, cache = new Map());
  const key = `${age}:${account.startDay}:${deadline.day}:${deadline.minute}:${first}`;
  const saved = cache.get(key);
  if (saved) return saved;
  const plain = new Set(bundleCardOpenings(age, account.startDay, deadline, calendar).map(open => `${open.step}:${open.day}`));
  const days = new Set(bundleCardOpenings(age, account.startDay, deadline, calendar, account)
    .filter(open => open.story !== THREE_DAYS_STORY && !plain.has(`${open.step}:${open.day}`)).map(open => open.day));
  cache.set(key, days);
  return days;
}

export function attendedCoworkerDinner(account: Pick<Account, 'startDay' | 'cards'>): boolean {
  return account.cards.some(card => card.card === COWORKER_DINNER_ID && card.day === account.startDay &&
    card.choice === 0 && !card.missed && !card.pending);
}

type BundleAccount = Pick<Account, 'startDay' | 'cards' | 'forks' | 'holdings' | 'ledger' | 'employment' | 'retired'> &
  Partial<Pick<Account, 'at' | 'recovery' | 'lifeEventAge' | 'lifeEventDays' | 'outfitSale' | 'days'>> & {
    /** 옷 상점에서 산 것 중 지금 가진 것. 장 진행 기록의 값이라 사흘의 옷 길을 판정할 때 부르는 쪽이 붙인다 */
    ownedWardrobe?: readonly WardrobeShopItemId[];
  };

/**
 * 조건 판정에 쓰는 기록. 저장된 기록에 소개팅 관계처럼 여러 기록으로 정해지는 값과,
 * 사흘·희망퇴직처럼 계좌에서 읽는 값(`threeDaysContext`, `retireOfferContext`)을 더한다.
 */
function storyContext(ids: readonly string[], age: number, account: BundleAccount, calendar: Calendar): string[] {
  const context = [
    ...ids, `@blind-date:${blindDateRelationship(ids)}`, ...threeDaysContext(account, calendar),
    ...retireOfferContext(age, account, calendar, ids), ...bridgeContext(account),
  ];
  context.push(...proofRoomContext(age, account, calendar));
  // 45세 4월 카드에서 교제 중이던 판이 관계를 마쳤는지. 그 판에만 「내 집 열쇠」 문장이 나온다(3편 13절).
  if (ids.includes(APRIL_END) && blindDateRelationship(ids.filter(id => id !== APRIL_END)) === 'dating') context.push('@blind-date:april-dating');
  return context;
}
const APRIL_END = 'blind-date-april-end';
/**
 * 그 카드가 열리는 날 회사에 다니는 판(`workStory`). 새 판 카드 글만 이 표시로 고른다(`src/data/stories/copyFixes.ts`).
 * 선택지 조건에는 쓰지 않는다. 55세 개인판 카드(`PERSONAL_LATE_LIFE_CARDS`)는 이 표시가 없어 그 글을 지킨다.
 */
export const WORK_STORY = '@work-story';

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
    ...(variant.warning !== undefined && { warning: variant.warning }),
    ...(variant.art !== undefined && { art: variant.art }),
    ...(variant.place !== undefined && { place: variant.place }),
    ...(variant.nextDay !== undefined && { nextDay: { ...next.nextDay, ...variant.nextDay } }),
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

/** 큰일 뒤의 장면 중 사건은 있었지만 열지 않은 것. 그 시각이 지나면 `<카드>:closed`를 남긴다 */
type ClosedBridge = { step: BundleStep; card: BundleCard; at: GameTime };

function windowsFor(
  age: number, account: BundleAccount, deadline: GameTime, ids: readonly string[], calendar: Calendar,
  storySet: LifeStorySet, newStories: boolean, at: GameTime | undefined, closed?: ClosedBridge[],
): BundleWindow[] {
  const context = newStories ? storyContext(ids, age, account, calendar) : ids;
  const windows: BundleWindow[] = [];
  let bridges: Map<string, BridgePlan> | undefined;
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
    const moved = newStories && !isDynamicStart(card.start) ? storyStart(step, card, context) : undefined;
    if (moved) card = moved;
    let timing: Timing | undefined | null;
    // 큰일 뒤의 장면은 사건의 날과 다른 카드의 날로 정한다. 그 카드에서 쓰는 사람과 숨은 기록도 함께 받는다
    let cardContext = context;
    let marks: BundleCard['marks'];
    if (card.story === BRIDGE_STORY) {
      bridges ??= bridgePlan(age, account, deadline, context, calendar, bridgeEnv(age, account, deadline, context, calendar));
      const plan = bridges.get(step);
      if (!plan) continue;
      if ('closed' in plan) {
        closed?.push({ step, card, at: plan.closed });
        continue;
      }
      timing = { from: plan.from, until: plan.until };
      cardContext = plan.context;
      marks = plan.marks;
    } else if (isDynamicStart(card.start)) timing = dynamicTiming(card, card.start, account, deadline, calendar);
    else {
      timing = bundleTiming(moved ? `${step}:moved` : step, card, account.startDay, deadline, calendar,
        step === REUNION_RELATIONSHIP && storySet < 5);
      if (isStory) timing = deferredTiming(step, card, account, deadline, calendar, timing);
    }
    if (!timing || timing.from.day < account.startDay || compareTime(timing.from, timing.until) >= 0) continue;
    const salaryDay = !moved && 'payday' in original.start;
    const openDay = timing.from.day;
    const hasSalary = !salaryDay || !account.at || account.at.day < openDay ||
      account.ledger.some(entry => entry.kind === 'salary' && entry.day === openDay);
    const workStory = isEmployed(account) && hasSalary;
    if (salaryDay && !workStory && !PERSONAL_LATE_LIFE_CARDS[step]) continue;
    if (age === 55 && !moved && !workStory && PERSONAL_LATE_LIFE_CARDS[step]) {
      card = { ...original, ...PERSONAL_LATE_LIFE_CARDS[step] };
    }
    let hidden: readonly string[] = [];
    if (newStories) ({ card, hidden } = storyCard(step, card, workStory ? [...cardContext, WORK_STORY] : cardContext));
    if (marks) card = { ...card, marks } as BundleCard;
    if (isStory) {
      const story = retireOfferWindow(card, timing, account, age);
      if (!story) continue;
      ({ card, timing } = story);
    }
    const choices = Object.keys(card.choices).filter((choice): choice is BundleChoice => {
      const action = card.choices[choice]!;
      return (!action.requires || action.requires.some(id => ids.includes(id))) &&
        (!newStories || !hidden.includes(choice) && matchesStory(action.when, cardContext)) &&
        !(choice === 'no' && timing.weekendDate && isStoryAppointment(card.story)) &&
        (choice !== 'dating' || canStartRelationship(card.story, ids, blindDateRelationship(ids) === 'dating'));
    });
    // 사흘의 카드는 본문과 기록에 내놓은 옷 이름(`{옷}`)을 쓴다. 올리기 전에는 옷장에서 고른 옷이다
    const outfit = card.story === THREE_DAYS_STORY ? threeDaysOutfit(account, calendar) : undefined;
    windows.push({ step, card, ...timing, choices,
      ...(step === 'shareholder-reservation' && { canReserve: shareholderEligible(account, calendar) }),
      ...(outfit && { outfit: { ...outfit, owned: account.ownedWardrobe?.includes(outfit.item.id) ?? false } }) });
  }
  if (!newStories) return windows;
  const hidden = hiddenStoryChoices(windows.filter(window => isStoryStep(window.step)), context, at);
  return hidden.length ? windows.map(window => isStoryStep(window.step) ? window
    : { ...window, choices: window.choices.filter(choice => !hidden.includes(choice)) }) : windows;
}

/**
 * 큰일 뒤의 장면이 피할 다른 카드의 날(`BridgeEnv`). 창은 `windowsFor`와 같은 계산이다.
 * 이야기 카드는 이미 기록이 있거나 지금 기록으로 열릴 것만, 기존 카드는 18시대에 열리는 것만 센다.
 */
function bridgeEnv(age: number, account: BundleAccount, deadline: GameTime, context: readonly string[], calendar: Calendar): BridgeEnv {
  const known = new Map<string, Timing | undefined>();
  const recorded = (step: BundleStep) => context.some(id => id.startsWith(`${bundleFactStep(step)}:`));
  function storyTiming(step: string): Timing | undefined {
    if (known.has(step)) return known.get(step);
    let result: Timing | undefined;
    const original = isBundleStep(step) && isStoryStep(step) ? BUNDLE_CARD_LIST[step] : undefined;
    if (original && original.age === age && original.story !== BRIDGE_STORY) {
      const moved = isDynamicStart(original.start) ? undefined : storyStart(step as BundleStep, original, context);
      const card = moved ?? original;
      const timing = isDynamicStart(card.start) ? dynamicTiming(card, card.start, account, deadline, calendar)
        : deferredTiming(step as BundleStep, card, account, deadline, calendar,
          bundleTiming(moved ? `${step}:moved` : step, card, account.startDay, deadline, calendar, false));
      if (timing && timing.from.day >= account.startDay && compareTime(timing.from, timing.until) < 0) {
        result = retireOfferWindow(card, timing, account, age)?.timing;
      }
    }
    known.set(step, result);
    return result;
  }
  const opening = (step: BundleStep, timing: Timing | undefined): BridgeOpening[] =>
    timing && !timing.weekendDate ? [{ step, story: BUNDLE_CARD_LIST[step].story, day: timing.from.day, minute: timing.from.minute }] : [];
  return {
    storyTiming,
    storyOpenings: () => steps.flatMap(step => {
      const card = BUNDLE_CARD_LIST[step];
      if (!isStoryStep(step) || card.age !== age || card.story === BRIDGE_STORY) return [];
      const likely = recorded(step) || (!card.when || matchesStory(card.when, context)) && storyCardRule(step, context) !== 'close';
      return likely ? opening(step, storyTiming(step)) : [];
    }),
    eveningOpenings: () => steps.flatMap(step => {
      const card = BUNDLE_CARD_LIST[step];
      if (isStoryStep(step) || card.age !== age || isDynamicStart(card.start) || card.minute < 18 * 60 || card.minute >= 19 * 60) return [];
      const likely = recorded(step) || (!card.requires || card.requires.some(id => context.includes(id))) &&
        !card.excludes?.some(id => context.includes(id));
      if (!likely) return [];
      const timing = bundleTiming(step, card, account.startDay, deadline, calendar, false);
      return timing.from.day >= account.startDay ? opening(step, timing) : [];
    }),
  };
}

/** 계좌로 정하는 시작일(`DynamicStart`)의 창. 사흘이 없거나 아직 다시 사지 않았으면 없다. 캐시하지 않는다 */
function dynamicTiming(card: BundleCard, start: DynamicStart, account: BundleAccount, deadline: GameTime, calendar: Calendar) {
  // 큰일 뒤의 장면은 카드 묶음 창(`windowsFor`)에서 `bridgePlan`으로 정한다
  if ('bridge' in start) return;
  const first = threeDaysStart(account, calendar);
  if (first === undefined) return;
  let day = first;
  if ('threeDays' in start) day += start.threeDays;
  else {
    const rebuy = threeDaysRebuy(account, calendar, start.after);
    if (!rebuy) return;
    day = rebuy.day + start.rebuy;
  }
  const timing: Timing = { from: { day, minute: card.minute }, until: { day: day + card.days, minute: card.untilMinute ?? TIME.afterClose } };
  if (compareTime(timing.until, deadline) > 0) timing.until = deadline;
  return timing;
}

function startDate(start: StaticStart): string | undefined {
  return 'date' in start ? start.date : 'weekendAfter' in start ? start.weekendAfter
    : 'beforeWeekend' in start ? start.beforeWeekend : 'afterWeekend' in start ? start.afterWeekend : undefined;
}

function shiftDate(calendar: Calendar, startDay: number, date: string, days: number) {
  const year = calendar.dateOf(startDay).slice(0, 4);
  return epochDayToDate(dateToEpochDay(`${year}-${date}`) + days).slice(5);
}

function shiftStart(start: StaticStart, calendar: Calendar, startDay: number, days: number): StaticStart {
  const shift = (date: string) => shiftDate(calendar, startDay, date, days);
  if ('date' in start) return { date: shift(start.date) };
  if ('weekendAfter' in start) return { weekendAfter: shift(start.weekendAfter) };
  if ('beforeWeekend' in start) return { beforeWeekend: shift(start.beforeWeekend) };
  if ('afterWeekend' in start) return { afterWeekend: shift(start.afterWeekend) };
  return start;
}

/**
 * 사흘과 겹친 새 이야기의 창(`STORY_DEFERRALS`). 첫 카드가 사흘 동안 열릴 판에만 옮긴다.
 * 그대로면 `timing`, 그 생애에 열지 않으면 `null`을 돌려준다. 이미 열린 카드(첫날 앞)는 원래 기한대로 둔다.
 */
function deferredTiming(step: BundleStep, card: BundleCard, account: BundleAccount, deadline: GameTime, calendar: Calendar,
  timing: Timing): Timing | null {
  const own = ownDeferred(step, card, account, deadline, calendar, timing);
  return own && yieldedTiming(step, card, account, deadline, calendar, own);
}

/**
 * `STORY_YIELDS`의 카드가 사흘로 밀린 다른 이야기의 카드와 같은 날이 되면 다음 거래일로 하루씩 민다.
 * 밀린 카드만 보므로 밀리지 않은 판의 날짜와 겹침 규칙은 그대로다. 열린 시각과 머무는 시간은 그대로 옮긴다.
 */
function yieldedTiming(step: BundleStep, card: BundleCard, account: BundleAccount, deadline: GameTime, calendar: Calendar,
  timing: Timing): Timing | null {
  const rule = STORY_YIELDS.find(item => item.story === card.story && item.age === card.age && item.steps.includes(step));
  if (!rule || threeDaysStart(account, calendar) === undefined) return timing;
  const busy = new Set<number>();
  for (const other of steps) {
    const item = BUNDLE_CARD_LIST[other];
    if (item.age !== card.age || item.story === card.story || !isStoryStep(other) || isDynamicStart(item.start)) continue;
    const original = bundleTiming(other, item, account.startDay, deadline, calendar, false);
    const moved = ownDeferred(other, item, account, deadline, calendar, original);
    if (moved && moved.from.day !== original.from.day) busy.add(moved.from.day);
  }
  let shift = 0;
  while (busy.has(timing.from.day + shift)) shift++;
  if (!shift) return timing;
  const from = { day: timing.from.day + shift, minute: timing.from.minute };
  const until = { day: timing.until.day + shift, minute: timing.until.minute };
  if (compareTime(from, deadline) >= 0) return null;
  return { ...timing, from, until: compareTime(until, deadline) > 0 ? deadline : until };
}

/** 그 카드의 이야기에 걸린 `STORY_DEFERRALS` 규칙만 적용한다 */
function ownDeferred(step: BundleStep, card: BundleCard, account: BundleAccount, deadline: GameTime, calendar: Calendar,
  timing: Timing): Timing | null {
  const rule = STORY_DEFERRALS.find(item => item.story === card.story && item.age === card.age);
  if (!rule || 'fixed' in card.start || isDynamicStart(card.start)) return timing;
  if (rule.mode === 'day') return dayDeferred(step, rule, account, deadline, calendar, timing);
  const first = threeDaysStart(account, calendar);
  if (first === undefined) return timing;
  const last = first + THREE_DAYS_SPAN - 1;
  const triggerStep = rule.trigger as BundleStep;
  const trigger = BUNDLE_CARD_LIST[triggerStep];
  const original = bundleTiming(triggerStep, trigger, account.startDay, deadline, calendar, false);
  if (original.from.day < first || original.from.day > last) return timing;
  if (rule.mode === 'after') {
    if (step !== triggerStep) return timing;
    const from = { day: last + 1, minute: card.minute };
    return compareTime(from, timing.until) < 0 ? { ...timing, from } : null;
  }
  const triggerStart = trigger.start as StaticStart;
  const triggerDate = startDate(triggerStart)!;
  const date = startDate(card.start);
  if (!date || date < triggerDate || (rule.through !== undefined && date > rule.through)) return timing;
  // 요일을 지켜 한 주씩 민다. 사흘은 네 거래일이라 많아야 두 주면 넘는다
  let days = 7;
  while (pickTiming(trigger, account.startDay, deadline, calendar, shiftStart(triggerStart, calendar, account.startDay, days)).from.day <= last) {
    days += 7;
    if (days > 28) return null;
  }
  if (rule.latest !== undefined && shiftDate(calendar, account.startDay, triggerDate, days) > rule.latest) return null;
  const booking = card.booking && shiftDate(calendar, account.startDay, card.booking, days);
  const moved = pickTiming(card, account.startDay, deadline, calendar, shiftStart(card.start, calendar, account.startDay, days), booking);
  if (compareTime(moved.until, deadline) > 0) moved.until = deadline;
  return moved;
}

/**
 * `day` 사흘 동안 열릴 카드를 사흘이 끝날 때까지 하루씩 민다. 열린 시각과 머무는 시간은 그대로다.
 * `then`의 카드는 앞 카드가 밀려 같은 날이나 그 뒤가 되면 앞 카드 다음 날로 함께 민다.
 */
function dayDeferred(step: BundleStep, rule: (typeof STORY_DEFERRALS)[number], account: BundleAccount, deadline: GameTime,
  calendar: Calendar, timing: Timing): Timing | null {
  const chain = [rule.trigger, ...rule.then ?? []] as BundleStep[];
  const index = chain.indexOf(step);
  if (index < 0) return timing;
  let previous: number | undefined;
  let shift = 0;
  for (const item of chain.slice(0, index + 1)) {
    const opens = bundleTiming(item, BUNDLE_CARD_LIST[item], account.startDay, deadline, calendar, false).from.day;
    let day = opens;
    while (threeDaysActive(account, calendar, day) || (previous !== undefined && day <= previous)) day++;
    previous = day;
    shift = day - opens;
  }
  if (!shift) return timing;
  const from = { day: timing.from.day + shift, minute: timing.from.minute };
  const until = { day: timing.until.day + shift, minute: timing.until.minute };
  if (compareTime(from, deadline) >= 0) return null;
  return { ...timing, from, until: compareTime(until, deadline) > 0 ? deadline : until };
}

/** 이야기 도중 다른 카드에서 숨길 선택지. 그 이야기의 카드가 하나라도 아직 닫히지 않았을 때만 숨긴다. */
function hiddenStoryChoices(story: readonly BundleWindow[], context: readonly string[], at: GameTime | undefined): string[] {
  return STORY_HIDDEN_CHOICES.filter(rule => matchesStory(rule.when, context) &&
    story.some(window => window.card.story === rule.story && (!at || compareTime(at, window.until) < 0)))
    .map(rule => rule.choice);
}

export type StoryAutoFact = { id: string; text: string; day: number; window: BundleWindow };

/** 표시(`marks`)의 `chance`에 쓰는 값. 판 시드와 기록 앞부분만으로 정해 0 이상 1 미만을 돌려준다. */
export function storyRoll(calendar: Pick<Calendar, 'lifeMarketSeed'>, prefix: string): number {
  return hashKey(calendar.lifeMarketSeed ?? '', 'story-mark', prefix) / 2 ** 32;
}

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
    const closed: ClosedBridge[] = [];
    for (const window of windowsFor(age, account, deadline, known, calendar, CURRENT_LIFE_STORY_SET, true, at, closed)) {
      if (!isStoryStep(window.step)) continue;
      let marked = false;
      if (compareTime(at, window.from) >= 0) {
        for (const mark of window.card.marks ?? []) {
          const prefix = mark.fact.slice(0, mark.fact.indexOf(':') + 1);
          if (known.some(id => id.startsWith(prefix)) || next.some(fact => fact.id.startsWith(prefix))) continue;
          if (!matchesStory(mark.when, context) || mark.chance !== undefined && storyRoll(calendar, prefix) >= mark.chance) continue;
          next.push({ id: mark.fact, text: '', day: window.from.day, window });
          marked = true;
        }
      }
      // 방금 남긴 표시가 이 카드를 닫을 수 있다(추첨에서 떨어진 판의 결제 카드). 놓침은 다음 바퀴에 다시 본다.
      if (!marked && compareTime(at, window.until) >= 0) {
        next.push({ id: bundleFactId(window.step, 'missed'), text: window.card.missed ?? '', day: window.until.day, window });
      }
    }
    // 큰일 뒤의 장면 중 열지 않은 것은 그 시각이 지나면 닫는다. 기록이 덜려 나간 뒤에도 다시 뜨지 않게 한다
    for (const item of closed) {
      if (compareTime(at, item.at) < 0) continue;
      const window: BundleWindow = { step: item.step, card: item.card, from: item.at, until: item.at, choices: [] };
      next.push({ id: bundleFactId(item.step, 'closed'), text: '', day: item.at.day, window });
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
  const offer = window.outfit;
  // 올리기와 팔기는 옷이 옷장에 있을 때, 되사기는 없을 때만(판 뒤 상점에서 다시 산 판에는 되살 것이 없다)
  if (action.outfit && (!offer || offer.owned !== (action.outfit !== 'buyback'))) return;
  const outfit = action.outfit && offer ? { kind: action.outfit, item: offer.item, value: offer.value } : undefined;
  const cost = moves ? leaseMoveTerms.cost
    : outfit ? (outfit.kind === 'sell' ? -outfit.value : outfit.kind === 'buyback' ? outfit.value : 0) : action.cost ?? 0;
  return { id, ...(action.selected && { selectionId: `${bundleFactStep(window.step)}-selection:${choice}` }), minutes, to, action, cost, moves,
    ...(outfit && { outfit }) };
}

/**
 * 옷 길의 선택 뒤 옷장(장 진행 기록의 `ownedWardrobe`). 팔면 빠지고 되사면 끝에 붙는다. 클라이언트와 서버 재생이 같이 쓴다.
 * 맞지 않는 상태(없는 옷을 팔거나 가진 옷을 되사기)면 없다.
 */
export function outfitWardrobeAfter(
  owned: readonly WardrobeShopItemId[], decision: Pick<BundleDecision, 'outfit'>,
): readonly WardrobeShopItemId[] | undefined {
  const outfit = decision.outfit;
  if (!outfit || outfit.kind === 'list') return owned;
  const has = owned.includes(outfit.item.id);
  if (outfit.kind === 'sell') return has ? owned.filter(id => id !== outfit.item.id) : undefined;
  return has ? undefined : [...owned, outfit.item.id];
}

/** Applies the same cash and housing rules to the client draft and verified replay. */
export function applyBundleEffect(account: Account, step: BundleStep, decision: BundleDecision, at: GameTime) {
  if ((decision.cost > 0 && account.cash < decision.cost) || (decision.moves && livesInTwoRoom(account))) return false;
  const outfit = decision.outfit;
  if (outfit?.kind === 'list') account.outfitSale = { item: outfit.item.id, value: outfit.value, day: at.day };
  if (outfit && outfit.kind !== 'list') {
    addFlow(account, {
      day: at.day, minute: at.minute, kind: 'card', card: THREE_DAYS_OUTFIT_CARD, wardrobeItem: outfit.item.id,
      note: `${outfit.item.label} ${outfit.kind === 'sell' ? '판매' : '되사기'}`, amount: -decision.cost,
    });
  } else if (decision.cost) addFlow(account, { ...at, kind: 'card', card: step, note: decision.action.label, amount: -decision.cost });
  if ((THREE_DAYS_DAWN_FACTS as readonly string[]).includes(decision.id)) account.dawnShift = at.day;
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
