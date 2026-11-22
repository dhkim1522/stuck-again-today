import { CREDIT, MONEY } from '../../data/money.ts';
import { TIME } from '../../data/time.ts';
import type { GameTime } from '../clock.ts';
import type { Account, GameWorld } from './state.ts';
import { portfolio } from './valuation.ts';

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

export function borrow(a: Account, world: GameWorld, t: GameTime, amount: number): void {
  const c = (a.credit ??= { debt: 0, paidThrough: 0, interest: 0 });
  // 새로 빌리기 시작하면 이자는 다음 날 아침부터 붙는다
  if (c.debt <= 0) c.paidThrough = world.calendar.epochDayOf(t.day);
  c.debt += amount;
  a.cash += amount;
  a.ledger.push({ day: t.day, minute: t.minute, kind: 'borrow', amount, debt: amount });
}

/** 빌린 돈을 현금으로 amount만큼 갚는다(현금이 마이너스가 될 수도 있다: 부른 쪽이 정한다). 갚은 돈을 돌려준다 */
export function repayFrom(a: Account, t: GameTime, amount: number): number {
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

/** 판다 (값은 부른 쪽이 정한다). 판 돈으로 빌린 돈부터 갚는다 */
export function sellAt(a: Account, t: GameTime, stock: string, qty: number, price: number, forced = false): { amount: number; pnl: number; repaid?: number } {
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

/** 아침 기상: 지난 날 수만큼(주말 포함) 빌린 돈에 이자가 붙는다 */
export function chargeInterest(a: Account, world: GameWorld, day: number): void {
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
export function marginCall(a: Account, world: GameWorld, day: number): void {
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
