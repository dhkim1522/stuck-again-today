// 새 판(life-v3)의 생활 카드 추첨. 기존 판의 추첨(lifeCards.ts drawCard)은 건드리지 않는다.
// 규칙의 근거: docs/game-2.0/revamp/life-cards-v3.md, 연결 결정은 handoff/features/v2-1-life-cards.md
//
// - 후보는 기존 카드 가운데 LEGACY_CARD_RANGES에 나이 범위가 있는 것과 새 카드(LIFE_CARDS_V3) 전부다.
// - 나이, 평생 한 번·한 나이 한 번, 쉬는 간격, 차·연애·재직·근속 조건, 앞 카드를 거른다.
// - 그날만의 카드(always)가 아니면 한 나이에 한 번이고, 그 인생에서 아직 안 나온 카드를 먼저 뽑는다(1회차 재주행 가4).
// - 같은 나이 안의 뒤 카드(span:'chapter')는 앞 카드를 직접 고른 날부터 정해진 거래일 사이에만 뜨고,
//   그 사이의 카드 날에는 다른 카드보다 먼저 뜬다. 앞 카드는 그 나이에 뒤 카드가 뜰 거래일이 남을 때만 뽑는다.
// - 한 해에 고르게 띄운다(#50). 묶음(5거래일)마다 남은 카드와 남은 기간을 견주어 이번 묶음에 띄울지 정하고
//   (newStoryBlockOpens), 날씨·특별한 날 카드와 달·계절이 곧 끝나는 카드를 먼저 뽑는다(pickNewStoryCard).
import { SEASONS } from '../../data/conditions.ts';
import { LIFE_CARDS, type LifeCard } from '../../data/lifeCards.ts';
import { FROM_35_NEW, LEGACY_CARD_RANGES, LIFE_CARD_TENURE_DAYS, LIFE_CARDS_V3, type LifeCardFollow, type LifeCardTenure } from '../../data/lifeCardsV3.ts';
import { weekday, type Calendar } from '../calendar.ts';
import type { GameTime } from '../clock.ts';
import { specialDaysOf, weatherBookOf } from '../conditions.ts';
import { PROOF_ROOM_QUIET_CARDS } from '../../data/stories/proofRoom.ts';
import { isEmployed } from '../employment.ts';
import { proofRoomPausesLunch } from '../proofRoomStory.ts';
import { quietAfterBigEvent } from '../quietDays.ts';
import { Rng } from '../rng.ts';
import { cardMatches } from './cardMatches.ts';
import { lifeCardTimeFits, lifeCardTimeOpen } from './lifeCardTime.ts';
import { boughtCar, lifeCardLog, type LifeCardLog } from './lifeCardLog.ts';
import type { Account, GameWorld } from './state.ts';
import { conditionsFor } from './valuation.ts';

/**
 * 한 나이에 같은 카드가 뜨는 최다 횟수. 간격 85는 한 해 세 번을 뜻하지만 한 나이가 261~262거래일이라
 * 0·85·170·255일째에 네 번 뜰 수 있다. 데이터의 간격은 그대로 두고 여기서 막는다.
 */
export const MAX_SHOWS_PER_AGE = 3;

/** 앞 카드를 뽑을 때, 뒤 카드의 창이 열리는 날 뒤로 더 남아 있어야 하는 거래일 */
export const FOLLOW_UP_SLACK_DAYS = 20;

interface PoolEntry {
  card: LifeCard;
  ages: readonly number[];
  once?: 'life' | 'chapter';
  cooldown: number;
  /** 재직 중에만 뜬다. 카드의 employedOnly에 범위표(LEGACY_CARD_RANGES)가 더한 조건을 합친 값 */
  employedOnly: boolean;
  car?: 'yes' | 'no' | 'before';
  partner?: 'dating';
  tenure?: LifeCardTenure;
  follows?: LifeCardFollow;
  /** 35세 생활 카드 20장(#356). lifeCards35 표식이 있는 판에서만 후보가 된다 */
  newAt35?: boolean;
}

const POOL: readonly PoolEntry[] = [
  ...LEGACY_CARD_RANGES.map(range => {
    const card = LIFE_CARDS.find(c => c.id === range.id)!;
    return { card, ages: range.ages, once: range.once, cooldown: range.cooldown ?? card.cooldown,
      employedOnly: !!(card.employedOnly || range.employedOnly), car: range.car, tenure: range.tenure, follows: range.follows };
  }),
  ...LIFE_CARDS_V3.map(card => ({ card, ages: card.ages, once: card.once, cooldown: card.cooldown,
    employedOnly: !!card.employedOnly, car: card.car, partner: card.partner, tenure: card.tenure, follows: card.follows,
    newAt35: FROM_35_NEW.includes(card) || undefined })),
];

