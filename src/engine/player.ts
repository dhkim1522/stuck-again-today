// 플레이어: 계좌, 매수·매도, 월급·월세·생활비, 생활 카드, 20시 결산 (기획서 6장, 10장 4단계).
//
// 계좌는 "어디까지 정산했나(at)"를 기억한다. 화면은 지금 게임 시각까지 sync()를 부른 뒤 보여 주면 된다.
// sync는 그사이 지나간 아침(생활비·월급·월세), 생활 카드, 20시 결산을 차례로 처리한다. 접속하지 않은 날도 같다.
// 계좌는 그대로 JSON으로 저장할 수 있다(브라우저 저장은 화면 단계에서). 오래된 장부·결산·카드는 덜어 내 저장이 커지지 않게 한다.
//
// 정해진 규칙
// - 매수·매도는 장이 열린 08:00~20:00에만, 그 순간 가격으로 바로 체결. 수수료·세금 없음.
// - 기존판은 상한가 매수와 하한가 매도를 제한한다. 2.0은 가격 한도에서 현금 매매를 허용한다.
// - 플레이어의 매매는 주가에 영향을 주지 않는다.

import type { DailyFlag, DailyLineRule, DailyLineScreen } from '../data/dailyLines.ts';
import { DAILY_LINES, RETIRED_DAILY_LINES } from '../data/dailyLines.ts';
import { COWORKER_DINNER_FOLLOW_UP, COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE, FIRST_WEEK_STORIES, LIFE_CARDS, type LifeCard } from '../data/lifeCards.ts';
import { MILESTONES, type MilestoneChoice } from '../data/milestones.ts';
import { CREDIT, DAILY_LINE_MEMORY, LIFE_CARD_DAILY_CHANCE, LIFE_CARD_MINUTES, MONEY } from '../data/money.ts';
import { ACCOUNT_MOOD } from '../data/conditions.ts';
import { TIME } from '../data/time.ts';
import { compareTime, isMarketOpen, playerStart, type GameTime } from './clock.ts';
import { accountMood, specialDaysOf, todayConditions, type AccountSnapshot, type TodayConditions } from './conditions.ts';
import { chapterLifeBlock, chapterLifeDay, chapterLifeMinute } from './chapterEvents.ts';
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

/**
 * gift: 받은 주식(친구가 시작했을 때 1주, 현금은 그대로), lottery: 초대 복권 당첨금 (V3-3)
 * borrow·repay·interest: 신용(빚투)으로 빌린 돈, 갚은 돈, 빌린 돈에 붙은 이자 (debt 칸에 빌린 돈의 증감)
 */
export type LedgerKind = 'buy' | 'sell' | 'living' | 'salary' | 'rent' | 'card' | 'fork' | 'reset' | 'gift' | 'lottery' | 'borrow' | 'repay' | 'interest';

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
  /** 신용: 빌린 돈의 증감 (원. 빌림·이자 +, 갚음 −) */
  debt?: number;
  /** 매도: 반대매매로 강제로 팔렸다 */
  forced?: boolean;
}

/** 신용(빚투): 증권 계좌에 빌린 돈 하나 (기획서 7장, 수치 src/data/money.ts CREDIT) */
export interface Credit {
  /** 빌린 돈 (원, 붙은 이자 포함) */
  debt: number;
  /** 이자를 이날(epoch day)까지 붙였다 */
  paidThrough: number;
  /** 지금까지 붙은 이자 합 (누적 수익에서 뺀다) */
  interest: number;
  /** 결산 때 담보 부족이었던 거래일. 다음 거래일 08:00에 다시 보고 반대매매한다 */
  short?: number;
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
  /** 첫 주 이야기에서 직접 고른 거래일. 옛 기록은 처음 카드가 나온 날을 쓴다. */
  chosenDay?: number;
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
  /** 전 거래일에 직접 고른 생활 선택의 후속 이야기 */
  lifeFollowUp?: string;
  /** 20:00 보유 종목 (수량, 그날 등락률) */
  holdings: { stock: string; qty: number; close: number; change: number }[];
  /** 신용: 20:00 빌린 돈, 담보 비율, 그날 붙은 이자, 담보 부족(다음 거래일 08:00 반대매매). 빌린 돈도 이자도 없던 날은 없음 */
  credit?: { debt: number; ratio: number; interest: number; short: boolean };
}

