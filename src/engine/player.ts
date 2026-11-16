// 플레이어: 계좌, 매수·매도, 월급·월세·생활비, 생활 카드, 20시 결산, 꿈이었다 리셋 (기획서 6장, 10장 4단계).
//
// 계좌는 "어디까지 정산했나(at)"를 기억한다. 화면은 지금 게임 시각까지 sync()를 부른 뒤 보여 주면 된다.
// sync는 그사이 지나간 아침(생활비·월급·월세), 생활 카드, 20시 결산을 차례로 처리한다. 접속하지 않은 날도 같다.
// 계좌는 그대로 JSON으로 저장할 수 있다(브라우저 저장은 화면 단계에서). 오래된 장부·결산·카드는 덜어 내 저장이 커지지 않게 한다.
//
// 정해진 규칙
// - 매수·매도는 장이 열린 08:00~20:00에만, 그 순간 가격으로 바로 체결. 수수료·세금 없음.
// - 상한가에서는 매수할 수 없고, 하한가에서는 매도할 수 없다(기획서 4장).
// - 플레이어의 매매는 주가에 영향을 주지 않는다.

import type { DailyFlag, DailyLineRule, DailyLineScreen } from '../data/dailyLines.ts';
import { DAILY_LINES } from '../data/dailyLines.ts';
import { LIFE_CARDS, type LifeCard } from '../data/lifeCards.ts';
import { MILESTONES, type MilestoneChoice } from '../data/milestones.ts';
import { DAILY_LINE_MEMORY, LIFE_CARD_DAILY_CHANCE, LIFE_CARD_MINUTES, MONEY } from '../data/money.ts';
import { ACCOUNT_MOOD } from '../data/conditions.ts';
import { TIME } from '../data/time.ts';
import { compareTime, isMarketOpen, playerStart, type GameTime } from './clock.ts';
import { accountMood, specialDaysOf, todayConditions, type AccountSnapshot, type TodayConditions } from './conditions.ts';
import type { EventState, NewsItem } from './events.ts';
import { Rng } from './rng.ts';
import type { World } from './world.ts';

export type GameWorld = World<EventState, NewsItem>;

// 지난 기록 덜어 내기. 매일 사고파는 사람이면 3년에 1.5MB까지 커지므로(src/tools/save-size.ts) 오래된 것은 버린다.
// 덜어 내도 계좌는 똑같이 움직인다: 결산은 그날 장부만, 계좌 상태는 최근 며칠 결산만, 생활 카드는 쉬는 기간만큼만 본다.
// 화면도 이 안에서 본다: 내 정보 탭은 이번 달 장부와 최근 7일, 돌아왔을 때 요약은 최근 20거래일.
// (시험에서 덜어 내지 않은 계좌와 견주려고 바꿀 수 있는 객체로 둔다)
export const HISTORY = {
  /** 장부(ledger)와 결산(days)은 최근 이만큼의 거래일을 남긴다 (석 달 남짓) */
  keepDays: 70,
  /** 날마다 덜지 않고 이만큼 더 쌓이면 한꺼번에 덜어 낸다 (화면은 기록 길이가 바뀌면 저장한다) */
  trimEvery: 20,
};
/** 생활 카드는 가장 긴 쉬는 기간(cooldown)만큼 남긴다. 아직 고르지 않은 카드는 늘 남긴다 */
const CARD_KEEP_DAYS = Math.max(...LIFE_CARDS.map((c) => c.cooldown));

export interface Holding {
  qty: number;
  /** 평균 매수 단가 */
  avg: number;
}

/** 뜬 갈림길 하나 */
export interface ForkShown {
  id: string;
  /** 뜬 거래일 */
  day: number;
  /** 아직 고르지 않았다 */
  pending: boolean;
  choice?: 'yes' | 'no';
  /** "아직"을 골랐으면 이 날(epoch day) 아침부터 다시 물을 수 있다 */
  askAfter?: number;
}

/** gift: 받은 주식(친구가 시작했을 때 1주, 현금은 그대로), lottery: 초대 복권 당첨금 (V3-3) */
export type LedgerKind = 'buy' | 'sell' | 'living' | 'salary' | 'rent' | 'card' | 'fork' | 'reset' | 'gift' | 'lottery';