/** 같은 나이 안의 뒤 카드를 앞 카드 id로 모은다 */
const CHAPTER_FOLLOW_UPS = new Map<string, PoolEntry[]>();
for (const entry of POOL) {
  if (entry.follows?.span !== 'chapter') continue;
  const list = CHAPTER_FOLLOW_UPS.get(entry.follows.card) ?? [];
  list.push(entry);
  CHAPTER_FOLLOW_UPS.set(entry.follows.card, list);
}

/** 앞 카드를 뽑으려면 그 나이에 남아 있어야 하는 거래일 (오늘 다음 날부터 마지막 거래일까지) */
export function followUpLeadDays(cardId: string): number | undefined {
  const list = CHAPTER_FOLLOW_UPS.get(cardId);
  if (!list) return undefined;
  return Math.max(...list.map(e => e.follows!.minDays ?? 0)) + FOLLOW_UP_SLACK_DAYS;
}

export function newStoryPool(): readonly PoolEntry[] {
  return POOL;
}

const lastDayOf = (a: Account) => a.startDay + a.lifeEventDays! - 1;

/** 앞 카드를 직접 고른 날로 센 뒤 카드의 창 [첫 거래일, 끝 거래일]. 직접 고르지 않았으면 없다 */
function followWindow(log: LifeCardLog, follows: LifeCardFollow): [number, number] | undefined {
  let chosen: number | undefined;
  for (const e of log.here) {
    if (e.card !== follows.card || e.chosen === undefined) continue;
    if (follows.choice !== undefined && e.choice !== follows.choice) continue;
    chosen = e.chosen;
  }
  if (chosen === undefined) return undefined;
  return [chosen + (follows.minDays ?? 0), chosen + (follows.maxDays ?? Number.MAX_SAFE_INTEGER)];
}

/**
 * 지금 직장에 들어온 거래일. 이 나이 안에 들어왔으면 그 날, 29세 첫 직장은 장의 첫날이다. 앞 나이부터 다니던 직장이면 없다.
 * 재직하지 않으면 없다.
 */
export function joinedDayThisAge(a: Pick<Account, 'employment' | 'retired' | 'lifeEventAge' | 'startDay'>): number | undefined {
  if (!isEmployed(a)) return undefined;
  const latest = a.employment?.history.filter(item => item.mode === 'employed').at(-1);
  if (latest) return latest.age === a.lifeEventAge ? latest.at.day : undefined;
  return a.lifeEventAge === 29 ? a.startDay : undefined;
}

/** 이 카드의 근속 조건이 맞는지 */
function tenureFits(entry: PoolEntry, a: Account, calendar: Calendar, day: number, employed: boolean): boolean {
  if (entry.tenure === 'sinceChapterStart')
    return employed && !a.employment?.history.some(t => t.age === a.lifeEventAge && t.mode === 'employed');
  if (entry.tenure === 'month') {
    const joined = joinedDayThisAge(a);
    return employed && (joined === undefined || calendar.epochDayOf(day) - calendar.epochDayOf(joined) >= LIFE_CARD_TENURE_DAYS);
  }
  return true;
}