export interface Account {
  retired?: boolean;
  /** 이 장의 2.0 생활 카드 배치 기준. */
  lifeEventAge?: number;
  version: 1;
  seed: string;
  /** 처음 시작한 거래일 번호 */
  startDay: number;
  /** 이 계좌를 만든 첫날 18:30에 동기의 저녁 약속이 있다 */
  firstDayDinner?: boolean;
  /** 처음 시작한 첫 주에는 정해진 날의 생활 선택이 다음 거래일로 이어진다 */
  firstWeekStories?: boolean;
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
  /** 옛 저장과 클라우드 기록 비교의 호환을 위해 보존하는 값 */
  resets: number;
  /** 갈림길(src/data/milestones.ts): 뜬 것과 고른 것 */
  forks?: ForkShown[];
  /** 지금까지 판 손익 합 (매도 값 − 평균 매수 단가 × 수량). 장부를 덜어 내도 남는다 */
  realized?: number;
  /** 신용(빚투). 빌린 적이 없으면 없음 */
  credit?: Credit;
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
 * realized가 생기기 전 저장: 마지막 reset 장부 항목 이후의 판 손익을 다시 센다.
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
 * 지금 가진 종목의 평가 손익 + 지금까지 판 손익 − 신용 이자. 월급·생활비·월세·생활 카드는 섞이지 않는다.
 * 빌린 돈 자체는 손익이 아니다(빌려 산 주식의 평가 손익만 든다). rate는 처음 현금(MONEY.startCash)에 견준 비율.
 */
export function investProfit(a: Account, world: GameWorld, t: GameTime): { amount: number; held: number; realized: number; interest: number; rate: number } {
  const held = portfolio(a, world, t).holdings.reduce((s, h) => s + h.pnl, 0);
  const realized = a.realized ?? 0;
  const interest = a.credit?.interest ?? 0;
  const amount = held + realized - interest;
  return { amount, held, realized, interest, rate: amount / MONEY.startCash };
}

// ───────────────────────── 값 계산 ─────────────────────────

export function priceOf(world: GameWorld, stock: string, t: GameTime): number {
  return world.price(stock, t);
}

export interface Portfolio {
  cash: number;
  stocks: number;
  /** 신용으로 빌린 돈 (원, 없으면 0) */
  debt: number;
  /** 총 자산 = 현금 + 주식 평가 금액 − 빌린 돈 (내 돈) */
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
  const debt = a.credit?.debt ?? 0;
  return { cash: a.cash, stocks, debt, total: a.cash + stocks - debt, holdings };
}

/** 친구에게 보이는 보유 금액: 주식 평가 금액에서 현금으로 못 메운 신용 빌린 돈을 뺀 값 (내 돈으로 든 주식. 0 아래면 0) */
export function ownStocks(p: Portfolio): number {
  return Math.max(0, p.stocks - Math.max(0, p.debt - Math.max(0, p.cash)));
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
  const conditions = todayConditions(world, t, { asleep, account: accountSnapshot(a, world, t), playerStartDay: a.startDay });
  return a.retired ? { ...conditions, special: conditions.special.filter(id => id !== 'payday') } : conditions;
}

// ───────────────────────── 매수·매도 ─────────────────────────

export type TradeFail = 'closed' | 'notListed' | 'badQty' | 'upperLimit' | 'lowerLimit' | 'noCash' | 'notEnough' | 'noCredit';
/** pnl: 매도면 판 손익(매도 값 − 평균 매수 단가 × 수량). loan: 신용 매수로 빌린 돈. repaid: 매도로 갚은 빌린 돈 */
export type TradeResult = { ok: true; price: number; qty: number; amount: number; pnl?: number; loan?: number; repaid?: number } | { ok: false; reason: TradeFail };
/** 매수에 쓰는 돈: 현금만, 또는 신용(현금을 먼저 쓰고 모자란 만큼 빌린다) */
export type PayMode = 'cash' | 'credit';

interface TradeRules {
  readonly tradeAtPriceLimit: boolean;
  readonly creditPurchase: boolean;
}

export const LEGACY_TRADE_RULES: TradeRules = { tradeAtPriceLimit: false, creditPurchase: true };
export const CHAPTER_TRADE_RULES: TradeRules = { tradeAtPriceLimit: true, creditPurchase: false };

/** 화면에 보여 줄 이유 (종목 화면 안내 한 줄) */
export const TRADE_FAIL_TEXT: Record<TradeFail, string> = {
  closed: '장이 닫혀 있어요',
  notListed: '아직 상장되지 않은 종목이에요',
  badQty: '수량을 다시 확인해 주세요',
  upperLimit: '상한가라 파는 사람이 없어요',
  lowerLimit: '하한가라 사는 사람이 없어요',
  noCash: '현금이 모자라요',
  notEnough: '가진 수량보다 많아요',
  noCredit: '신용 한도가 모자라요',
};

function tradeCheck(world: GameWorld, stock: string, t: GameTime, qty: number, chapterTransition = false): TradeFail | { price: number; upper: number; lower: number } {
  if (!chapterTransition && !isMarketOpen(t.minute)) return 'closed';
  if (!Number.isInteger(qty) || qty <= 0) return 'badQty';
  // 개장 전 장 정리에는 직전 거래일 애프터 종가를 쓴다. 그날 상장됐는지도 함께 확인한다.
  const priceDay = chapterTransition && t.minute < TIME.preOpen ? Math.max(0, t.day - 1) : t.day;
  const day = world.day(priceDay).stocks[stock];
  if (!day) return 'notListed';
  const price = priceOf(world, stock, t);
  return { price, upper: day.upper, lower: day.lower };
}

/** 생활비 등으로 현금 잔액이 마이너스가 되면 매수에 쓸 수 있는 돈은 0원이다. */
export function availableCash(a: Account): number {
  return Math.max(0, a.cash);
}

/** 지금 살 수 있는 돈: 현금(마이너스면 0), 신용이면 더 빌릴 수 있는 만큼을 더한다 */
export function buyingPower(a: Account, world: GameWorld, t: GameTime, mode: PayMode = 'cash'): number {
  // 현금이 마이너스면 0 (마이너스 통장: 매수만 막고 강제 매도는 하지 않는다, 기획서 6장). 신용도 쓸 수 없다
  if (a.cash < 0) return 0;
  return availableCash(a) + (mode === 'credit' ? creditRoom(a, world, t) : 0);
}

/** 지금 매수할 수 있는 최대 수량 (안 되면 0). mode가 credit이면 신용 한도까지 */
export function maxBuy(a: Account, world: GameWorld, t: GameTime, stock: string,
  mode: PayMode = 'cash', rules = LEGACY_TRADE_RULES): number {
  sync(a, world, t); // 그날 아침 생활비 등이 빠진 뒤의 현금으로 센다
  const c = tradeCheck(world, stock, t, 1);
  if (typeof c === 'string' || (!rules.tradeAtPriceLimit && c.price >= c.upper)) return 0;
  if (mode === 'credit' && !rules.creditPurchase) return 0;
  return Math.max(0, Math.floor(buyingPower(a, world, t, mode) / c.price));
}

export function buy(a: Account, world: GameWorld, t: GameTime, stock: string, qty: number,
  mode: PayMode = 'cash', rules = LEGACY_TRADE_RULES): TradeResult {
  sync(a, world, t);
  const c = tradeCheck(world, stock, t, qty);
  if (typeof c === 'string') return { ok: false, reason: c };
  if (!rules.tradeAtPriceLimit && c.price >= c.upper) return { ok: false, reason: 'upperLimit' };
  if (mode === 'credit' && !rules.creditPurchase) return { ok: false, reason: 'noCredit' };
  const amount = c.price * qty;
  // 신용: 내 현금을 먼저 쓰고 모자란 만큼 빌린다
  const cash = availableCash(a);
  if (a.cash < 0 || (mode === 'cash' && amount > cash)) return { ok: false, reason: 'noCash' };
  const loan = mode === 'credit' ? Math.max(0, amount - cash) : 0;
  if (loan > 0 && loan > creditRoom(a, world, t)) return { ok: false, reason: 'noCredit' };
  const h = a.holdings[stock] ?? { qty: 0, avg: 0 };
  h.avg = (h.avg * h.qty + amount) / (h.qty + qty);
  h.qty += qty;
  a.holdings[stock] = h;
  if (loan > 0) borrow(a, world, t, loan);
  a.cash -= amount;
  a.ledger.push({ day: t.day, minute: t.minute, kind: 'buy', amount: -amount, stock, qty, price: c.price });
  a.everBought = true;
  if (a.firstBuyDay === undefined || t.day < a.firstBuyDay) a.firstBuyDay = t.day;
  return loan > 0 ? { ok: true, price: c.price, qty, amount, loan } : { ok: true, price: c.price, qty, amount };
}

export function sell(a: Account, world: GameWorld, t: GameTime, stock: string, qty: number,
  rules = LEGACY_TRADE_RULES): TradeResult {
  return checkedSale(a, world, t, stock, qty, rules, false);
}

/** 챕터 전량 정리용 매도. 거래 시간 밖에서도 선택 시점에 표시되는 마지막 가격을 쓴다. */
export function sellForChapterTransition(a: Account, world: GameWorld, t: GameTime, stock: string, qty: number): TradeResult {
  return checkedSale(a, world, t, stock, qty, CHAPTER_TRADE_RULES, true);
}

function checkedSale(a: Account, world: GameWorld, t: GameTime, stock: string, qty: number,
  rules: TradeRules, chapterTransition: boolean): TradeResult {
  sync(a, world, t);
  const c = tradeCheck(world, stock, t, qty, chapterTransition);
  if (typeof c === 'string') return { ok: false, reason: c };
  if (!rules.tradeAtPriceLimit && c.price <= c.lower) return { ok: false, reason: 'lowerLimit' };
  const h = a.holdings[stock];
  if (!h || h.qty < qty) return { ok: false, reason: 'notEnough' };
  return { ok: true, price: c.price, qty, ...sellAt(a, t, stock, qty, c.price) };
}

/** 판다 (값은 부른 쪽이 정한다). 판 돈으로 빌린 돈부터 갚는다 */
function sellAt(a: Account, t: GameTime, stock: string, qty: number, price: number, forced = false): { amount: number; pnl: number; repaid?: number } {
  const h = a.holdings[stock]!;
  const amount = price * qty;
  const pnl = (price - h.avg) * qty;
  a.realized = (a.realized ?? 0) + pnl;
  h.qty -= qty;
  if (h.qty === 0) delete a.holdings[stock];
  a.cash += amount;
  a.ledger.push({ day: t.day, minute: t.minute, kind: 'sell', amount, stock, qty, price, pnl, ...(forced ? { forced: true } : {}) });
  const repaid = repayFrom(a, t, Math.min(amount, debtOf(a)));
  return repaid > 0 ? { amount, pnl, repaid } : { amount, pnl };
}

// ───────────────────────── 신용 (빚투, 기획서 7장 "친구 피드백 뒤 결정") ─────────────────────────
// 빌린 돈은 계좌에 하나(종목마다 따로 두지 않는다). 수치는 src/data/money.ts CREDIT.
// 빌리고 갚는 것은 현금과 빌린 돈이 함께 움직여 총 자산이 그대로라 손익이 아니다. 이자만 손익(손해)에 든다.

/** 지금 빌린 돈 (원) */
export function debtOf(a: Account): number {
  return a.credit?.debt ?? 0;
}

/** 담보 비율 = (주식 평가 금액 + 현금) ÷ 빌린 돈. 빌린 돈이 없으면 Infinity */
export function marginRatio(a: Account, world: GameWorld, t: GameTime): number {
  const debt = debtOf(a);
  if (debt <= 0) return Infinity;
  return (portfolio(a, world, t).stocks + Math.max(0, a.cash)) / debt;
}

/** 지금 더 빌릴 수 있는 돈: 총 자산(빚을 뺀 내 돈) × 한도 − 이미 빌린 돈 */
export function creditRoom(a: Account, world: GameWorld, t: GameTime): number {
  const p = portfolio(a, world, t);
  return Math.max(0, Math.floor(p.total * CREDIT.limit - p.debt));
}

function borrow(a: Account, world: GameWorld, t: GameTime, amount: number): void {
  const c = (a.credit ??= { debt: 0, paidThrough: 0, interest: 0 });
  // 새로 빌리기 시작하면 이자는 다음 날 아침부터 붙는다
  if (c.debt <= 0) c.paidThrough = world.calendar.epochDayOf(t.day);
  c.debt += amount;
  a.cash += amount;
  a.ledger.push({ day: t.day, minute: t.minute, kind: 'borrow', amount, debt: amount });
}

/** 빌린 돈을 현금으로 amount만큼 갚는다(현금이 마이너스가 될 수도 있다: 부른 쪽이 정한다). 갚은 돈을 돌려준다 */
function repayFrom(a: Account, t: GameTime, amount: number): number {
  const c = a.credit;
  const x = Math.min(amount, c?.debt ?? 0);
  if (!c || x <= 0) return 0;
  c.debt -= x;
  a.cash -= x;
  if (c.debt <= 0) {
    c.debt = 0;
    c.short = undefined;
  }
  a.ledger.push({ day: t.day, minute: t.minute, kind: 'repay', amount: -x, debt: -x });
  return x;
}

/** 현금으로 갚기 (장이 닫혀 있어도 된다). 갚을 수 있는 만큼(현금과 빌린 돈 중 작은 쪽) 갚고, 갚은 돈을 돌려준다 */
export function repayCredit(a: Account, world: GameWorld, t: GameTime, amount = Infinity): number {
  sync(a, world, t);
  return repayFrom(a, t, Math.min(amount, Math.max(0, a.cash)));
}

/** 아침 기상: 지난 날 수만큼(주말 포함) 빌린 돈에 이자가 붙는다 */
function chargeInterest(a: Account, world: GameWorld, day: number): void {
  const c = a.credit;
  if (!c || c.debt <= 0) return;
  const today = world.calendar.epochDayOf(day);
  const days = today - c.paidThrough;
  if (days <= 0) return;
  c.paidThrough = today;
  const x = Math.round((c.debt * CREDIT.rate * days) / 365);
  if (x <= 0) return;
  c.debt += x;
  c.interest += x;
  a.ledger.push({ day, minute: MONEY.morningMinute, kind: 'interest', amount: 0, debt: x, note: `${days}일치` });
}

/**
 * 반대매매 (장이 열리는 08:00): 전날 결산에서 담보 부족이었고 지금도 기준 아래면, 담보 비율이 restoreRatio로 돌아올 만큼
 * 평가 금액이 큰 종목부터 강제로 판다. 상·하한가여도 판다. 다 팔고도 빌린 돈이 남으면 현금으로 갚는다(모자라면 현금이 마이너스: 마이너스 통장)
 */
function marginCall(a: Account, world: GameWorld, day: number): void {
  const c = a.credit;
  if (!c || c.short === undefined || c.short >= day) return;
  c.short = undefined;
  const t = { day, minute: TIME.preOpen };
  if (c.debt <= 0 || marginRatio(a, world, t) >= CREDIT.keepRatio) return;
  const r = CREDIT.restoreRatio;
  const p = portfolio(a, world, t);
  // x만큼 팔아 갚으면 (담보 − x) ÷ (빌린 돈 − x) = r 이 되는 x
  let need = (r * c.debt - (p.stocks + Math.max(0, a.cash))) / (r - 1);
  for (const h of [...p.holdings].sort((x, y) => y.value - x.value)) {
    if (need <= 0) break;
    if (h.price <= 0) continue;
    const qty = Math.min(h.qty, Math.ceil(need / h.price));
    sellAt(a, t, h.stock, qty, h.price, true);
    need -= qty * h.price;
  }
  if (Object.keys(a.holdings).length === 0 && c.debt > 0) repayFrom(a, t, c.debt);
}

/** 그날 반대매매로 팔린 것 (종목, 수량, 판 돈). 판 돈이 큰 순. 없으면 빈 목록 */
export function forcedSales(a: Account, day: number): { stock: string; qty: number; amount: number }[] {
  const by = new Map<string, { stock: string; qty: number; amount: number }>();
  for (const e of a.ledger) {
    if (e.day !== day || e.kind !== 'sell' || !e.forced || !e.stock) continue;
    const s = by.get(e.stock) ?? { stock: e.stock, qty: 0, amount: 0 };
    s.qty += e.qty ?? 0;
    s.amount += e.amount;
    by.set(e.stock, s);
  }
  return [...by.values()].sort((x, y) => y.amount - x.amount);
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
    if (card.weight <= 0 || (a.retired && card.employedOnly)) return false;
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
  if (isFirstWeekCard(a, shown)) {
    if (compareTime(t, shown) < 0 || chosenFirstWeekCard(a, t.day)) return false;
    shown.chosenDay = t.day;
  }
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
 * 일반 선택 카드는 다음 날 아침까지 고르지 않았으면 돈이 덜 드는 쪽(같으면 덤이 없는 쪽)으로 저절로 정한다.
 * 첫 주의 두 예정 카드는 다음 접속에서 직접 고를 때까지 남는다.
 * 창을 닫아 둔 사이의 카드가 다른 날 화면에 몰려 나오지 않게(금요일 모임 카드가 목요일에 뜨지 않게). 돈은 정한 때(그날 아침)에 나간다.
 */
function missCards(a: Account, day: number, minute: number): void {
  for (const shown of a.cards) {
    if (!shown.pending || shown.day >= day || isFirstWeekCard(a, shown)) continue;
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
    if (!card.always || card.weight <= 0 || (a.retired && card.employedOnly)) return false;
    if (a.cards.some(c => c.card === card.id && c.day < before && day - c.day < card.cooldown)) return false;
    const when = card.when;
    return (!when?.months || when.months.includes(Number(world.calendar.dateOf(day).slice(5, 7))))
      && (!when?.special || when.special.some(s => specialDaysOf(world.calendar, day, a.startDay).includes(s)));
  });
}

function chapterLifeCardDue(a: Account, world: GameWorld, day: number): boolean {
  const offset = day - a.startDay;
  const block = chapterLifeBlock(offset);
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
  }));
}

