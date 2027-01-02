import type { Calendar } from '../calendar.ts';
import { recordRecoveryBuy } from '../recovery.ts';
import { isNewStoryMarket } from '../storyConditions.ts';
import { DELISTING_ORDER_BLOCKED } from '../../data/delistingCopy.ts';
import { TIME } from '../../data/time.ts';
import { isMarketOpen, type GameTime } from '../clock.ts';
import { isDelisted } from '../delisting.ts';
import { noteBoughtStock, noteSoldStock } from '../soldStockMate.ts';
import { borrow, creditRoom, repayFrom, sellAt } from './credit.ts';
import { addFlow, type Account, type GameWorld } from './state.ts';
import { sync } from './sync.ts';
import { priceOf } from './valuation.ts';

// 정해진 규칙
// - 매수·매도는 장이 열린 08:00~20:00에만, 그 순간 가격으로 바로 체결. 수수료·세금 없음.
// - 기존판은 상한가 매수와 하한가 매도를 제한한다. 2.0은 가격 한도에서 현금 매매를 허용한다.
// - 플레이어의 매매는 주가에 영향을 주지 않는다.

export type TradeFail = 'closed' | 'notListed' | 'delisted' | 'badQty' | 'upperLimit' | 'lowerLimit' | 'noCash' | 'notEnough' | 'noCredit' | 'repaying';
/** pnl: 매도면 판 손익(매도 값 − 평균 매수 단가 × 수량). loan: 신용 매수로 빌린 돈. repaid: 매도로 갚은 빌린 돈 */
export type TradeResult = { ok: true; price: number; qty: number; amount: number; pnl?: number; loan?: number; repaid?: number } | { ok: false; reason: TradeFail };
/** 매수에 쓰는 돈: 현금만, 또는 신용(현금을 먼저 쓰고 모자란 만큼 빌린다) */
export type PayMode = 'cash' | 'credit';

export interface TradeRules {
  readonly tradeAtPriceLimit: boolean;
  readonly creditPurchase: boolean;
}

export const LEGACY_TRADE_RULES: TradeRules = { tradeAtPriceLimit: false, creditPurchase: true };
export const CHAPTER_TRADE_RULES: TradeRules = { tradeAtPriceLimit: true, creditPurchase: false };
/** 새 이야기 판(life-v3)의 35~55세 장: 가격 한도에서도 사고팔고, 신용으로도 산다 (이야기 2 8절) */
export const CREDIT_CHAPTER_TRADE_RULES: TradeRules = { tradeAtPriceLimit: true, creditPurchase: true };

/** 신용이 열리는 장의 나이. 29세에는 없고 67세(은퇴 뒤)에는 닫힌다 */
export const CREDIT_AGES = { from: 35, to: 55 } as const;

/** 장 판의 매매 규칙. life-v1·v2 판과 29·67세는 예전처럼 현금만 */
export function chapterTradeRules(calendar: Pick<Calendar, 'lifeMarketSeed'> | undefined, age: number | undefined): TradeRules {
  return isNewStoryMarket(calendar) && age !== undefined &&
    age >= CREDIT_AGES.from && age <= CREDIT_AGES.to ? CREDIT_CHAPTER_TRADE_RULES : CHAPTER_TRADE_RULES;
}

/** 화면에 보여 줄 이유 (종목 화면 안내 한 줄) */
export const TRADE_FAIL_TEXT: Record<TradeFail, string> = {
  closed: '장이 닫혀 있어요',
  notListed: '아직 상장되지 않은 종목이에요',
  delisted: DELISTING_ORDER_BLOCKED,
  badQty: '수량을 다시 확인해 주세요',
  upperLimit: '상한가라 파는 사람이 없어요',
  lowerLimit: '하한가라 사는 사람이 없어요',
  noCash: '현금이 모자라요',
  notEnough: '가진 수량보다 많아요',
  repaying: '미납을 갚고 결산을 마치면 매수할 수 있어요',
  noCredit: '신용 한도가 모자라요',
};