/** 날씨·달 같은 그날 조건을 빼고 이 카드가 오늘 뜰 수 있는지 */
function allowed(entry: PoolEntry, a: Account, log: LifeCardLog, calendar: Calendar, day: number, employed: boolean): boolean {
  const { card } = entry;
  const age = a.lifeEventAge!;
  if (card.weight <= 0 || (entry.employedOnly && !employed) || !entry.ages.includes(age)) return false;
  // 표식 없는 판에는 없는 카드로 본다. 묶음 열림(newStoryBlockOpens)의 공급 수도 여기서 세므로 옛 판의 순서가 그대로다
  if (entry.newAt35 && !a.lifeCards35) return false;
  let last: number | undefined;
  let shows = 0;
  for (const e of log.here) if (e.card === card.id) { last = e.day; shows++; }
  // 그날만의 카드(always: 명절·연말·2월 환급)는 간격대로 다시 뜬다. 나머지는 한 나이에 한 번이다(1회차 재주행 가4)
  if (last !== undefined && (day - last < entry.cooldown || entry.once || !card.always || shows >= MAX_SHOWS_PER_AGE)) return false;
  if (entry.once === 'life' && log.seen.includes(card.id)) return false;
  if (entry.car === 'yes' && !boughtCar(a)) return false;
  if (entry.car === 'no' && boughtCar(a)) return false;
  if (entry.car === 'before' && log.carAge === undefined) return false;
  if (entry.partner === 'dating' && log.partner !== true) return false;
  if (!tenureFits(entry, a, calendar, day, employed)) return false;
  const follows = entry.follows;
  if (follows?.span === 'chapter') {
    const window = followWindow(log, follows);
    if (!window || day < window[0] || day > window[1]) return false;
  } else if (follows?.span === 'later') {
    const prefix = `${follows.card}:`;
    if (!log.picked.some(p => follows.choice === undefined ? p.startsWith(prefix) : p === prefix + follows.choice)) return false;
  }
  const lead = followUpLeadDays(card.id);
  return lead === undefined || lastDayOf(a) - day >= lead;
}

function eligibleEntries(a: Account, world: GameWorld, t: GameTime, log: LifeCardLog): PoolEntry[] {
  const cond = conditionsFor(a, world, t);
  const employed = isEmployed(a);
  // 인증방 초대가 뜬 판의 05-18~05-29에는 같은 소재의 카드를 쉰다(이야기 4)
  const quiet = proofRoomPausesLunch(a, world.calendar, t.day) ? PROOF_ROOM_QUIET_CARDS : [];
  // 큰 사건 뒤 조용한 날에는 그날만의 카드(명절·연말)만 뜬다(1회차 재주행 가2)
  const afterBigEvent = quietAfterBigEvent(a, world.calendar, t);
  return POOL.filter(e => !quiet.includes(e.card.id) && (!afterBigEvent || e.card.always) &&
    allowed(e, a, log, world.calendar, t.day, employed) && cardMatches(e.card, cond));
}

/** 오늘 뽑힐 수 있는 카드 (시험과 측정용) */
export function newStoryCandidates(a: Account, world: GameWorld, t: GameTime): LifeCard[] {
  return eligibleEntries(a, world, t, a.lifeCardLog ?? { seen: [], picked: [], here: [] }).map(e => e.card);
}

/**
 * 새 판의 카드 한 장을 고른다. 뽑을 카드가 없으면 undefined.
 * slots: 그날의 후보 시각. 주면 글에 맞는 때(data/lifeCardTimes.ts)가 그 가운데 하나라도 있는 카드만 뽑고,
 * 뽑힌 카드가 지금 때에 맞지 않으면 undefined를 돌려 다음 후보 시각까지 기다린다. 같은 날은 같은 후보에서 같은 수로 뽑으므로
 * 그날의 카드는 한 번 정해지면 그 때에 뜬다.
 */
export function drawNewStoryCard(a: Account, world: GameWorld, t: GameTime, slots?: readonly number[]): LifeCard | undefined {
  const log = lifeCardLog(a, world.calendar)!;
  const date = world.calendar.dateOf(t.day);
  const employed = isEmployed(a);
  const fits = (card: LifeCard, minute: number) => lifeCardTimeFits(card.id, minute, employed);
  const card = pickNewStoryCard(a, world.calendar, t.day, log, date, slots
    ? eligibleEntries(a, world, t, log).filter(e => slots.some(minute => fits(e.card, minute)))
    : eligibleEntries(a, world, t, log));
  return card && (!slots || fits(card, t.minute)) ? card : undefined;
}

