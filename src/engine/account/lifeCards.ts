import { lifeCardById } from '../../data/lifeCardCatalog.ts';
import { COWORKER_DINNER_FOLLOW_UP, COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE, FIRST_WEEK_STORIES, LIFE_CARDS, type LifeCard } from '../../data/lifeCards.ts';
import { LIFE_CARD_DAILY_CHANCE, LIFE_CARD_MINUTES } from '../../data/money.ts';
import { TIME } from '../../data/time.ts';
import { LUNCH_BET_RULES } from '../../data/stories/lunchBet.ts';
import { blindDateWindows, retirementWalkOpenings } from '../blindDateWindows.ts';
import type { Calendar } from '../calendar.ts';
import { CAREER_HANDOVER_ACCEPTED, careerWindow } from '../careerStory.ts';
import { chapterLifeBlock, chapterLifeDay, chapterLifeMinute, chapterLifeMinutesV3, lifeMinuteClear } from '../chapterEvents.ts';
import { compareTime, type GameTime } from '../clock.ts';
import { bundleCardOpenings } from '../lifeStoryBundle.ts';
import { isLunchScheduled, lunchBetOn } from '../lunchBet.ts';
import { soldMateMinutesOn } from '../soldStockMate.ts';
import { specialDaysOf } from '../conditions.ts';
import { isEmployed } from '../employment.ts';
import { Rng } from '../rng.ts';
import { isNewStoryMarket } from '../storyConditions.ts';
import { cardMatches } from './cardMatches.ts';
import { bridgeMinutesOn, noteCardChosen, noteCardShown } from './lifeCardLog.ts';
import { drawNewStoryCard, followUpDays, newStoryBlockOpens, newStoryChanceDay, newStorySpecialDay } from './lifeCardsV3Draw.ts';
import { addFlow, type Account, type CardShown, type GameWorld } from './state.ts';
import { conditionsFor } from './valuation.ts';

/** 그날 생활 카드가 뜨는 시각 (모두에게 같다) */
function cardMinute(seed: string, date: string): number {
  const r = Rng.of(seed, 'life-minute', date);
  return LIFE_CARD_MINUTES.from + Math.floor(r.next() * (LIFE_CARD_MINUTES.to - LIFE_CARD_MINUTES.from));
}

function drawCard(a: Account, world: GameWorld, day: number, minute: number, slots?: readonly number[]): CardShown | null {
  const date = world.calendar.dateOf(day);
  const t = { day, minute };
  if (isNewStoryMarket(world.calendar)) {
    const card = drawNewStoryCard(a, world, t, slots);
    return card ? showCard(a, world, t, date, card) : null;
  }
  const cond = conditionsFor(a, world, t);
  const rng = Rng.of(a.seed, 'life', date);
  const roll = rng.next();
  const pick = rng.next();
  const lastShown = new Map<string, number>();
  for (const c of a.cards) lastShown.set(c.card, c.day);
  const eligible = LIFE_CARDS.filter((card) => {
    if (card.weight <= 0 || (card.employedOnly && !isEmployed(a))) return false;
    const last = lastShown.get(card.id);
    if (last !== undefined && day - last < card.cooldown) return false;
    return cardMatches(card, cond);
  });
  const always = eligible.filter((c) => c.always);
  let pool: LifeCard[];
  if (always.length) pool = always;
  else if (a.lifeEventAge !== undefined || roll < LIFE_CARD_DAILY_CHANCE) pool = eligible;
  else return null;
  if (!pool.length) return null;
  const total = pool.reduce((s, c) => s + c.weight, 0);
  let r = pick * total;
  let card = pool[pool.length - 1]!;
  for (const c of pool) {
    r -= c.weight;
    if (r < 0) {
      card = c;
      break;
    }
  }
  return showCard(a, world, t, date, card);
}

function showCard(a: Account, world: GameWorld, t: GameTime, date: string, card: LifeCard): CardShown {
  let stock: string | undefined;
  if (card.text.includes('{stock}') || card.choices?.some((ch) => ch.effect === 'watchTip')) {
    // 친구가 찍어 주는 종목은 대개 작고 요동치는 종목
    const listed = world.listedOn(date);
    const risky = listed.filter((s) => s.character === 'theme' || s.character === 'dream' || s.character === 'penny');
    stock = Rng.of(a.seed, 'life-tip', date).pick(risky.length ? risky : listed).id;
  }
  return { key: `${date}:${card.id}`, card: card.id, ...t, stock, pending: !!card.choices };
}