function chosenFirstWeekCard(a: Account, day: number): CardShown | undefined {
  return a.cards.find((card) =>
    (card.chosenDay ?? card.day) === day && !card.pending && !card.missed && card.choice !== undefined && isFirstWeekCard(a, card),
  );
}

/** 미룬 첫 주 이야기는 출근 뒤에 먼저 만난다. 직접 고르는 이야기는 하루에 한 편이다. */
export function nextFirstWeekCard(a: Account, t: GameTime): CardShown | undefined {
  if (!a.firstWeekStories || t.minute < TIME.preOpen || chosenFirstWeekCard(a, t.day)) return undefined;
  return a.cards.find((card) => card.pending && compareTime(card, t) <= 0 && isFirstWeekCard(a, card));
}

/** 지금(to)까지 지나간 일을 차례로 처리한다. 접속하지 않은 날들도 같다. 여러 번 불러도 같은 결과 */
export function sync(a: Account, world: GameWorld, to: GameTime): void {
  const elapsed = compareTime(to, a.at);
  if (elapsed < 0) return;
  // 이번에 처리할 것은 from 뒤부터. (생활 카드가 20:00 정각에 뜨는 날 결산이 함께 건너뛰어지지 않게, 움직이는 a.at이 아니라 처음 시각과 견준다)
  const from = a.at;
  // 저녁에 나오던 버전에서 같은 날 출근 뒤 기록을 이어 열면 옮겨진 카드도 준비한다.
  const moved = firstWeekStory(a, from.day);
  if (moved && from.minute >= moved.minute && !a.cards.some(c => c.day === from.day &&
    (a.lifeEventAge !== undefined || c.card === moved.card))) {
    cardStep(a, world, { day: from.day, minute: moved.minute }, world.calendar.dateOf(from.day), moved.card);
  }
  if (elapsed === 0) return;
  for (let day = from.day; day <= to.day; day++) {
    const date = world.calendar.dateOf(day);
    const story = fixedLifeCard(a, day);
    const lifePacing = a.lifeEventAge !== undefined;
    const minute = story?.minute ?? (lifePacing ? chapterLifeMinute(a.seed, date) : cardMinute(a.seed, date));
    const steps: { minute: number; run: () => void }[] = [
      { minute: MONEY.morningMinute, run: () => morning(a, world, day) },
      { minute, run: () => {
        if (!lifePacing || chapterLifeCardDue(a, world, day)) cardStep(a, world, a.at, date, story?.card);
      } },
      { minute: TIME.preOpen, run: () => marginCall(a, world, day) },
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
  chargeInterest(a, world, day);
  if (days > 0) {
    addFlow(a, { day, minute: m, kind: 'living', amount: -life.livingPerDay * days, note: `${days}일치` });
    a.livingPaidThrough = today;
  }
  const special = specialDaysOf(world.calendar, day, a.startDay);
  if (!a.retired && special.includes('payday')) addFlow(a, { day, minute: m, kind: 'salary', amount: MONEY.salary });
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

/** 장이 쉬는 날을 건너뛰고, 생활 이벤트에서 직접 고른 다음 거래일에 이어진다. */
export function lifeFollowUp(a: Account, day: number): string | undefined {
  const card = chosenFirstWeekCard(a, day - 1) ??
    a.cards.find((c) => c.card === COWORKER_DINNER_ID && c.day === day - 1 && !c.pending && !c.missed);
  if (!card) return undefined;
  const choice = card.choice;
  const story = firstWeekStory(a, card.day);
  return choice === 0 || choice === 1 ? (story?.followUp ?? COWORKER_DINNER_FOLLOW_UP)[choice] : undefined;
}

function cardStep(a: Account, world: GameWorld, t: GameTime, date: string, scheduled?: string): void {
  const story = scheduled ? LIFE_CARDS.find((card) => card.id === scheduled) : undefined;
  const shown = story ? showCard(a, world, t, date, story) : drawCard(a, world, t.day, t.minute);
  if (!shown) return;
  a.cards.push(shown);
  const card = LIFE_CARDS.find((c) => c.id === shown.card)!;
  if (!card.choices && card.cash) {
    addFlow(a, { ...t, kind: 'card', amount: card.cash, card: card.id, note: card.label });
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
  // 신용: 오늘 반대매매를 당했나, 빌린 돈이 있나, 담보 부족인가(다음 거래일 08:00 반대매매)
  if (forcedSales(a, day).length) flags.push('marginCall');
  const debt = debtOf(a);
  const ratio = marginRatio(a, world, t);
  const interest = a.ledger.filter((e) => e.day === day && e.kind === 'interest').reduce((s, e) => s + (e.debt ?? 0), 0);
  if (debt > 0) flags.push('onCredit');
  if (debt > 0 && ratio < CREDIT.keepRatio) {
    flags.push('marginShort');
    a.credit!.short = day;
  }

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
    a.retired ? RETIRED_DAILY_LINES : DAILY_LINES,
  );
  a.recentLines = [...a.recentLines, line].slice(-DAILY_LINE_MEMORY);
  const followUp = lifeFollowUp(a, day);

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
    ...(followUp ? { lifeFollowUp: followUp } : {}),
    holdings: p.holdings.map((h) => {
      const s = md.stocks[h.stock]!;
      // 등락은 증권 앱과 같은 기준: 전날 정규장 종가 → 오늘 정규장 종가 (상한가면 딱 +30%, src/ui/market.ts refPrice). close는 평가에 쓰는 20:00 값
      return { stock: h.stock, qty: h.qty, close: s.close, change: s.regularClose / s.base - 1 };
    }),
    ...(debt > 0 || interest > 0 ? { credit: { debt, ratio: Number.isFinite(ratio) ? ratio : 0, interest, short: flags.includes('marginShort') } } : {}),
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
  a.cards = a.cards.filter((c) => c.pending || (c.chosenDay ?? c.day) > day - CARD_KEEP_DAYS);
}

/** 20시 결산 (그날 기록). 아직 결산 전이면 없음 */
export function dailyRecord(a: Account, day: number): DayRecord | undefined {
  return a.days.find((d) => d.day === day);
}

/** 계좌 상태 이름 (평범/물림/대박) */
export function moodName(a: Account, world: GameWorld, t: GameTime): string {
  return ACCOUNT_MOOD.names[accountMood(accountSnapshot(a, world, t))];
}