function pickNewStoryCard(a: Account, calendar: Calendar, day: number, log: LifeCardLog, date: string,
  eligible: readonly PoolEntry[]): LifeCard | undefined {
  const always = eligible.filter(e => e.card.always);
  if (!always.length) {
    // 창이 열린 뒤 카드는 반드시 띄운다. 겹치면 창이 먼저 끝나는 쪽부터.
    let due: { entry: PoolEntry; end: number } | undefined;
    for (const entry of eligible) {
      if (entry.follows?.span !== 'chapter') continue;
      const end = followWindow(log, entry.follows)![1];
      if (!due || end < due.end) due = { entry, end };
    }
    if (due) return due.entry.card;
  }
  // 그 인생에서 아직 안 나온 카드를 먼저 뽑는다. 오늘 뽑을 수 있는 카드가 모두 나온 뒤에만 나온 카드를 다시 뽑는다(1회차 재주행 가4)
  const unseen = eligible.filter(e => !log.seen.includes(e.card.id));
  let pool = always.length ? always : unseen.length ? unseen : eligible;
  if (!pool.length) return undefined;
  const pick = Rng.of(a.seed, 'life-v3', date).next();
  // 그날만의 카드가 아니면 오늘 날씨·특별한 날에만 뜨는 카드와 달·계절이 곧 끝나는 카드를 먼저 뽑고,
  // 나머지는 달·계절이 끝날 날이 가까울수록 무게를 더한다. 한 해 내내 뜨는 카드는 뒤로 남는다
  const months = always.length ? undefined : chapterMonths(a, calendar);
  if (months) {
    const from = day - a.startDay;
    const urgent = pool.filter(e => chanceCard(e.card) || closingCard(e.card, months, from));
    if (urgent.length) pool = urgent;
  }
  const weight = (e: PoolEntry) => e.card.weight * (months ? urgency(e.card, months, day - a.startDay) : 1);
  const total = pool.reduce((s, e) => s + weight(e), 0);
  let r = pick * total;
  for (const e of pool) {
    r -= weight(e);
    if (r < 0) return e.card;
  }
  return pool[pool.length - 1]!.card;
}

/** 달·계절이 곧 끝나는 카드에 더하는 무게의 상한 */
const MAX_URGENCY = 8;

/** 장의 거래일마다의 달(장의 첫날부터). 같은 달력·같은 장이면 한 번만 센다 */
const chapterMonthCache = new WeakMap<Calendar, Map<string, readonly number[]>>();
function chapterMonths(a: Account, calendar: Calendar): readonly number[] {
  let byChapter = chapterMonthCache.get(calendar);
  if (!byChapter) chapterMonthCache.set(calendar, byChapter = new Map());
  const key = `${a.startDay}:${a.lifeEventDays}`;
  let months = byChapter.get(key);
  if (!months) {
    months = Array.from({ length: a.lifeEventDays! }, (_, i) => Number(calendar.dateOf(a.startDay + i).slice(5, 7)));
    byChapter.set(key, months);
  }
  return months;
}

const SEASON_OF_MONTH = new Map<number, string>(SEASONS.flatMap(s => (s.months as readonly number[]).map(m => [m, s.id] as const)));

/** 카드의 달·계절 조건이 이 달에 맞나 */
function monthFits(card: LifeCard, month: number): boolean {
  const when = card.when;
  return (!when?.months || when.months.includes(month)) && (!when?.season || when.season.includes(SEASON_OF_MONTH.get(month)!));
}

/** 남은 거래일 가운데 이 카드의 달·계절이 맞는 날이 적을수록 커진다. 그날의 날씨·특별한 날에만 뜨는 카드는 가장 크고, 조건이 없는 카드는 1 */
function urgency(card: LifeCard, months: readonly number[], from: number): number {
  if (chanceCard(card)) return MAX_URGENCY;
  if (!card.when?.months && !card.when?.season) return 1;
  let fits = 0;
  for (let i = from; i < months.length; i++) if (monthFits(card, months[i]!)) fits++;
  return Math.min(MAX_URGENCY, (months.length - from) / Math.max(1, fits));
}

/**
 * 앞날의 공급으로 세는 카드인지. 그날의 날씨·특별한 날·계좌 기분·시장 사건이 있어야 뜨는 카드는
 * 그날이 올지 미리 알 수 없으니 세지 않는다. 맑은 날에도 뜨는 날씨 카드만 센다.
 */
function countsAsSupply(card: LifeCard): boolean {
  const when = card.when;
  return !card.always && !chanceCard(card) && !when?.mood && !when?.event;
}

/** 그날의 날씨나 특별한 날(크리스마스·은행잎 철)이 있어야 뜨는 카드. 앞날의 공급으로 세지 않고, 그날이 든 묶음을 연다 */
function chanceCard(card: LifeCard): boolean {
  const when = card.when;
  return !card.always && (!!when?.special || (!!when?.weather && !when.weather.includes('clear')));
}

/**
 * 새 판에서 이 날이 날씨·특별한 날 카드(chanceCard)가 뜰 수 있는 날인지. 달력과 날씨로 미리 알 수 있는 조건만 본다.
 * before: 그 묶음의 첫 거래일. 그 앞의 기록만 보므로 묶음 안에서는 같은 답을 낸다
 */