export interface LedgerEntry {
  day: number;
  minute: number;
  kind: LedgerKind;
  /** 현금 증감 (원) */
  amount: number;
  stock?: string;
  qty?: number;
  price?: number;
  card?: string;
  note?: string;
  /** 매도: 판 손익 (원, 매도 값 − 평균 매수 단가 × 수량). 이 칸이 생기기 전 기록에는 없다 */
  pnl?: number;
}

export interface CardShown {
  /** 날짜:카드 */
  key: string;
  card: string;
  day: number;
  minute: number;
  /** tip 카드처럼 종목이 들어가는 카드 */
  stock?: string;
  /** 고른 선택지 (고르는 카드). 아직 안 골랐으면 없음 */
  choice?: number;
  /** 아직 고르지 않았다 */
  pending: boolean;
  /** 그날 고르지 못하고 지나가 저절로 정해졌다 (missCards) */
  missed?: boolean;
}

export interface DayRecord {
  day: number;
  date: string;
  /** 전날 결산(또는 시작) 때 총자산 */
  before: number;
  /** 오늘 20:00 총자산 */
  total: number;
  cash: number;
  /** 매매가 아닌 돈의 드나듦 (월급, 생활비, 카드 등) */
  cashFlow: number;
  /** 오늘 손익 (원) = 총자산 변화 - 매매 아닌 드나듦 */
  pnl: number;
  /** 오늘 손익률 (0.03 = +3%) */
  pnlRate: number;
  flags: DailyFlag[];
  lossStreak: number;
  winStreak: number;
  /** 오늘의 한 줄 */
  line: string;
  lineRule: string;
  /** 20:00 보유 종목 (수량, 그날 등락률) */
  holdings: { stock: string; qty: number; close: number; change: number }[];
}

export interface Account {
  version: 1;
  seed: string;
  /** 처음 시작한 거래일 번호 */
  startDay: number;
  cash: number;
  holdings: Record<string, Holding>;
  watch: string[];
  ledger: LedgerEntry[];
  /** 여기까지 정산했다 */
  at: GameTime;
  /** 생활비를 낸 마지막 날 (epoch day) */
  livingPaidThrough: number;
  /** 전날 결산 총자산 */
  base: number;
  /** 전날 결산 뒤 매매 아닌 드나듦 */
  flow: number;
  days: DayRecord[];
  cards: CardShown[];
  recentLines: string[];
  everBought: boolean;
  /** 처음 매수한 거래일 (오늘의 한 줄 firstBuy. 장부를 덜어 내도 남는다). 산 적 없으면 없음 */
  firstBuyDay?: number;
  resets: number;
  /** 갈림길(src/data/milestones.ts): 뜬 것과 고른 것. 꿈이었다 리셋이면 비운다 */
  forks?: ForkShown[];
  /** 지금까지 판 손익 합 (매도 값 − 평균 매수 단가 × 수량). 장부를 덜어 내도 남는다. 꿈이었다 리셋이면 0 */
  realized?: number;
}

// ───────────────────────── 만들기·저장 ─────────────────────────

/** 새 계좌. realDate: 실제 오늘 날짜 'YYYY-MM-DD' (그날 아침부터 시작) */
export function newAccount(world: GameWorld, realDate: string): Account {
  const start = playerStart(world.calendar, realDate);
  return {
    version: 1,
    seed: world.seed,
    startDay: start.day,
    cash: MONEY.startCash,
    holdings: {},
    watch: [],
    ledger: [],
    at: { day: start.day, minute: MONEY.morningMinute - 1 },
    livingPaidThrough: world.calendar.epochDayOf(start.day) - 1,
    base: MONEY.startCash,
    flow: 0,
    days: [],
    cards: [],
    recentLines: [],
    everBought: false,
    resets: 0,
    realized: 0,
  };
}

export function saveAccount(a: Account): string {
  return JSON.stringify(a);
}

export function loadAccount(json: string): Account {
  const a = JSON.parse(json) as Account;
  if (a.version !== 1) throw new Error(`알 수 없는 저장 형식: ${String(a.version)}`);
  // firstBuyDay가 생기기 전 저장: 그때는 장부를 덜어 내지 않았으니 장부에서 찾는다
  if (a.firstBuyDay === undefined) {
    const days = a.ledger.filter((e) => e.kind === 'buy').map((e) => e.day);
    if (days.length) a.firstBuyDay = Math.min(...days);
  }
  if (a.realized === undefined) a.realized = realizedFromLedger(a);
  return a;
}