/** newStory: 새 판(life-v3)이면 그 판의 글(lifeCardById) */
export function cardText(shown: CardShown, stockName: (id: string) => string, newStory = false): { title: string; text: string } {
  const card = lifeCardById(shown.card, newStory)!;
  const fill = (s: string) => s.replaceAll('{stock}', shown.stock ? stockName(shown.stock) : '');
  return { title: fill(card.title), text: fill(card.text) };
}

/** 고르는 카드에서 하나를 고른다 */
export function chooseCard(a: Account, key: string, choice: 0 | 1, t: GameTime): boolean {
  const shown = a.cards.find((c) => c.key === key && c.pending);
  if (!shown) return false;
  const card = lifeCardById(shown.card)!;
  if (card.employedOnly && !isEmployed(a)) return false;
  if (isFirstWeekCard(a, shown)) {
    if (compareTime(t, shown) < 0 || chosenFirstWeekCard(a, t.day)) return false;
    shown.chosenDay = t.day;
  }
  const ch = card.choices![choice];
  shown.pending = false;
  shown.choice = choice;
  noteCardChosen(a, shown, choice, t.day);
  if (ch.cash) {
    addFlow(a, { day: t.day, minute: t.minute, kind: 'card', amount: ch.cash, card: card.id, note: ch.label });
  }
  if (ch.effect === 'watchTip' && shown.stock && !a.watch.includes(shown.stock)) a.watch.push(shown.stock);
  return true;
}

/**
 * 일반 선택 카드는 다음 날 아침까지 고르지 않았으면 돈이 덜 드는 쪽(같으면 덤이 없는 쪽)으로 저절로 정한다.
 * 첫 주의 두 예정 카드는 다음 접속에서 직접 고를 때까지 남는다.
 * 창을 닫아 둔 사이의 카드가 다른 날 화면에 몰려 나오지 않게(금요일 모임 카드가 목요일에 뜨지 않게). 돈은 정한 때(그날 아침)에 나간다.
 */
export function missCards(a: Account, day: number, minute: number): void {
  for (const shown of a.cards) {
    if (!shown.pending || shown.day >= day || isFirstWeekCard(a, shown)) continue;
    const card = lifeCardById(shown.card);
    if (card?.employedOnly && a.employment && !isEmployed(a)) {
      shown.pending = false;
      shown.missed = true;
      continue;
    }
    if (!card?.choices) {
      shown.pending = false;
      continue;
    }
    const [x, y] = card.choices;
    const pick = x.cash !== y.cash ? (x.cash > y.cash ? 0 : 1) : x.effect && !y.effect ? 1 : 0;
    const ch = card.choices[pick];
    shown.pending = false;
    shown.choice = pick;
    shown.missed = true;
    if (ch.cash) addFlow(a, { day, minute, kind: 'card', amount: ch.cash, card: card.id, note: ch.label });
  }
}

export function pendingCards(a: Account): CardShown[] {
  return a.cards.filter(shown => shown.pending && (isEmployed(a) || !lifeCardById(shown.card)?.employedOnly));
}

const WEEK_TWO_MONITOR_OFFSET = 6;

function firstWeekStory(a: Account, day: number) {
  if (!a.firstWeekStories) return undefined;
  const offset = day - a.startDay;
  const monitor = FIRST_WEEK_STORIES[1];
  if (a.lifeEventAge !== undefined) {
    const oldMonitor = a.cards.some(card => card.card === monitor.card && card.day === a.startDay + monitor.offset);
    if (offset === WEEK_TWO_MONITOR_OFFSET) return oldMonitor ? undefined : monitor;
    if (offset === monitor.offset) return oldMonitor ? monitor : undefined;
  }
  return FIRST_WEEK_STORIES.find(story => story.offset === offset);
}

export function isFirstWeekCard(a: Account, card: CardShown): boolean {
  return firstWeekStory(a, card.day)?.card === card.card;
}