export function newStoryChanceDay(a: Account, world: GameWorld, day: number, before: number): boolean {
  const full = a.lifeCardLog ?? { seen: [], picked: [], here: [] };
  const employed = isEmployed(a);
  const date = world.calendar.dateOf(day);
  const month = Number(date.slice(5, 7));
  let log: LifeCardLog | undefined;
  return POOL.some(entry => {
    const card = entry.card;
    if (!chanceCard(card) || !monthFits(card, month) || !lifeCardTimeOpen(card.id, employed)) return false;
    const when = card.when!;
    if (when.mood || when.event) return false;
    if (when.weekdays && !when.weekdays.includes(weekday(world.calendar.epochDayOf(day)))) return false;
    if (when.special && !when.special.some(s => specialDaysOf(world.calendar, day, a.startDay).includes(s))) return false;
    if (when.weather && !when.weather.includes(weatherBookOf(world).on(date))) return false;
    log ??= { ...full, here: full.here.filter(e => e.day < before) };
    return allowed(entry, a, log, world.calendar, day, employed);
  });
}

/** 달·계절이 이만큼의 거래일 안에 끝나는 카드는 먼저 뽑고, 그런 카드가 남았으면 이번 묶음을 연다 */
const CLOSING_DAYS = 10;

/** 달·계절 조건이 있고, 장의 from번째 거래일부터 CLOSING_DAYS 뒤로는 맞는 날이 없는 카드 */
function closingCard(card: LifeCard, months: readonly number[], from: number): boolean {
  if (!card.when?.months && !card.when?.season) return false;
  for (let i = from + CLOSING_DAYS; i < months.length; i++) if (monthFits(card, months[i]!)) return false;
  return true;
}

/**
 * 35세 카드 표식 판(#356)의 35세에서 앞 나이에 본 카드를 공급 몫으로 셀 무게. 본 카드도 몫을 온전히 세면 묶음이 열려도 뽑을
 * 안 본 카드가 없어 29세에 본 카드가 35세에 다시 뜬다(12시드 33%, 0.25로 24%). 45세 이후에 걸면 뜨는 장수가 14% 줄어
 * 35세에만 건다. 표식 없는 판과 다른 나이는 1로 세어 순서가 그대로다
 */
const SEEN_SUPPLY_WORTH = 0.25;
const SEEN_SUPPLY_AGE = 35;
function supplyWorth(a: Account, log: LifeCardLog, card: LifeCard): number {
  return a.lifeCards35 && a.lifeEventAge === SEEN_SUPPLY_AGE && log.seen.includes(card.id) ? SEEN_SUPPLY_WORTH : 1;
}

/** 두 묶음을 내리 쉬면 다음 묶음에는 띄운다 */
const MAX_QUIET_BLOCKS = 2;

/**
 * 새 판에서 이번 묶음(blockStart부터 blockDays거래일)에 생활 카드를 띄울지(#50).
 * 그 장에서 아직 뽑을 수 있는 카드로 이번 묶음에 띄울 몫을 센다. 한 해 내내 뜨는 카드는 남은 묶음(그날만의 카드가 차지할
 * 묶음은 뺀다)에 고르게 나누고, 달·계절 카드는 그 카드가 맞는 남은 날에 고르게 나눈다. 그래서 달·계절 카드가 많은 철에 한 해
 * 내내 뜨는 카드를 다 쓰지 않고 겨울까지 남긴다. 묶음 첫날 앞의 기록만 보므로 묶음 안에서는 같은 답을 내고,
 * 같은 시드·같은 선택이면 같은 묶음을 쉰다.
 */
