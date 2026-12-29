/**
 * 이야기 1 「점심 내기」(대본 `docs/game-2.0/revamp/stories/1-lunch-bet.md`, 문구 `src/data/stories/lunchBet.ts`).
 *
 * 12:10에 sync가 그날의 제안을 계좌의 `lunchBets`에 한 줄 남기고, 20:00 결산 직전에 순위와 커피값을 정한다.
 * 일정은 판 시드·직장·달력만으로 정해지고, 순위는 고른 순간의 가격과 그날 정규장 종가(regularClose)로 잰다.
 * 플레이어가 고르는 일은 `applyLunchChoice` 하나로, 클라이언트와 서버 재생이 같이 쓴다.
 */
import { LUNCH_BET_CARD, LUNCH_BET_COPY, LUNCH_BET_RULES as RULES, LUNCH_LATER_LINES, type LunchBetAge, type LunchOfferLine,
  type LunchOfferMood } from '../data/stories/lunchBet.ts';
import { FIRST_EMPLOYER } from '../data/employment.ts';
import { PROOF_ROOM_SCAM } from '../data/stories/proofRoom.ts';
import { TIME } from '../data/time.ts';
import { bridgeMinutesOn } from './account/lifeCardLog.ts';
import { addFlow, type Account, type GameWorld } from './account/state.ts';
import { blindDateWindows } from './blindDateWindows.ts';
import type { Calendar } from './calendar.ts';
import { careerWindow } from './careerStory.ts';
import { playerStart, type GameTime } from './clock.ts';
import { specialDaysOf } from './conditions.ts';
import { isDelisted } from './delisting.ts';
import { employmentStoryWorkplace, isEmployed, workplaceKey } from './employment.ts';
import { bundleCardDays, deferredStoryDays } from './lifeStoryBundle.ts';
import { proofRoomPausesLunch } from './proofRoomStory.ts';
import { quietAfterBigEvent } from './quietDays.ts';
import { Rng } from './rng.ts';
import { isNewStoryMarket } from './storyConditions.ts';
import { threeDaysActive, threeDaysRebuyCardOn } from './threeDays.ts';

/** 시계가 멈추는 자리와 화면 카드의 ID */
export const LUNCH_OFFER_STOP = 'lunch-bet-offer';
export const LUNCH_MID_STOP = 'lunch-bet-mid';

export type LunchRank = 1 | 2 | 3;
export type LunchLoser = 'me' | 'up' | 'down';
export type LunchChoice = 'join' | 'pass' | 'pick-0' | 'pick-1';

export interface LunchBet {
  day: number;
  /** `employmentStoryWorkplace` 값. 직장이 바뀌면 전적을 새로 센다 */
  workplace: string;
  /** 돌려 쓰는 본문 줄(0은 첫 회) */
  line: LunchOfferLine;
  /** 별명이 붙었을 때 먼저 쓰는 줄 */
  mood?: LunchOfferMood;
  choice?: 'join' | 'pass';
  /** 고를 수 있는 두 종목 */
  options?: [string, string];
  /** 고른 시각(분)과 그 순간의 세 종목 가격. 이어하기에서 그대로 되살린다 */
  pick?: { minute: number; me: string; up: string; down: string; prices: [number, number, number] };
  /** 20:00 결산 직전에 정한다 */
  result?: { rank: LunchRank; loser: LunchLoser; changes: [number, number, number]; paid: boolean; broke: boolean };
}

const { offerMinute, pickUntil } = RULES;
const isAge = (age: number | undefined): age is LunchBetAge => RULES.ages.some(a => a === age);
const LUNCH_CHOICES: readonly LunchChoice[] = ['join', 'pass', 'pick-0', 'pick-1'];
export const isLunchChoice = (v: unknown): v is LunchChoice => LUNCH_CHOICES.includes(v as LunchChoice);

/** 29세 첫 직장만 동기, 그 밖은 옆 팀 막내 */
export function lunchRival(bet: Pick<LunchBet, 'workplace'>, age: number | undefined): 'peer' | 'junior' {
  return age === 29 && bet.workplace === FIRST_EMPLOYER.id ? 'peer' : 'junior';
}

function lastDay(a: Account): number | undefined {
  return a.lifeEventDays ? a.startDay + a.lifeEventDays - 1 : undefined;
}