function tradeCheck(a: Account, world: GameWorld, stock: string, t: GameTime, qty: number, chapterTransition = false): TradeFail | { price: number; upper: number; lower: number } {
  if (isDelisted(world.seed, stock, a.at)) return 'delisted';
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
  if (a.cash < 0 || a.recovery?.phase === 'repaying') return 0;
  return availableCash(a) + (mode === 'credit' ? creditRoom(a, world, t) : 0);
}

/** 지금 매수할 수 있는 최대 수량 (안 되면 0). mode가 credit이면 신용 한도까지 */
export function maxBuy(a: Account, world: GameWorld, t: GameTime, stock: string,
  mode: PayMode = 'cash', rules = LEGACY_TRADE_RULES): number {
  sync(a, world, t); // 그날 아침 생활비 등이 빠진 뒤의 현금으로 센다
  const c = tradeCheck(a, world, stock, t, 1);
  if (typeof c === 'string' || (!rules.tradeAtPriceLimit && c.price >= c.upper)) return 0;
  if (mode === 'credit' && !rules.creditPurchase) return 0;
  return Math.max(0, Math.floor(buyingPower(a, world, t, mode) / c.price));
}

export function buy(a: Account, world: GameWorld, t: GameTime, stock: string, qty: number,
  mode: PayMode = 'cash', rules = LEGACY_TRADE_RULES): TradeResult {
  sync(a, world, t);
  const c = tradeCheck(a, world, stock, t, qty);
  if (typeof c === 'string') return { ok: false, reason: c };
  if (!rules.tradeAtPriceLimit && c.price >= c.upper) return { ok: false, reason: 'upperLimit' };
  if (mode === 'credit' && !rules.creditPurchase) return { ok: false, reason: 'noCredit' };
  const amount = c.price * qty;
  // 신용: 내 현금을 먼저 쓰고 모자란 만큼 빌린다
  const cash = availableCash(a);
  if (a.recovery?.phase === 'repaying') return { ok: false, reason: 'repaying' };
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
  recordRecoveryBuy(a, world, t, amount);
  a.everBought = true;
  noteBoughtStock(a, stock);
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
  const c = tradeCheck(a, world, stock, t, qty, chapterTransition);
  if (typeof c === 'string') return { ok: false, reason: c };
  if (!rules.tradeAtPriceLimit && c.price <= c.lower) return { ok: false, reason: 'lowerLimit' };
  const h = a.holdings[stock];
  if (!h || h.qty < qty) return { ok: false, reason: 'notEnough' };
  const sold = sellAt(a, t, stock, qty, c.price);
  if (!chapterTransition) noteSoldStock(a, world, t, stock, c.price);
  return { ok: true, price: c.price, qty, ...sold };
}

/** 현금으로 갚기 (장이 닫혀 있어도 된다). 갚을 수 있는 만큼(현금과 빌린 돈 중 작은 쪽) 갚고, 갚은 돈을 돌려준다 */
export function repayCredit(a: Account, world: GameWorld, t: GameTime, amount = Infinity): number {
  sync(a, world, t);
  return repayFrom(a, t, Math.min(amount, Math.max(0, a.cash)));
}

// ───────────────────────── 친구 (V3-3): 받은 주식, 복권 당첨금 ─────────────────────────

/**
 * 받은 주식 (친구가 시작했을 때 둘 다 1주, 기획서 7장 "초대"): 받은 때의 값으로 산 것으로 친다.
 * 현금은 나가지 않고, 받은 값만큼은 매매가 아닌 드나듦(flow)이라 그날 손익에 들지 않는다. 그 뒤 오르내림만 누적 수익에 든다.
 * 돌려주는 값은 받은 때의 1주 값. 거래 대상이 아니면 받지 않고 0
 */
export function receiveStock(a: Account, world: GameWorld, t: GameTime, stock: string, qty = 1): number {
  sync(a, world, t);
  if (isDelisted(world.seed, stock, a.at) || !world.day(t.day).stocks[stock]) return 0;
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