/**
 * realized가 생기기 전 저장: 마지막 꿈이었다 뒤의 장부를 처음부터 다시 따라가며 판 손익을 센다.
 * 덜어 낸 장부라 산 기록이 없는 종목은 지금 가진 평균 단가로(그것도 없으면 판 값으로, 손익 0) 본다.
 */
export function realizedFromLedger(a: Account): number {
  const reset = a.ledger.map((e) => e.kind).lastIndexOf('reset');
  const pos = new Map<string, Holding>();
  let sum = 0;
  for (const e of a.ledger.slice(reset + 1)) {
    if (!e.stock || !e.qty || e.price === undefined) continue;
    const h = pos.get(e.stock) ?? { qty: 0, avg: 0 };
    if (e.kind === 'buy' || e.kind === 'gift') {
      h.avg = (h.avg * h.qty + e.price * e.qty) / (h.qty + e.qty);
      h.qty += e.qty;
    } else if (e.kind === 'sell') {
      const avg = h.qty > 0 ? h.avg : (a.holdings[e.stock]?.avg ?? e.price);
      sum += (e.price - avg) * e.qty;
      h.qty = Math.max(0, h.qty - e.qty);
    }
    pos.set(e.stock, h);
  }
  return sum;
}

/**
 * 누적 수익: 투자로 번 돈만 (수첩 목표 칸, 메인 결정 2026-11-15).
 * 지금 가진 종목의 평가 손익 + 지금까지 판 손익. 월급·생활비·월세·생활 카드는 섞이지 않는다.
 * rate는 처음 현금(MONEY.startCash)에 견준 비율.
 */
export function investProfit(a: Account, world: GameWorld, t: GameTime): { amount: number; held: number; realized: number; rate: number } {
  const held = portfolio(a, world, t).holdings.reduce((s, h) => s + h.pnl, 0);
  const realized = a.realized ?? 0;
  const amount = held + realized;
  return { amount, held, realized, rate: amount / MONEY.startCash };
}

// ───────────────────────── 값 계산 ─────────────────────────

export function priceOf(world: GameWorld, stock: string, t: GameTime): number {
  return world.price(stock, t);
}

export interface Portfolio {
  cash: number;
  stocks: number;
  total: number;
  holdings: { stock: string; qty: number; avg: number; price: number; value: number; pnl: number; pnlRate: number }[];
}

export function portfolio(a: Account, world: GameWorld, t: GameTime): Portfolio {
  const holdings = Object.entries(a.holdings).map(([stock, h]) => {
    const price = priceOf(world, stock, t);
    const value = price * h.qty;
    const cost = h.avg * h.qty;
    return { stock, qty: h.qty, avg: h.avg, price, value, pnl: value - cost, pnlRate: cost ? value / cost - 1 : 0 };
  });
  const stocks = holdings.reduce((s, h) => s + h.value, 0);
  return { cash: a.cash, stocks, total: a.cash + stocks, holdings };
}

/** 계좌 상태 판정용 숫자 (오늘 손익률, 최근 며칠 누적) */
export function accountSnapshot(a: Account, world: GameWorld, t: GameTime): AccountSnapshot {
  const total = portfolio(a, world, t).total;
  const today = a.base > 0 ? (total - a.base - a.flow) / a.base : 0;
  let recent = 1 + today;
  for (const d of a.days.slice(-(ACCOUNT_MOOD.recentDays - 1))) recent *= 1 + d.pnlRate;
  return { today, recent: recent - 1 };
}

export function conditionsFor(a: Account, world: GameWorld, t: GameTime, asleep = false): TodayConditions {
  return todayConditions(world, t, { asleep, account: accountSnapshot(a, world, t), playerStartDay: a.startDay });
}

// ───────────────────────── 매수·매도 ─────────────────────────

export type TradeFail = 'closed' | 'notListed' | 'badQty' | 'upperLimit' | 'lowerLimit' | 'noCash' | 'notEnough';
/** pnl: 매도면 판 손익(매도 값 − 평균 매수 단가 × 수량) */
export type TradeResult = { ok: true; price: number; qty: number; amount: number; pnl?: number } | { ok: false; reason: TradeFail };