/** 다른 이야기 카드가 뜨는 날, 월급날, 장 마지막 날. 판의 기록과 상관없이 달력으로만 정한다(쉬는 날의 상위 집합). */
function restDays(age: LunchBetAge, startDay: number, end: number, calendar: Calendar): Set<number> {
  const deadline = { day: end, minute: TIME.afterClose };
  const days = new Set<number>([end, ...bundleCardDays(age, startDay, deadline, calendar)]);
  const career = careerWindow(age, startDay, deadline, [], calendar);
  if (career) days.add(career.from.day);
  for (const w of blindDateWindows(age, startDay, deadline, [], calendar)) days.add(w.from.day);
  for (let day = startDay; day <= end; day++) if (specialDaysOf(calendar, day, startDay).includes('payday')) days.add(day);
  return days;
}

const schedules = new WeakMap<Calendar, Map<string, number[]>>();

/** 한 직장의 그 장 일정: 첫 회 날부터 5거래일 묶음마다 절반 확률로 하루, 많아야 24회. */
export function lunchSchedule(seed: string, workplace: string, age: LunchBetAge, first: number, startDay: number, end: number,
  calendar: Calendar): number[] {
  let cache = schedules.get(calendar);
  if (!cache) schedules.set(calendar, cache = new Map());
  const key = `${seed}:${workplace}:${age}:${first}:${startDay}:${end}`;
  const saved = cache.get(key);
  if (saved) return saved;
  const rest = restDays(age, startDay, end, calendar);
  const days: number[] = [];
  let day = Math.max(first, startDay);
  while (day < end && rest.has(day)) day++;
  if (day < end) days.push(day);
  for (let block = 0; days.length && days.length < RULES.maxPerChapter; block++) {
    const blockStart = days[0]! + 1 + block * RULES.blockDays;
    if (blockStart >= end) break;
    const rng = Rng.of(seed, 'lunch-bet', workplace, age, block);
    if (!rng.chance(RULES.chance)) continue;
    const pick = blockStart + rng.int(0, RULES.blockDays - 1);
    if (pick < end && !rest.has(pick)) days.push(pick);
  }
  cache.set(key, days);
  return days;
}

/** 그 직장의 입사 기록이 이 장(나이)에 남은 것인지. 아니면 장이 시작하기 전부터 다니던 직장이다 */
function joinedThisChapter(a: Pick<Account, 'employment' | 'lifeEventAge' | 'startDay'>, workplace: string) {
  const joined = a.employment?.history.find(item => item.mode === 'employed' && workplaceKey(item) === workplace);
  return joined && joined.age === a.lifeEventAge && joined.at.day >= a.startDay ? joined : undefined;
}

/** 이 내기의 직장이 이 장에 옮긴 직장인지. 첫 회 글과 45·55세 첫 회 글을 가른다(9-copy-fixes 나4) */
export function lunchTransferred(a: Pick<Account, 'employment' | 'lifeEventAge' | 'startDay'>, bet: Pick<LunchBet, 'workplace'>): boolean {
  return !!joinedThisChapter(a, bet.workplace);
}

/** 지금 직장의 첫 회 기준일: 이 장에 옮긴 직장이면 입사 5거래일 뒤, 아니면 대본의 날짜 */
function firstDay(a: Account, calendar: Calendar, age: LunchBetAge): number {
  const joined = joinedThisChapter(a, employmentStoryWorkplace(a));
  if (joined) return joined.at.day + RULES.transferDelay;
  const year = calendar.dateOf(a.startDay).slice(0, 4);
  return playerStart(calendar, `${year}-${RULES.firstDates[age]}`).day;
}

/** 오늘이 지금 직장의 점심 내기 날인지(달력·일정만. 반대매매·퇴사 같은 그날의 일은 보지 않는다) */
export function isLunchScheduled(a: Account, world: GameWorld, day: number): boolean {
  const age = a.lifeEventAge;
  const end = lastDay(a);
  if (!isNewStoryMarket(world.calendar) || !isAge(age) || end === undefined || !isEmployed(a)) return false;
  // 사흘이 진행 중인 날과 사흘 뒤 다시 산 날의 카드가 열리는 날에는 열지 않는다. 일정은 그대로 두고 그날만 건너뛴다
  if (threeDaysActive(a, world.calendar, day) || threeDaysRebuyCardOn(a, world.calendar, day)) return false;
  // 사흘 때문에 날을 옮긴 다른 이야기 카드가 열리는 날도 같다
  if (deferredStoryDays(age, a, { day: end, minute: TIME.afterClose }, world.calendar).has(day)) return false;
  if (proofRoomPausesLunch(a, world.calendar, day)) return false;
  // 다 카드가 열리는 날도 쉰다. 다 카드는 저녁이라 점심이 지난 뒤여도 그날 내기는 열지 않는다(8편 0절 가3)
  if (bridgeMinutesOn(a, day).length) return false;
  return lunchSchedule(a.seed, employmentStoryWorkplace(a), age, firstDay(a, world.calendar, age), a.startDay, end,
    world.calendar).includes(day);
}