export function newStoryBlockOpens(a: Account, world: GameWorld, blockStart: number, blockDays: number): boolean {
  const full = a.lifeCardLog ?? { seen: [], picked: [], here: [] };
  const offset = blockStart - a.startDay;
  if (offset >= MAX_QUIET_BLOCKS * blockDays &&
    !full.here.some(e => e.day >= blockStart - MAX_QUIET_BLOCKS * blockDays && e.day < blockStart)) return true;
  const log: LifeCardLog = { ...full, here: full.here.filter(e => e.day < blockStart) };
  const months = chapterMonths(a, world.calendar);
  const employed = isEmployed(a);
  let yearRound = 0;
  let share = 0;
  for (const entry of POOL) {
    const card = entry.card;
    if (!countsAsSupply(card) || !lifeCardTimeOpen(card.id, employed)) continue;
    const worth = supplyWorth(a, log, card);
    if (!card.when?.months && !card.when?.season) {
      if (allowed(entry, a, log, world.calendar, blockStart, employed)) yearRound += worth;
      continue;
    }
    let fits = 0;
    let fitsNow = false;
    for (let i = offset; i < months.length; i++) {
      if (!monthFits(card, months[i]!)) continue;
      fits++;
      if (i < offset + blockDays) fitsNow = true;
    }
    if (!fitsNow || !allowed(entry, a, log, world.calendar, blockStart, employed)) continue;
    // 달·계절이 곧 끝나는 카드가 남았으면 띄운다. 표식 판에서 앞 나이에 본 카드는 띄울 까닭으로 치지 않는다
    if (worth === 1 && closingCard(card, months, offset)) return true;
    share += worth * blockDays / fits;
  }
  // 뒤에 그날만의 카드가 뜰 묶음은 그 카드가 차지하니 남은 묶음에서 뺀다
  const blocks = alwaysBlocks(a, world.calendar, blockDays, employed).slice(offset / blockDays + 1).filter(b => !b).length + 1;
  return Rng.of(a.seed, 'life-v3-spread', a.lifeEventAge!, blockStart).next() < yearRound / blocks + share;
}

/** 새 판에서 이 날이 명절·연말처럼 그날만의 카드(always)가 뜰 날인지. before: 그 묶음의 첫 거래일 */
export function newStorySpecialDay(a: Account, world: GameWorld, day: number, before: number): boolean {
  const log = a.lifeCardLog ?? { seen: [], picked: [], here: [] };
  const employed = isEmployed(a);
  return POOL.some(entry => alwaysCardDay(entry, a, world.calendar, day, employed) &&
    !log.here.some(e => e.card === entry.card.id && e.day < before && day - e.day < entry.cooldown));
}

/** 그날만의 카드(always)가 쉬는 간격을 빼고 이 날 뜰 수 있나 */
function alwaysCardDay(entry: PoolEntry, a: Account, calendar: Calendar, day: number, employed: boolean): boolean {
  const card = entry.card;
  if (!card.always || card.weight <= 0 || (entry.employedOnly && !employed) || !entry.ages.includes(a.lifeEventAge!)) return false;
  const when = card.when;
  return (!when?.months || when.months.includes(Number(calendar.dateOf(day).slice(5, 7))))
    && (!when?.special || when.special.some(s => specialDaysOf(calendar, day, a.startDay).includes(s)));
}

/** 장의 묶음마다 그날만의 카드가 뜰 날이 들었는지(쉬는 간격은 빼고 센다). 같은 장·같은 재직 상태면 한 번만 센다 */
const alwaysBlockCache = new WeakMap<Calendar, Map<string, readonly boolean[]>>();
function alwaysBlocks(a: Account, calendar: Calendar, blockDays: number, employed: boolean): readonly boolean[] {
  let byChapter = alwaysBlockCache.get(calendar);
  if (!byChapter) alwaysBlockCache.set(calendar, byChapter = new Map());
  const key = `${a.startDay}:${a.lifeEventDays}:${a.lifeEventAge}:${blockDays}:${employed}`;
  let blocks = byChapter.get(key);
  if (!blocks) {
    const always = POOL.filter(entry => entry.card.always);
    blocks = Array.from({ length: Math.ceil(a.lifeEventDays! / blockDays) }, (_, i) =>
      Array.from({ length: Math.min(blockDays, a.lifeEventDays! - i * blockDays) }, (_, k) => a.startDay + i * blockDays + k)
        .some(day => always.some(entry => alwaysCardDay(entry, a, calendar, day, employed))));
    byChapter.set(key, blocks);
  }
  return blocks;
}

/** 열린(또는 열릴) 뒤 카드 창에 든 거래일. 카드 날을 고를 때 이 날을 먼저 잡는다 */
export function followUpDays(a: Account): (time: number) => boolean {
  const log = a.lifeCardLog;
  if (!log) return () => false;
  const employed = isEmployed(a);
  const windows: [number, number][] = [];
  for (const list of CHAPTER_FOLLOW_UPS.values()) {
    for (const entry of list) {
      if (log.here.some(e => e.card === entry.card.id) || (entry.employedOnly && !employed) ||
        !entry.ages.includes(a.lifeEventAge!)) continue;
      const window = followWindow(log, entry.follows!);
      if (window) windows.push(window);
    }
  }
  return time => windows.some(([from, to]) => time >= from && time <= to);
}