/** 화면에 보여 줄 이유 (종목 화면 안내 한 줄) */
export const TRADE_FAIL_TEXT: Record<TradeFail, string> = {
  closed: '장이 닫혀 있어요',
  notListed: '아직 상장되지 않은 종목이에요',
  badQty: '수량을 다시 확인해 주세요',
  upperLimit: '상한가라 파는 사람이 없어요',
  lowerLimit: '하한가라 사는 사람이 없어요',
  noCash: '현금이 모자라요',
  notEnough: '가진 수량보다 많아요',
};

function tradeCheck(world: GameWorld, stock: string, t: GameTime, qty: number): TradeFail | { price: number; upper: number; lower: number } {
  if (!isMarketOpen(t.minute)) return 'closed';
  if (!Number.isInteger(qty) || qty <= 0) return 'badQty';
  const day = world.day(t.day).stocks[stock];
  if (!day) return 'notListed';
  return { price: priceOf(world, stock, t), upper: day.upper, lower: day.lower };
}

/** 지금 매수할 수 있는 최대 수량 (안 되면 0) */
export function maxBuy(a: Account, world: GameWorld, t: GameTime, stock: string): number {
  sync(a, world, t); // 그날 아침 생활비 등이 빠진 뒤의 현금으로 센다
  const c = tradeCheck(world, stock, t, 1);
  if (typeof c === 'string' || c.price >= c.upper) return 0;
  // 현금이 마이너스면 0 (마이너스 통장: 매수만 막고 강제 매도는 하지 않는다, 기획서 6장)
  return Math.max(0, Math.floor(a.cash / c.price));
}

export function buy(a: Account, world: GameWorld, t: GameTime, stock: string, qty: number): TradeResult {
  sync(a, world, t);
  const c = tradeCheck(world, stock, t, qty);
  if (typeof c === 'string') return { ok: false, reason: c };
  if (c.price >= c.upper) return { ok: false, reason: 'upperLimit' };
  const amount = c.price * qty;
  if (amount > a.cash) return { ok: false, reason: 'noCash' };
  const h = a.holdings[stock] ?? { qty: 0, avg: 0 };
  h.avg = (h.avg * h.qty + amount) / (h.qty + qty);
  h.qty += qty;
  a.holdings[stock] = h;
  a.cash -= amount;
  a.ledger.push({ day: t.day, minute: t.minute, kind: 'buy', amount: -amount, stock, qty, price: c.price });
  a.everBought = true;
  if (a.firstBuyDay === undefined || t.day < a.firstBuyDay) a.firstBuyDay = t.day;
  return { ok: true, price: c.price, qty, amount };
}

export function sell(a: Account, world: GameWorld, t: GameTime, stock: string, qty: number): TradeResult {
  sync(a, world, t);
  const c = tradeCheck(world, stock, t, qty);
  if (typeof c === 'string') return { ok: false, reason: c };
  if (c.price <= c.lower) return { ok: false, reason: 'lowerLimit' };
  const h = a.holdings[stock];
  if (!h || h.qty < qty) return { ok: false, reason: 'notEnough' };
  const amount = c.price * qty;
  const pnl = (c.price - h.avg) * qty;
  a.realized = (a.realized ?? 0) + pnl;
  h.qty -= qty;
  if (h.qty === 0) delete a.holdings[stock];
  a.cash += amount;
  a.ledger.push({ day: t.day, minute: t.minute, kind: 'sell', amount, stock, qty, price: c.price, pnl });
  return { ok: true, price: c.price, qty, amount, pnl };
}

// ───────────────────────── 친구 (V3-3): 받은 주식, 복권 당첨금 ─────────────────────────

/**
 * 받은 주식 (친구가 시작했을 때 둘 다 1주, 기획서 7장 "초대"): 받은 때의 값으로 산 것으로 친다.
 * 현금은 나가지 않고, 받은 값만큼은 매매가 아닌 드나듦(flow)이라 그날 손익에 들지 않는다. 그 뒤 오르내림만 누적 수익에 든다.
 * 돌려주는 값은 받은 때의 1주 값. 상장 전 종목이면 받지 않고 0
 */