/** 그날의 점심 내기 기록 */
export function lunchBetOn(a: Pick<Account, 'lunchBets'>, day: number): LunchBet | undefined {
  return a.lunchBets?.find(bet => bet.day === day);
}

/** 이 직장에서 끝까지 간 내기로 센 연승(양수)·연패(음수) */
export function lunchStreak(bets: readonly LunchBet[], workplace: string): number {
  let streak = 0;
  for (const bet of bets) {
    if (bet.workplace !== workplace || !bet.result) continue;
    const { rank } = bet.result;
    streak = rank === 1 ? Math.max(streak, 0) + 1 : rank === 3 ? Math.min(streak, 0) - 1 : 0;
  }
  return streak;
}

/** 12:10: 그날 내기를 연다. 무직·그날 직장이 바뀜·반대매매가 난 날, 큰 사건 뒤 조용한 날(가2)은 열지 않는다. */
export function lunchOfferStep(a: Account, world: GameWorld, day: number): void {
  if (lunchBetOn(a, day) || !isLunchScheduled(a, world, day)) return;
  if (quietAfterBigEvent(a, world.calendar, { day, minute: offerMinute })) return;
  if (a.employment?.history.some(item => item.age === a.lifeEventAge && item.at.day === day)) return;
  if (a.ledger.some(entry => entry.day === day && entry.kind === 'sell' && entry.forced)) return;
  const workplace = employmentStoryWorkplace(a);
  const bets = a.lunchBets ??= [];
  const previous = bets.filter(bet => bet.workplace === workplace).at(-1);
  const streak = lunchStreak(bets, workplace);
  const mood: LunchOfferMood | undefined = streak >= 5 ? 'streak5' : streak >= 3 ? 'streak3' : streak <= -3 ? 'lose3' : undefined;
  // 바로 앞에 화면에 나간 줄: 연승·연패·「인증방 뒤 한 번」 글이 나간 날의 줄은 보이지 않았다
  const shown = bets.filter(bet => bet.workplace === workplace && !bet.mood).at(-1) ?? previous;
  const line: LunchOfferLine = previous ? laterLine(a, bets, workplace, shown!.line, day) : 0;
  bets.push({ day, workplace, line, ...(mood && { mood }) });
}

/**
 * 두 번째부터의 줄: 같은 상대(동기·막내)와 한 이 나이의 내기에서 가장 덜 쓴 줄. 같으면 바로 앞에 나간 줄을 빼고 시드로 고른다.
 * 연승·연패·「인증방 뒤 한 번」 글이 나간 날(`mood`가 남은 날)의 줄은 화면에 나가지 않았으므로 세지 않는다(3회차 재주행 11).
 * 세면 아직 안 나간 줄이 남았는데 이미 나간 줄이 다시 나온다. 저장된 `mood`만 보므로 화면과 서버 재생이 같은 줄을 고른다.
 */
function laterLine(a: Account, bets: readonly LunchBet[], workplace: string, previous: LunchOfferLine, day: number): LunchOfferLine {
  const rival = lunchRival({ workplace }, a.lifeEventAge);
  const used = new Map<number, number>();
  for (const bet of bets) {
    if (bet.line && !bet.mood && lunchRival(bet, a.lifeEventAge) === rival) used.set(bet.line, (used.get(bet.line) ?? 0) + 1);
  }
  const fewest = Math.min(...LUNCH_LATER_LINES.map(line => used.get(line) ?? 0));
  const least = LUNCH_LATER_LINES.filter(line => (used.get(line) ?? 0) === fewest);
  const lines = least.length > 1 ? least.filter(line => line !== previous) : least;
  return Rng.of(a.seed, 'lunch-bet-line', workplace, day).pick(lines);
}

/** 「인증방 뒤 한 번」의 근거: 사기인 방이었고, 05-27 점심에 그 방 얘기를 한(또는 말이 없던) 동료를 봤다 */
const PROOF_ROOM_LUNCH_FACTS = [PROOF_ROOM_SCAM, 'proof-room-coworker:seen'] as const;

/**
 * 오늘 내기가 「인증방 뒤 한 번」인지(대본 3절 L1). 29세 첫 직장의 6월 첫 내기이고 `PROOF_ROOM_LUNCH_FACTS`가 모두 있는 판만이다.
 * 그날 동료는 내린 종목을 고르므로, 12:10에 내린 종목(우량주·방어주 빼고)이 둘 이상이어야 한다. 내가 하나를 먼저 골라도
 * 동료 몫이 남는다. 모자란 날은 평소 줄과 평소 고르기를 쓰고, 6월 둘째 내기로 미루지 않는다.
 * `ids`는 그 판의 기록이다. 화면은 `bundleFactIds(life.facts)`, 서버 재생은 `run.stories`를 넘긴다.
 */