function fixedLifeCard(a: Account, day: number) {
  return a.firstDayDinner && day === a.startDay
    ? { card: COWORKER_DINNER_ID, minute: COWORKER_DINNER_MINUTE }
    : firstWeekStory(a, day);
}

function calendarLifeCard(a: Account, world: GameWorld, day: number, before: number): boolean {
  if (isNewStoryMarket(world.calendar)) return newStorySpecialDay(a, world, day, before);
  return LIFE_CARDS.some(card => {
    if (!card.always || card.weight <= 0 || (card.employedOnly && !isEmployed(a))) return false;
    if (a.cards.some(c => c.card === card.id && c.day < before && day - c.day < card.cooldown)) return false;
    const when = card.when;
    return (!when?.months || when.months.includes(Number(world.calendar.dateOf(day).slice(5, 7))))
      && (!when?.special || when.special.some(s => specialDaysOf(world.calendar, day, a.startDay).includes(s)));
  });
}

function chapterLifeCardDue(a: Account, world: GameWorld, day: number): boolean {
  const offset = day - a.startDay;
  const block = chapterLifeBlock(offset, a.lifeEventDays);
  if (!block) return false;
  const blockStart = a.startDay + block[0]!;
  const newStory = isNewStoryMarket(world.calendar);
  const prefer = newStory ? followUpDays(a) : undefined;
  const slots = block.map(offset => {
    const time = a.startDay + offset;
    return {
      offset,
      fixed: !!fixedLifeCard(a, time),
      used: a.cards.some(c => c.day === time),
      // 새 판은 날씨·특별한 날 카드가 뜰 수 있는 날도 먼저 잡는다(#50)
      special: calendarLifeCard(a, world, time, blockStart) || (newStory && newStoryChanceDay(a, world, time, blockStart)),
    };
  // 새 판: 이야기 카드 때문에 그날 띄울 자리가 없는 날은 빼고, 묶음의 다른 날에 띄운다
  }).filter(slot => !newStory || slot.fixed || slot.used || !storyFillsDay(a, world, a.startDay + slot.offset));
  if (!slots.some(slot => slot.offset === offset)) return false;
  const preferDay = prefer && ((offset: number) => prefer(a.startDay + offset));
  // 새 판은 묶음마다 많아야 한 장이고, 뒤 카드의 창에 든 날을 먼저 잡는다. 그날만의 카드나 뒤 카드가 있는 묶음은 늘 띄우고,
  // 나머지는 남은 카드와 남은 묶음을 견주어 쉬기도 한다(#50)
  const plan = preferDay && {
    limit: slots.some(slot => slot.special || preferDay(slot.offset)) || newStoryBlockOpens(a, world, blockStart, block.length) ? 1 : 0,
    prefer: preferDay,
  };
  return chapterLifeDay(a.seed, a.lifeEventAge!, offset, slots, { calendar: world.calendar, start: a.startDay }, plan);
}

function chosenFirstWeekCard(a: Account, day: number): CardShown | undefined {
  return a.cards.find((card) =>
    (card.chosenDay ?? card.day) === day && !card.pending && !card.missed && card.choice !== undefined && isFirstWeekCard(a, card),
  );
}

/** 미룬 첫 주 이야기는 출근 뒤에 먼저 만난다. 직접 고르는 이야기는 하루에 한 편이다. */
export function nextFirstWeekCard(a: Account, t: GameTime): CardShown | undefined {
  if (!a.firstWeekStories || t.minute < TIME.preOpen || chosenFirstWeekCard(a, t.day)) return undefined;
  return pendingCards(a).find(card => compareTime(card, t) <= 0 && isFirstWeekCard(a, card));
}

/** 장이 쉬는 날을 건너뛰고, 생활 이벤트에서 직접 고른 다음 거래일에 이어진다. */
export function lifeFollowUp(a: Account, day: number): string | undefined {
  const card = chosenFirstWeekCard(a, day - 1) ??
    a.cards.find((c) => c.card === COWORKER_DINNER_ID && c.day === day - 1 && !c.pending && !c.missed);
  if (!card) return;
  const workCard = lifeCardById(card.card)?.employedOnly;
  const changedWork = a.employment?.history.some(change => change.age === a.lifeEventAge && change.at.day === day);
  if (workCard && (!isEmployed(a) || changedWork)) return;
  const choice = card.choice;
  const story = firstWeekStory(a, card.day);
  return choice === 0 || choice === 1 ? (story?.followUp ?? COWORKER_DINNER_FOLLOW_UP)[choice] : undefined;
}