export function receiveStock(a: Account, world: GameWorld, t: GameTime, stock: string, qty = 1): number {
  sync(a, world, t);
  if (!world.day(t.day).stocks[stock]) return 0;
  const price = priceOf(world, stock, t);
  const h = a.holdings[stock] ?? { qty: 0, avg: 0 };
  h.avg = (h.avg * h.qty + price * qty) / (h.qty + qty);
  h.qty += qty;
  a.holdings[stock] = h;
  a.flow += price * qty;
  a.ledger.push({ day: t.day, minute: t.minute, kind: 'gift', amount: 0, stock, qty, price });
  return price;
}

/** 초대 복권 당첨금: 가계부 수입("복권"), 그날 손익에는 들지 않는다 */
export function receiveLottery(a: Account, world: GameWorld, t: GameTime, amount: number): void {
  sync(a, world, t);
  if (amount > 0) addFlow(a, { day: t.day, minute: t.minute, kind: 'lottery', amount });
}

export function toggleWatch(a: Account, stock: string): void {
  a.watch = a.watch.includes(stock) ? a.watch.filter((s) => s !== stock) : [...a.watch, stock];
}

// ───────────────────────── 생활 카드 ─────────────────────────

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
    const last = lastShown.get(card.id);
    if (last !== undefined && day - last < card.cooldown) return false;
    return cardMatches(card, cond);
  });
  const always = eligible.filter((c) => c.always);
  let pool: LifeCard[];
  if (always.length) pool = always;
  else if (roll < LIFE_CARD_DAILY_CHANCE) pool = eligible;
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
  let stock: string | undefined;
  if (card.text.includes('{stock}') || card.choices?.some((ch) => ch.effect === 'watchTip')) {
    // 친구가 찍어 주는 종목은 대개 작고 요동치는 종목
    const listed = world.listedOn(date);
    const risky = listed.filter((s) => s.character === 'theme' || s.character === 'dream' || s.character === 'penny');
    stock = Rng.of(a.seed, 'life-tip', date).pick(risky.length ? risky : listed).id;
  }
  return { key: `${date}:${card.id}`, card: card.id, day, minute, stock, pending: !!card.choices };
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
  const ch = card.choices![choice];
  shown.pending = false;
  shown.choice = choice;
  if (ch.cash) {
    a.cash += ch.cash;
    a.flow += ch.cash;
    a.ledger.push({ day: t.day, minute: t.minute, kind: 'card', amount: ch.cash, card: card.id, note: ch.label });
  }
  if (ch.effect === 'watchTip' && shown.stock && !a.watch.includes(shown.stock)) a.watch.push(shown.stock);
  return true;
}

/**
 * 지난 날의 고르는 카드는 그날로 끝난다: 다음 날 아침까지 고르지 않았으면 돈이 덜 드는 쪽(같으면 덤이 없는 쪽)으로 저절로 정한다.
 * 창을 닫아 둔 사이의 카드가 다른 날 화면에 몰려 나오지 않게(금요일 모임 카드가 목요일에 뜨지 않게). 돈은 정한 때(그날 아침)에 나간다.
 */