export function proofRoomLunch(a: Pick<Account, 'lunchBets' | 'lifeEventAge'>, world: GameWorld, day: number,
  ids: readonly string[]): boolean {
  const bet = lunchBetOn(a, day);
  if (!bet || a.lifeEventAge !== 29 || bet.workplace !== FIRST_EMPLOYER.id) return false;
  if (!PROOF_ROOM_LUNCH_FACTS.every(id => ids.includes(id))) return false;
  const june = (d: number) => world.calendar.dateOf(d).slice(5, 7) === '06';
  if (!june(day) || a.lunchBets!.find(item => june(item.day)) !== bet) return false;
  const offer = { day, minute: offerMinute };
  return listed(world, offer).filter(stock => !safe(stock) && changeAt(world, stock.id, offer) < 0).length >= 2;
}

/** 12:10에 화면에 보인 오늘 등락률(정규장 기준가 대비) */
function changeAt(world: GameWorld, id: string, at: GameTime): number {
  const base = world.day(at.day).stocks[id]?.base;
  return base ? world.price(id, at) / base - 1 : 0;
}

function listed(world: GameWorld, at: GameTime) {
  return world.listedOn(world.calendar.dateOf(at.day)).filter(stock => !isDelisted(world.seed, stock.id, at));
}

/** 「한 종목 고른다」를 누른 순간의 두 후보: 오늘 가장 크게 움직인 종목과 내가 마지막으로 산 종목(없으면 두 번째로 크게 움직인 종목) */
function lunchOptions(a: Account, world: GameWorld, at: GameTime): [string, string] | undefined {
  const moved = listed(world, at).map(stock => ({ id: stock.id, change: Math.abs(changeAt(world, stock.id, at)) }))
    .sort((x, y) => y.change - x.change || x.id.localeCompare(y.id));
  const first = moved[0]?.id;
  if (!first) return;
  const ids = new Set(moved.map(stock => stock.id));
  const bought = a.ledger.filter(entry => entry.kind === 'buy' && entry.stock && entry.stock !== first && ids.has(entry.stock)).at(-1)?.stock;
  const second = bought ?? moved[1]?.id;
  return second ? [first, second] : undefined;
}

const safe = (stock: { character?: string }) => stock.character === 'bluechip' || stock.character === 'defensive';

/**
 * 두 사람의 종목. 동료는 우량주·방어주가 아닌 것 중 가장 많이 오른 것, 동기·막내는 우량주·방어주 중 가장 많이 내린 것.
 * `fallen`(「인증방 뒤 한 번」)이면 동료도 우량주·방어주가 아닌 것 중 가장 많이 내린 것을 고른다.
 */
function rivalPicks(world: GameWorld, at: GameTime, mine: string, fallen = false): { up: string; down: string } | undefined {
  const offer = { day: at.day, minute: offerMinute };
  const stocks = listed(world, at).filter(stock => stock.id !== mine)
    .map(stock => ({ id: stock.id, safe: safe(stock), change: changeAt(world, stock.id, offer) }));
  const best = (list: typeof stocks, sign: 1 | -1) =>
    list.sort((x, y) => sign * (y.change - x.change) || x.id.localeCompare(y.id))[0]?.id;
  const up = fallen ? best(stocks.filter(stock => !stock.safe && stock.change < 0), -1) : best(stocks.filter(stock => !stock.safe), 1);
  const down = best(stocks.filter(stock => stock.safe), -1);
  return up && down ? { up, down } : undefined;
}

/**
 * 플레이어의 선택. 받아들이면 true. 클라이언트와 서버가 같은 시각의 계좌와 판의 기록(`ids`)으로 부른다.
 * 「인증방 뒤 한 번」이 맞는 날은 제안에 답할 때 `mood`에 남기고, 고를 때 동료도 내린 종목을 고른다.
 */