/** slots: 새 판에서 그날 카드를 띄울 수 있는 후보 시각. 뽑힌 카드가 지금 때에 맞지 않으면 다음 후보를 기다린다 */
function cardStep(a: Account, world: GameWorld, t: GameTime, date: string, scheduled?: string, slots?: readonly number[]): void {
  const story = scheduled ? lifeCardById(scheduled) : undefined;
  // Older retirement saves may already carry fixed first-week stories.
  if (story?.employedOnly && a.employment && !isEmployed(a)) return;
  const shown = story ? showCard(a, world, t, date, story) : drawCard(a, world, t.day, t.minute, slots);
  if (!shown) return;
  a.cards.push(shown);
  noteCardShown(a, world.calendar, shown);
  const card = lifeCardById(shown.card)!;
  if (!card.choices && card.cash) {
    addFlow(a, { ...t, kind: 'card', amount: card.cash, card: card.id, note: card.label });
  }
}

export function restoreMovedStory(a: Account, world: GameWorld, from: GameTime): void {
  // 저녁에 나오던 버전에서 같은 날 출근 뒤 기록을 이어 열면 옮겨진 카드도 준비한다.
  const moved = firstWeekStory(a, from.day);
  if (moved && from.minute >= moved.minute && !a.cards.some(c => c.day === from.day &&
    (a.lifeEventAge !== undefined || c.card === moved.card))) {
    cardStep(a, world, { day: from.day, minute: moved.minute }, world.calendar.dateOf(from.day), moved.card);
  }
}

/** 장의 마지막 시각. `lifeEventDays`가 없는 옛 저장은 없다 */
function chapterEnd(a: Account): GameTime | undefined {
  return a.lifeEventDays === undefined ? undefined : { day: a.startDay + a.lifeEventDays - 1, minute: TIME.afterClose };
}

const fixedOpenings = new WeakMap<Calendar, Map<string, Map<number, number[]>>>();

/**
 * 새 판: 달력만으로 정해지는 이야기 카드가 열리는 날과 시각. 묶음 카드는 변형까지, 연애·직장 이야기는 판의 기록이 없을 때의 창과
 * 55세 인수인계(17:00)와 새 판 55세 저녁 산책(19:00, 기록과 상관없이 열릴 수 있는 날 모두)을 센다. 생활 카드는 판의 기록을 받지 않으므로 기록에 따라 갈리는 카드는 모두 세는 상위 집합이다.
 */
function calendarOpenings(age: number, startDay: number, deadline: GameTime, calendar: Calendar): Map<number, number[]> {
  let cache = fixedOpenings.get(calendar);
  if (!cache) fixedOpenings.set(calendar, cache = new Map());
  const key = `${age}:${startDay}:${deadline.day}`;
  const saved = cache.get(key);
  if (saved) return saved;
  const days = new Map<number, number[]>();
  const add = (at: GameTime) => days.set(at.day, [...days.get(at.day) ?? [], at.minute]);
  for (const opening of bundleCardOpenings(age, startDay, deadline, calendar)) add(opening);
  for (const w of blindDateWindows(age, startDay, deadline, [], calendar)) if (!w.weekendDate) add(w.from);
  for (const at of retirementWalkOpenings(age, startDay, deadline, calendar)) add(at);
  const careers = [careerWindow(age, startDay, deadline, [], calendar),
    age === 55 ? careerWindow(age, startDay, deadline, [CAREER_HANDOVER_ACCEPTED], calendar) : undefined];
  for (const w of careers) if (w) add(w.from);
  cache.set(key, days);
  return days;
}

/**
 * 새 판: 그날 이야기 카드가 열리는(열릴 수 있는) 시각. 달력으로 정해지는 카드에 계좌로 정해지는 카드(사흘, 사흘 때문에 밀린 날)와
 * 입력마다 적어 둔 다 카드(`noteBridgeTimes`)를 더한다.
 * lunch: 점심 내기(12:10). 'now'는 지금 계좌로 본 그날 일정, 'any'는 일정과 상관없이 센다(후보 시각을 고를 때).
 * 'none'은 점심 내기와 「판 종목을 산 동기」를 뺀 다른 이야기 시각만 본다(동기 장면이 비킬 곳을 찾을 때).
 * 동기 장면(12:20·15:40)은 매도 때 정한 일정이라 'now'와 'any'가 같이 센다.
 */
