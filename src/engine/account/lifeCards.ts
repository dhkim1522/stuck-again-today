import { COWORKER_DINNER_FOLLOW_UP, COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE, FIRST_WEEK_STORIES, LIFE_CARDS, type LifeCard } from '../../data/lifeCards.ts';
import { LIFE_CARD_DAILY_CHANCE, LIFE_CARD_MINUTES } from '../../data/money.ts';
import { TIME } from '../../data/time.ts';
import { chapterLifeBlock, chapterLifeDay, chapterLifeMinute } from '../chapterEvents.ts';
import { compareTime, type GameTime } from '../clock.ts';
import { specialDaysOf, type TodayConditions } from '../conditions.ts';
import { isEmployed } from '../employment.ts';
import { Rng } from '../rng.ts';
import { addFlow, type Account, type CardShown, type GameWorld } from './state.ts';
import { conditionsFor } from './valuation.ts';

function cardMatches(card: LifeCard, c: TodayConditions): boolean {
  const w = card.when;
  if (!w) return true;
  if (w.months && !w.months.includes(Number(c.date.slice(5, 7)))) return false;
  if (w.weekdays && !w.weekdays.includes(c.weekday)) return false;
  if (w.season && !w.season.includes(c.season)) return false;
  if (w.weather && !w.weather.includes(c.weather)) return false;
  if (w.special && !w.special.some((s) => c.special.includes(s))) return false;
  if (w.mood && !w.mood.includes(c.account)) return false;
  if (w.event && !w.event.some((e) => c.events.ongoing.some((o) => o.template === e) || c.events.today.some((n) => n.template === e))) return false;
  return true;
}

/** 그날 생활 카드가 뜨는 시각 (모두에게 같다) */
function cardMinute(seed: string, date: string): number {
  const r = Rng.of(seed, 'life-minute', date);
  return LIFE_CARD_MINUTES.from + Math.floor(r.next() * (LIFE_CARD_MINUTES.to - LIFE_CARD_MINUTES.from));
}

function drawCard(a: Account, world: GameWorld, day: number, minute: number): CardShown | null {
  const date = world.calendar.dateOf(day);
  const t = { day, minute };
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

export function cardText(shown: CardShown, stockName: (id: string) => string): { title: string; text: string } {
  const card = LIFE_CARDS.find((c) => c.id === shown.card)!;
  const fill = (s: string) => s.replaceAll('{stock}', shown.stock ? stockName(shown.stock) : '');
  return { title: fill(card.title), text: fill(card.text) };
}

/** 고르는 카드에서 하나를 고른다 */
export function chooseCard(a: Account, key: string, choice: 0 | 1, t: GameTime): boolean {
  const shown = a.cards.find((c) => c.key === key && c.pending);
  if (!shown) return false;
  const card = LIFE_CARDS.find((c) => c.id === shown.card)!;
  if (card.employedOnly && !isEmployed(a)) return false;
  if (isFirstWeekCard(a, shown)) {
    if (compareTime(t, shown) < 0 || chosenFirstWeekCard(a, t.day)) return false;
    shown.chosenDay = t.day;
  }
  const ch = card.choices![choice];
  shown.pending = false;
  shown.choice = choice;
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
    const card = LIFE_CARDS.find((c) => c.id === shown.card);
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
  return a.cards.filter(shown => shown.pending && (isEmployed(a) || !LIFE_CARDS.find(card => card.id === shown.card)?.employedOnly));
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
  return chapterLifeDay(a.seed, a.lifeEventAge!, offset, block.map(offset => {
    const time = a.startDay + offset;
    return {
      offset,
      fixed: !!fixedLifeCard(a, time),
      used: a.cards.some(c => c.day === time),
      special: calendarLifeCard(a, world, time, blockStart),
    };
  }), { calendar: world.calendar, start: a.startDay });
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
  const workCard = LIFE_CARDS.find(item => item.id === card.card)?.employedOnly;
  const changedWork = a.employment?.history.some(change => change.age === a.lifeEventAge && change.at.day === day);
  if (workCard && (!isEmployed(a) || changedWork)) return;
  const choice = card.choice;
  const story = firstWeekStory(a, card.day);
  return choice === 0 || choice === 1 ? (story?.followUp ?? COWORKER_DINNER_FOLLOW_UP)[choice] : undefined;
}

function cardStep(a: Account, world: GameWorld, t: GameTime, date: string, scheduled?: string): void {
  const story = scheduled ? LIFE_CARDS.find((card) => card.id === scheduled) : undefined;
  // Older retirement saves may already carry fixed first-week stories.
  if (story?.employedOnly && a.employment && !isEmployed(a)) return;
  const shown = story ? showCard(a, world, t, date, story) : drawCard(a, world, t.day, t.minute);
  if (!shown) return;
  a.cards.push(shown);
  const card = LIFE_CARDS.find((c) => c.id === shown.card)!;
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
