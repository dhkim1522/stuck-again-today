import { ACCOUNT_MOOD } from '../../data/conditions.ts';
import { MONEY } from '../../data/money.ts';
import { isEmployed } from '../employment.ts';
import type { GameTime } from '../clock.ts';
import { accountMood, todayConditions, type AccountSnapshot, type TodayConditions } from '../conditions.ts';
import { isNewStoryMarket } from '../storyConditions.ts';
import type { Account, GameWorld } from './state.ts';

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

/** 오늘 손익률의 분모. 새 이야기 시장은 전날 들고 있던 돈(주식 평가액 + 남은 현금), 옛 판은 전날 총자산 */
export function pnlBase(a: Account, world: Pick<GameWorld, 'calendar'>): number {
  return a.grossBase !== undefined && isNewStoryMarket(world.calendar) ? a.grossBase : a.base;
}

/** 오늘 손익률. 분모가 0 이하면 0 */
export function pnlRateOf(a: Account, world: Pick<GameWorld, 'calendar'>, pnl: number): number {
  const base = pnlBase(a, world);
  return base > 0 ? pnl / base : 0;
}

/** 계좌 상태 판정용 숫자 (오늘 손익률, 최근 며칠 누적) */
export function accountSnapshot(a: Account, world: GameWorld, t: GameTime): AccountSnapshot {
  const total = portfolio(a, world, t).total;
  const today = pnlRateOf(a, world, total - a.base - a.flow);
  let recent = 1 + today;
  for (const d of a.days.slice(-(ACCOUNT_MOOD.recentDays - 1))) recent *= 1 + d.pnlRate;
  return { today, recent: recent - 1 };
}

export function conditionsFor(a: Account, world: GameWorld, t: GameTime, asleep = false): TodayConditions {
  const conditions = todayConditions(world, t, { asleep, account: accountSnapshot(a, world, t), playerStartDay: a.startDay });
  if (isEmployed(a)) return conditions;
  const paid = a.ledger.some(entry => entry.kind === 'salary' && entry.day === t.day);
  return { ...conditions, ...(!a.retired && !asleep ? { place: 'home', placeName: '집' } : {}),
    special: paid ? conditions.special : conditions.special.filter(id => id !== 'payday') };
}

/** 계좌 상태 이름 (평범/물림/대박) */
export function moodName(a: Account, world: GameWorld, t: GameTime): string {
  return ACCOUNT_MOOD.names[accountMood(accountSnapshot(a, world, t))];
}