function storyOpenings(a: Account, world: GameWorld, day: number, lunch: 'now' | 'any' | 'none'): number[] {
  const deadline = chapterEnd(a);
  if (!deadline) return [];
  const minutes = [...calendarOpenings(a.lifeEventAge!, a.startDay, deadline, world.calendar).get(day) ?? []];
  for (const opening of bundleCardOpenings(a.lifeEventAge!, a.startDay, deadline, world.calendar, a)) {
    if (opening.day === day) minutes.push(opening.minute);
  }
  minutes.push(...bridgeMinutesOn(a, day));
  if (lunch === 'any' || (lunch === 'now' && (lunchBetOn(a, day) || isLunchScheduled(a, world, day)))) {
    minutes.push(LUNCH_BET_RULES.offerMinute);
  }
  if (lunch !== 'none') minutes.push(...soldMateMinutesOn(a, day));
  return minutes;
}

/** 새 판: 그날 점심 내기와 동기 장면을 뺀 다른 이야기 카드 시각. 동기 장면이 이 근처면 쉰다 */
export function otherStoryMinutes(a: Account, world: GameWorld, day: number): number[] {
  return storyOpenings(a, world, day, 'none');
}

/** 새 판: 달력으로 정해지는 이야기 카드만으로도 그날 생활 카드를 띄울 시각이 남지 않는다 */
function storyFillsDay(a: Account, world: GameWorld, day: number): boolean {
  const deadline = chapterEnd(a);
  const openings = deadline && calendarOpenings(a.lifeEventAge!, a.startDay, deadline, world.calendar).get(day);
  if (!openings) return false;
  const date = world.calendar.dateOf(day);
  return !chapterLifeMinutesV3(a.seed, date, openings).some(minute => lifeMinuteClear(minute, openings));
}

/**
 * 그날의 생활 카드 차례. 새 판은 이야기 카드가 열리는 시각의 앞뒤 `storyGap`분을 피해 그날 안의 다음 빈 시각에 띄운다.
 * 후보 시각마다 차례를 두고, 그 시각의 계좌로 비어 있는지 본다. 그래서 동기화를 어떻게 나눠 불러도 같은 시각에 뜬다.
 * 뽑힌 카드가 글에 맞는 때(data/lifeCardTimes.ts)가 아니면 그날의 다음 후보 시각까지 기다린다.
 */
export function scheduledCardSteps(a: Account, world: GameWorld, day: number): { minute: number; run: () => void }[] {
  const step = scheduledCardStep(a, world, day);
  if (a.lifeEventAge === undefined || fixedLifeCard(a, day) || !isNewStoryMarket(world.calendar)) return [step];
  const date = world.calendar.dateOf(day);
  const candidates = chapterLifeMinutesV3(a.seed, date, storyOpenings(a, world, day, 'any'));
  return candidates.map(minute => ({
    minute,
    run: () => {
      const openings = storyOpenings(a, world, day, 'now');
      if (!chapterLifeCardDue(a, world, day) || !lifeMinuteClear(minute, openings)) return;
      cardStep(a, world, a.at, date, undefined, candidates.filter(m => lifeMinuteClear(m, openings)));
    },
  }));
}

/** 그날 생활 카드가 처음 뜰 수 있는 시각(측정 도구용). 새 판에서 이야기 카드를 피해 옮기는 것은 `scheduledCardSteps` */
export function scheduledCardStep(a: Account, world: GameWorld, day: number) {
  const date = world.calendar.dateOf(day);
  const story = fixedLifeCard(a, day);
  const lifePacing = a.lifeEventAge !== undefined;
  const minute = story?.minute ?? (lifePacing ? chapterLifeMinute(a.seed, date) : cardMinute(a.seed, date));
  return {
    minute,
    run: () => {
      if (!lifePacing || chapterLifeCardDue(a, world, day)) cardStep(a, world, a.at, date, story?.card);
    },
  };
}