function missCards(a: Account, day: number, minute: number): void {
  for (const shown of a.cards) {
    if (!shown.pending || shown.day >= day) continue;
    const card = LIFE_CARDS.find((c) => c.id === shown.card);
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
  return a.cards.filter((c) => c.pending);
}

// ───────────────────────── 오늘의 한 줄 ─────────────────────────

export interface LineSituation {
  /** 오늘 손익률 (%) */
  pnl: number;
  lossStreak: number;
  winStreak: number;
  flags: DailyFlag[];
  special: string[];
  weather: string;
  /** 오늘 매수·매도를 했나 (요약 화면은 없음 = 안 했음) */
  traded?: boolean;
}

function lineMatches(r: DailyLineRule, s: LineSituation): boolean {
  const w = r.when;
  if (w.pnlMin != null && s.pnl < w.pnlMin) return false;
  if (w.pnlMax != null && s.pnl >= w.pnlMax) return false;
  if (w.lossStreak != null && s.lossStreak < w.lossStreak) return false;
  if (w.winStreak != null && s.winStreak < w.winStreak) return false;
  if (w.flags && !w.flags.every((f) => s.flags.includes(f))) return false;
  if (w.traded != null && w.traded !== !!s.traded) return false;
  if (w.special && !w.special.some((d) => s.special.includes(d))) return false;
  if (w.weather && !w.weather.includes(s.weather)) return false;
  return true;
}

/** 우선순위가 큰 묶음부터 보고, 확률(날짜 시드)로 쓸지 정한다. 묶음 안에서는 최근에 쓴 문구를 뺀다 */
function pickFrom(rules: DailyLineRule[], seed: string, date: string, s: LineSituation, recent: string[]): { rule: string; line: string } {
  const cands = rules.filter((r) => lineMatches(r, s)).sort((a, b) => b.priority - a.priority);
  let rule = cands[cands.length - 1] ?? rules[rules.length - 1]!;
  for (const r of cands) {
    if (Rng.of(seed, 'line-rule', date, r.id).next() < r.chance) {
      rule = r;
      break;
    }
  }
  const fresh = rule.lines.filter((l) => !recent.includes(l));
  const list = fresh.length ? fresh : rule.lines;
  return { rule: rule.id, line: Rng.of(seed, 'line', date, rule.id).pick(list) };
}

/** 20시 결산의 한 줄. 요약 화면용 묶음(on)은 빼고 고른다 */
export function pickDailyLine(seed: string, date: string, s: LineSituation, recent: string[], rules: DailyLineRule[] = DAILY_LINES): { rule: string; line: string } {
  return pickFrom(rules.filter((r) => !r.on), seed, date, s, recent);
}

/** 요약 화면(주말, 돌아옴)의 한 줄. 그 화면의 묶음 중 맞는 것이 없으면 없음 */
export function pickScreenLine(
  on: DailyLineScreen,
  seed: string,
  date: string,
  s: LineSituation,
  recent: string[],
  rules: DailyLineRule[] = DAILY_LINES,
): { rule: string; line: string } | null {
  const mine = rules.filter((r) => r.on === on);
  if (!mine.some((r) => lineMatches(r, s))) return null;
  return pickFrom(mine, seed, date, s, recent);
}

// ───────────────────────── 정산 (시간이 흐르며 일어나는 일) ─────────────────────────

/** 지금(to)까지 지나간 일을 차례로 처리한다. 접속하지 않은 날들도 같다. 여러 번 불러도 같은 결과 */
export function sync(a: Account, world: GameWorld, to: GameTime): void {
  if (compareTime(to, a.at) <= 0) return;
  // 이번에 처리할 것은 from 뒤부터. (생활 카드가 20:00 정각에 뜨는 날 결산이 함께 건너뛰어지지 않게, 움직이는 a.at이 아니라 처음 시각과 견준다)
  const from = a.at;
  for (let day = from.day; day <= to.day; day++) {
    const date = world.calendar.dateOf(day);
    const steps: { minute: number; run: () => void }[] = [
      { minute: MONEY.morningMinute, run: () => morning(a, world, day) },
      { minute: cardMinute(a.seed, date), run: () => cardStep(a, world, day) },
      { minute: TIME.afterClose, run: () => closeDay(a, world, day) },
    ];
    steps.sort((x, y) => x.minute - y.minute);
    for (const s of steps) {
      const at = { day, minute: s.minute };
      if (compareTime(at, from) <= 0 || compareTime(at, to) > 0) continue;
      a.at = at;
      s.run();
    }
  }
  a.at = to;
}

function addFlow(a: Account, e: LedgerEntry): void {
  a.cash += e.amount;
  a.flow += e.amount;
  a.ledger.push(e);
}

function morning(a: Account, world: GameWorld, day: number): void {
  const m = MONEY.morningMinute;
  const today = world.calendar.epochDayOf(day);
  const days = today - a.livingPaidThrough;
  const life = livingCosts(a);
  missCards(a, day, m);
  if (days > 0) {
    addFlow(a, { day, minute: m, kind: 'living', amount: -life.livingPerDay * days, note: `${days}일치` });
    a.livingPaidThrough = today;
  }
  const special = specialDaysOf(world.calendar, day, a.startDay);
  if (special.includes('payday')) addFlow(a, { day, minute: m, kind: 'salary', amount: MONEY.salary });
  if (special.includes('rentday')) addFlow(a, { day, minute: m, kind: 'rent', amount: -life.rent });
  forkStep(a, world, day, today);
}

// ───────────────────────── 자산 단계와 갈림길 (기획서 6장) ─────────────────────────

/** 고른 갈림길("예")들 */
function chosen(a: Account): MilestoneChoice[] {
  return (a.forks ?? []).filter((f) => f.choice === 'yes').map((f) => MILESTONES.find((m) => m.id === f.id)?.yes).filter((c): c is MilestoneChoice => !!c);
}

/** 지금의 월세·하루 생활비 (고른 갈림길만큼 바뀐다) */
export function livingCosts(a: Account): { rent: number; livingPerDay: number } {
  const c = chosen(a);
  return {
    rent: MONEY.rent + c.reduce((s, x) => s + (x.rent ?? 0), 0),
    livingPerDay: MONEY.livingPerDay + c.reduce((s, x) => s + (x.livingPerDay ?? 0), 0),
  };
}

/** 고른 갈림길이 바꾼 장면 판 (집·출퇴근). 화면이 장면을 고를 때 쓴다 */
export function sceneVariants(a: Account): { home?: string; commute?: string } {
  return Object.assign({}, ...chosen(a).map((c) => c.scene ?? {}));
}

/** 지금 단계 이름 (넘어선 가장 큰 단계. 아직 없으면 undefined) */
export function stageName(a: Account, world: GameWorld, t: GameTime): string | undefined {
  const total = portfolio(a, world, t).total;
  return [...MILESTONES].filter((m) => m.on && total >= m.at).sort((x, y) => y.at - x.at)[0]?.name;
}

/** 아침: 총자산이 처음 단계를 넘었으면(또는 "아직" 뒤 다시 물을 때가 되면) 갈림길 카드를 띄운다 */
function forkStep(a: Account, world: GameWorld, day: number, today: number): void {
  const total = portfolio(a, world, { day, minute: MONEY.morningMinute }).total;
  a.forks ??= [];
  for (const m of MILESTONES) {
    if (!m.on || total < m.at) continue;
    const prev = [...a.forks].reverse().find((f) => f.id === m.id);
    if (prev && (prev.pending || prev.choice === 'yes' || (prev.askAfter ?? Infinity) > today)) continue;
    a.forks.push({ id: m.id, day, pending: true });
  }
}

/** 갈림길에서 고른다 */
export function chooseFork(a: Account, world: GameWorld, id: string, choice: 'yes' | 'no', t: GameTime): boolean {
  const f = a.forks?.find((x) => x.id === id && x.pending);
  const m = MILESTONES.find((x) => x.id === id);
  if (!f || !m) return false;
  f.pending = false;
  f.choice = choice;
  const c = m[choice];
  if (c.cash) addFlow(a, { day: t.day, minute: t.minute, kind: 'fork', amount: c.cash, note: `${m.name} ${c.label}` });
  if (choice === 'no') f.askAfter = world.calendar.epochDayOf(t.day) + m.askAgainDays;
  return true;
}

/** 아직 고르지 않은 갈림길 */
export function pendingFork(a: Account): ForkShown | undefined {
  return a.forks?.find((f) => f.pending);
}

function cardStep(a: Account, world: GameWorld, day: number): void {
  const shown = drawCard(a, world, day, a.at.minute);
  if (!shown) return;
  a.cards.push(shown);
  const card = LIFE_CARDS.find((c) => c.id === shown.card)!;
  if (!card.choices && card.cash) {
    addFlow(a, { day, minute: shown.minute, kind: 'card', amount: card.cash, card: card.id, note: card.label });
  }
}

function closeDay(a: Account, world: GameWorld, day: number): void {
  const t = { day, minute: TIME.afterClose };
  const md = world.day(day);
  const p = portfolio(a, world, t);
  const pnl = p.total - a.base - a.flow;
  const pnlRate = a.base > 0 ? pnl / a.base : 0;
  const trades = a.ledger.filter((e) => e.day === day && (e.kind === 'buy' || e.kind === 'sell'));

  const flags: DailyFlag[] = [];
  for (const h of p.holdings) {
    const s = md.stocks[h.stock];
    if (!s) continue;
    // 상·하한가로 마쳤나: 정규장 종가로 (증권 앱의 등락 기준과 같게)
    if (s.regularClose >= s.upper && !flags.includes('upperHeld')) flags.push('upperHeld');
    if (s.regularClose <= s.lower && !flags.includes('lowerHeld')) flags.push('lowerHeld');
  }
  for (const e of trades) {
    const close = md.stocks[e.stock!]?.close ?? e.price!;
    if (e.kind === 'sell' && close > e.price! * 1.03 && !flags.includes('soldThenRose')) flags.push('soldThenRose');
    if (e.kind === 'buy' && close < e.price! * 0.97 && !flags.includes('boughtThenFell')) flags.push('boughtThenFell');
  }
  const firstBuyToday = trades.some((e) => e.kind === 'buy') && !(a.firstBuyDay !== undefined && a.firstBuyDay < day);
  if (firstBuyToday) flags.push('firstBuy');
  if (p.holdings.length === 0) flags.push('noHoldings');
  else if (trades.length === 0) flags.push('noTrade');
  if (p.holdings.length && p.cash < p.total * 0.05) flags.push('allIn');
  if (p.cash < 0) flags.push('minusCash');

  const prev = a.days[a.days.length - 1];
  const lossStreak = pnl < 0 ? (prev?.lossStreak ?? 0) + 1 : 0;
  const winStreak = pnl > 0 ? (prev?.winStreak ?? 0) + 1 : 0;

  const cond = todayConditions(world, t, { playerStartDay: a.startDay });
  const date = world.calendar.dateOf(day);
  const { rule, line } = pickDailyLine(
    a.seed,
    date,
    { pnl: pnlRate * 100, lossStreak, winStreak, flags, special: cond.special, weather: cond.weather, traded: trades.length > 0 },
    a.recentLines,
  );
  a.recentLines = [...a.recentLines, line].slice(-DAILY_LINE_MEMORY);

  a.days.push({
    day,
    date,
    before: a.base,
    total: p.total,
    cash: p.cash,
    cashFlow: a.flow,
    pnl,
    pnlRate,
    flags,
    lossStreak,
    winStreak,
    line,
    lineRule: rule,
    holdings: p.holdings.map((h) => {
      const s = md.stocks[h.stock]!;
      // 등락은 증권 앱과 같은 기준: 전날 정규장 종가 → 오늘 정규장 종가 (상한가면 딱 +30%, src/ui/market.ts refPrice). close는 평가에 쓰는 20:00 값
      return { stock: h.stock, qty: h.qty, close: s.close, change: s.regularClose / s.base - 1 };
    }),
  });
  a.base = p.total;
  a.flow = 0;
  trimHistory(a, day);
}

/** 그날 결산 뒤 오래된 기록을 덜어 낸다 (HISTORY). 기록이 trimEvery만큼 더 쌓였을 때만 */
function trimHistory(a: Account, day: number): void {
  if (a.days.length <= HISTORY.keepDays + HISTORY.trimEvery) return;
  const from = day - HISTORY.keepDays + 1;
  a.days = a.days.filter((d) => d.day >= from);
  a.ledger = a.ledger.filter((e) => e.day >= from);
  a.cards = a.cards.filter((c) => c.pending || c.day > day - CARD_KEEP_DAYS);
}

/** 20시 결산 (그날 기록). 아직 결산 전이면 없음 */
export function dailyRecord(a: Account, day: number): DayRecord | undefined {
  return a.days.find((d) => d.day === day);
}

// ───────────────────────── 꿈이었다 ─────────────────────────

/** 내 재산만 처음으로. 세상(주가·뉴스·날짜)은 그대로 흐른다. 관심 종목은 남긴다 */
export function dreamReset(a: Account, world: GameWorld, t: GameTime): void {
  sync(a, world, t);
  const total = portfolio(a, world, t).total;
  a.holdings = {};
  a.ledger.push({ day: t.day, minute: t.minute, kind: 'reset', amount: MONEY.startCash - a.cash, note: `리셋 전 총자산 ${Math.round(total)}원` });
  a.cash = MONEY.startCash;
  a.realized = 0;
  // 리셋은 손익이 아니다: 오늘 기준을 새로 잡는다
  a.base = MONEY.startCash;
  a.flow = 0;
  a.resets += 1;
  // 고른 갈림길도 처음으로 (원룸, 지하철)
  a.forks = [];
}

/** 계좌 상태 이름 (평범/물림/대박) */
export function moodName(a: Account, world: GameWorld, t: GameTime): string {
  return ACCOUNT_MOOD.names[accountMood(accountSnapshot(a, world, t))];
}