export function applyLunchChoice(a: Account, world: GameWorld, at: GameTime, choice: LunchChoice,
  ids: readonly string[] = []): boolean {
  const bet = lunchBetOn(a, at.day);
  if (!bet || at.minute < offerMinute || at.minute >= pickUntil || bet.pick) return false;
  if (choice === 'join' || choice === 'pass') {
    if (bet.choice) return false;
    if (proofRoomLunch(a, world, at.day, ids)) bet.mood = 'proofRoom';
    if (choice === 'pass') {
      bet.choice = 'pass';
      return true;
    }
    const options = lunchOptions(a, world, at);
    if (!options) return false;
    bet.choice = 'join';
    bet.options = options;
    return true;
  }
  if (bet.choice !== 'join' || !bet.options) return false;
  const me = bet.options[choice === 'pick-0' ? 0 : 1];
  if (isDelisted(world.seed, me, at)) return false;
  const rivals = rivalPicks(world, at, me, bet.mood === 'proofRoom');
  if (!rivals) return false;
  bet.pick = { minute: at.minute, me, ...rivals,
    prices: [world.price(me, at), world.price(rivals.up, at), world.price(rivals.down, at)] };
  return true;
}

/** 세 사람의 등락률(고른 순간 → `close`). 같으면 나, 동료, 동기·막내 순으로 위다. */
export function lunchStandings(pick: NonNullable<LunchBet['pick']>, close: readonly [number, number, number]) {
  const changes = pick.prices.map((price, i) => price > 0 ? close[i]! / price - 1 : 0) as [number, number, number];
  const order = [0, 1, 2].sort((x, y) => changes[y]! - changes[x]! || x - y);
  const who: LunchLoser[] = ['me', 'up', 'down'];
  return { changes, rank: (order.indexOf(0) + 1) as LunchRank, loser: who[order[2]!]! };
}

/** 그날 정규장 종가(15:30). 화면의 「종가」와 같은 값이다. 정지된 종목은 정지 직전 가격이다. */
export function lunchClose(world: GameWorld, day: number, id: string): number {
  const regular = { day, minute: TIME.regularClose };
  return isDelisted(world.seed, id, regular) ? 0 : world.day(day).stocks[id]?.regularClose ?? world.price(id, regular);
}

/** 20:00 결산 직전: 순위를 정하고 꼴찌면 커피값을 뺀다. */
export function lunchSettleStep(a: Account, world: GameWorld, day: number): void {
  const bet = lunchBetOn(a, day);
  if (!bet?.pick || bet.result) return;
  const { pick } = bet;
  const close = [pick.me, pick.up, pick.down].map(id => lunchClose(world, day, id)) as [number, number, number];
  // 정지 종목은 정지 직전 가격으로 계산한다(대본 5절). 장중 정지가 없는 시장이라 고른 가격을 그대로 쓴다.
  close.forEach((price, i) => { if (!price) close[i] = pick.prices[i]!; });
  const { changes, rank, loser } = lunchStandings(pick, close);
  const broke = lunchStreak(a.lunchBets ?? [], bet.workplace) >= 3 && rank !== 1;
  const paid = loser === 'me' && a.cash >= RULES.cost;
  if (paid) addFlow(a, { day, minute: TIME.afterClose, kind: 'card', card: LUNCH_BET_CARD, note: LUNCH_BET_COPY.ledgerNote,
    amount: -RULES.cost });
  bet.result = { rank, loser, changes, paid, broke };
}

/** 이 장에 끝까지 간 내기 수와 커피를 산 수, 얻어 마신 수 */
export function lunchTotals(a: Pick<Account, 'lunchBets'>) {
  const done = (a.lunchBets ?? []).filter(bet => bet.result);
  const paid = done.filter(bet => bet.result!.paid).length;
  const last = done.filter(bet => bet.result!.rank === 3).length;
  return { played: done.length, paid, treated: done.length - last };
}

const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const named = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** 저장 검사 */
export function validLunchBet(v: unknown): boolean {
  if (!object(v) || !count(v.day) || !named(v.workplace) || ![0, ...LUNCH_LATER_LINES].includes(v.line as number) ||
    (v.mood !== undefined && !['streak5', 'streak3', 'lose3', 'proofRoom'].includes(v.mood as string)) ||
    (v.choice !== undefined && v.choice !== 'join' && v.choice !== 'pass')) return false;
  if (v.options !== undefined && !(Array.isArray(v.options) && v.options.length === 2 && v.options.every(named))) return false;
  const pick = v.pick;
  if (pick !== undefined && !(object(pick) && finite(pick.minute) && named(pick.me) && named(pick.up) && named(pick.down) &&
    Array.isArray(pick.prices) && pick.prices.length === 3 && pick.prices.every(finite))) return false;
  const result = v.result;
  return result === undefined || (object(result) && [1, 2, 3].includes(result.rank as number) &&
    ['me', 'up', 'down'].includes(result.loser as string) && Array.isArray(result.changes) && result.changes.length === 3 &&
    result.changes.every(finite) && typeof result.paid === 'boolean' && typeof result.broke === 'boolean');
}
