// 신용 매수(빚투): 빌리기·갚기, 이자, 담보 부족과 반대매매, 총 자산·누적 수익 (src/engine/player.ts 신용 칸)
import { describe, expect, it } from 'vitest';
import { CREDIT, MONEY } from '../data/money.ts';
import { createEventSource } from './events.ts';
import {
  accountSnapshot,
  buy,
  creditRoom,
  dailyRecord,
  debtOf,
  forcedSales,
  investProfit,
  loadAccount,
  marginRatio,
  maxBuy,
  newAccount,
  ownStocks,
  portfolio,
  repayCredit,
  saveAccount,
  sell,
  sync,
  type Account,
  type GameWorld,
} from './player.ts';
import { World } from './world.ts';

const world: GameWorld = new World({ seed: 'player', events: createEventSource() });
const cal = world.calendar;
const STOCK = 'hanbit-semi';
const at = (a: Account, d: number, h: number, m = 0) => ({ day: a.startDay + d, minute: h * 60 + m });

/** 첫날 10시에 신용으로 최대만큼 산 계좌 */
function leveraged(stock = STOCK): Account {
  const a = newAccount(world, '2026-11-16');
  const t = at(a, 0, 10);
  const n = maxBuy(a, world, t, stock, 'credit');
  const r = buy(a, world, t, stock, n, 'credit');
  expect(r.ok).toBe(true);
  return a;
}

describe('신용 매수', () => {
  it('현금을 먼저 쓰고 모자란 만큼 빌린다. 내 돈의 2배까지 살 수 있다', () => {
    const a = newAccount(world, '2026-11-16');
    const t = at(a, 0, 10);
    const price = world.price(STOCK, t);
    const cashMax = maxBuy(a, world, t, STOCK);
    const creditMax = maxBuy(a, world, t, STOCK, 'credit');
    expect(creditMax).toBe(Math.floor((a.cash * (1 + CREDIT.limit)) / price));
    // 현금으로 살 수 있는 만큼은 빌리지 않는다
    const small = buy(a, world, t, STOCK, Math.floor(cashMax / 2), 'credit');
    expect(small.ok && small.loan).toBeFalsy();
    expect(debtOf(a)).toBe(0);
    // 넘는 만큼만 빌린다
    const before = portfolio(a, world, t).total;
    const cash = a.cash;
    const n = maxBuy(a, world, t, STOCK, 'credit');
    const r = buy(a, world, t, STOCK, n, 'credit');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.loan).toBe(r.amount - cash);
    expect(debtOf(a)).toBe(r.loan);
    expect(a.cash).toBe(0);
    // 빌려도 총 자산(내 돈)은 그대로
    expect(portfolio(a, world, t).total).toBeCloseTo(before, 6);
    expect(portfolio(a, world, t).debt).toBe(r.loan);
    // 한도를 다 썼다
    expect(creditRoom(a, world, t)).toBeLessThan(price);
    expect(buy(a, world, t, STOCK, 1, 'credit')).toEqual({ ok: false, reason: 'noCredit' });
    expect(buy(a, world, t, STOCK, 1)).toEqual({ ok: false, reason: 'noCash' });
  });
  it('현금이 마이너스(마이너스 통장)면 신용으로도 못 산다', () => {
    const a = newAccount(world, '2026-11-16');
    a.cash = -10_000;
    const t = at(a, 0, 10);
    expect(maxBuy(a, world, t, STOCK, 'credit')).toBe(0);
    expect(buy(a, world, t, STOCK, 1, 'credit')).toEqual({ ok: false, reason: 'noCash' });
  });
  it('팔면 빌린 돈부터 갚고 남는 돈이 현금으로', () => {
    const a = leveraged();
    const debt = debtOf(a);
    const t = at(a, 0, 14);
    sync(a, world, t);
    const cash = a.cash;
    const qty = a.holdings[STOCK]!.qty;
    const part = sell(a, world, t, STOCK, Math.floor(qty / 4));
    expect(part.ok).toBe(true);
    if (!part.ok) return;
    expect(part.repaid).toBe(part.amount);
    expect(a.cash).toBe(cash);
    expect(debtOf(a)).toBe(debt - part.amount);
    const before = portfolio(a, world, t).total;
    const rest = sell(a, world, t, STOCK, a.holdings[STOCK]!.qty);
    expect(rest.ok).toBe(true);
    expect(debtOf(a)).toBe(0);
    expect(a.cash).toBeCloseTo(before, 6);
  });
  it('오른 값에 팔면 이자까지 붙은 빌린 돈을 먼저 갚고 나머지가 현금이 된다', () => {
    const a = leveraged();
    const loan = debtOf(a);
    const paid = a.holdings[STOCK]!.avg;
    // 사흘 넘게 들고 있다가 산 값보다 오른 첫 날 오후에 판다
    let d = 3;
    while (world.price(STOCK, at(a, d, 14)) <= paid * 1.02) d++;
    const t = at(a, d, 14);
    sync(a, world, t);
    const debt = debtOf(a);
    const interest = a.credit!.interest;
    expect(interest).toBeGreaterThan(0);
    expect(debt).toBe(loan + interest);
    const cash = a.cash;
    const r = sell(a, world, t, STOCK, a.holdings[STOCK]!.qty);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.pnl).toBeGreaterThan(0);
    expect(r.repaid).toBe(debt);
    expect(debtOf(a)).toBe(0);
    expect(a.credit!.short).toBeUndefined();
    expect(a.cash).toBe(cash + r.amount - debt);
    expect(a.ledger.filter((e) => e.kind === 'repay').at(-1)).toMatchObject({ day: t.day, minute: t.minute, amount: -debt, debt: -debt });
    // 누적 수익은 판 손익에서 이자를 뺀 값이고, 갚은 뒤에는 이자가 더 붙지 않는다
    const ip = investProfit(a, world, t);
    expect(ip.interest).toBe(interest);
    expect(ip.amount).toBeCloseTo(ip.realized - interest, 6);
    sync(a, world, at(a, d + 3, 21));
    expect(a.credit!.interest).toBe(interest);
    expect(debtOf(a)).toBe(0);
  });
  it('현금으로 직접 갚는다 (장이 닫혀도)', () => {
    const a = leveraged();
    const t = at(a, 0, 21);
    sync(a, world, t);
    a.cash = 300_000; // 갚을 현금
    const debt = debtOf(a);
    const total = portfolio(a, world, t).total;
    expect(repayCredit(a, world, t, 100_000)).toBe(100_000);
    expect(debtOf(a)).toBe(debt - 100_000);
    expect(repayCredit(a, world, t)).toBe(200_000); // 남은 현금만큼
    expect(a.cash).toBe(0);
    expect(portfolio(a, world, t).total).toBeCloseTo(total, 6);
    expect(repayCredit(a, world, t)).toBe(0);
  });
});

describe('이자', () => {
  it('다음 날 아침부터 날마다(주말 포함) 빌린 돈에 붙고, 누적 수익과 그날 손익에서 빠진다', () => {
    const a = leveraged();
    const debt = debtOf(a);
    // 첫날(월) 저녁까지는 이자가 없다
    sync(a, world, at(a, 0, 21));
    expect(debtOf(a)).toBe(debt);
    expect(dailyRecord(a, a.startDay)!.credit).toEqual({ debt, ratio: expect.any(Number), interest: 0, short: false });
    // 화요일 아침: 하루치
    const tue = at(a, 1, 7, 30);
    sync(a, world, tue);
    const one = Math.round((debt * CREDIT.rate) / 365);
    expect(debtOf(a)).toBe(debt + one);
    expect(a.ledger.filter((e) => e.kind === 'interest')).toEqual([{ day: a.startDay + 1, minute: MONEY.morningMinute, kind: 'interest', amount: 0, debt: one, note: '1일치' }]);
    // 누적 수익에서 빠진다
    const ip = investProfit(a, world, tue);
    expect(ip.interest).toBe(one);
    expect(ip.amount).toBeCloseTo(ip.held + ip.realized - one, 6);
    // 결산에 그날 이자가 보인다
    sync(a, world, at(a, 1, 21));
    expect(dailyRecord(a, a.startDay + 1)!.credit!.interest).toBe(one);
    // 다음 주 월요일 아침: 금·토·일 사흘치
    const fri = cal.indexOf('2026-11-20');
    const mon = cal.indexOf('2026-11-23');
    sync(a, world, { day: fri, minute: 21 * 60 });
    const d0 = debtOf(a);
    sync(a, world, { day: mon, minute: 7 * 60 + 30 });
    expect(debtOf(a)).toBe(d0 + Math.round((d0 * CREDIT.rate * 3) / 365));
  });
  it('빌린 돈이 없으면 이자도 없다', () => {
    const a = newAccount(world, '2026-11-16');
    buy(a, world, at(a, 0, 10), STOCK, 10, 'credit');
    sync(a, world, at(a, 5, 21));
    expect(a.ledger.some((e) => e.kind === 'interest' || e.kind === 'borrow')).toBe(false);
    expect(a.days.every((d) => !d.credit)).toBe(true);
  });
});

describe('담보 부족과 반대매매', () => {
  /** 결산 때 담보 비율이 ratio가 되도록 빌린 돈을 늘린 계좌 (값이 크게 빠진 것과 같은 꼴) */
  function short(ratio = 1.2): Account {
    const a = leveraged();
    const close = at(a, 0, 20);
    const p = portfolio(a, world, close);
    a.credit!.debt = Math.round((p.stocks + a.cash) / ratio);
    return a;
  }
  it('결산 때 기준 아래면 담보 부족, 다음 거래일 08:00에 담보 비율이 돌아올 만큼 강제로 판다', () => {
    const a = short(1.2);
    sync(a, world, at(a, 0, 21));
    const rec = dailyRecord(a, a.startDay)!;
    expect(rec.flags).toContain('marginShort');
    expect(rec.credit!.short).toBe(true);
    expect(rec.credit!.ratio).toBeCloseTo(1.2, 2);
    expect(rec.lineRule).toBe('margin-short');
    expect(a.credit!.short).toBe(a.startDay);
    // 아침 기상 때까지는 그대로
    const qty = a.holdings[STOCK]!.qty;
    sync(a, world, at(a, 1, 7, 59));
    expect(a.holdings[STOCK]!.qty).toBe(qty);
    // 08:00 반대매매. 강제로 판 것은 총 자산을 바꾸지 않는다(판 값 그대로 빚을 갚을 뿐)
    const open = at(a, 1, 8);
    const before = portfolio(a, world, open).total;
    sync(a, world, open);
    const sold = forcedSales(a, a.startDay + 1);
    expect(sold.length).toBe(1);
    expect(sold[0]!.qty).toBeGreaterThan(0);
    expect(a.holdings[STOCK]!.qty).toBe(qty - sold[0]!.qty);
    expect(marginRatio(a, world, open)).toBeGreaterThanOrEqual(CREDIT.restoreRatio);
    // 한 주라도 덜 팔았으면 되돌릴 비율 아래였다 (필요한 만큼만 판다)
    const price = world.price(STOCK, open);
    const less = (portfolio(a, world, open).stocks + Math.max(0, a.cash) + price) / (debtOf(a) + price);
    expect(less).toBeLessThan(CREDIT.restoreRatio);
    expect(portfolio(a, world, open).total).toBeCloseTo(before, 6);
    expect(a.credit!.short).toBeUndefined();
    const e = a.ledger.find((x) => x.kind === 'sell' && x.forced)!;
    expect(e.minute).toBe(8 * 60);
    // 그날 결산: 반대매매 한 줄
    sync(a, world, at(a, 1, 21));
    const rec2 = dailyRecord(a, a.startDay + 1)!;
    expect(rec2.flags).toContain('marginCall');
    expect(rec2.lineRule).toBe('margin-call');
  });
  it('밤사이 현금으로 갚아 기준을 넘기면 반대매매는 없다', () => {
    const a = short(1.3);
    sync(a, world, at(a, 0, 21));
    expect(a.credit!.short).toBe(a.startDay);
    a.cash += 3_000_000;
    repayCredit(a, world, at(a, 0, 22));
    sync(a, world, at(a, 1, 9));
    expect(forcedSales(a, a.startDay + 1)).toEqual([]);
  });
  it('다 팔고도 빌린 돈이 남으면 현금으로 갚고, 모자라면 마이너스 통장이 된다', () => {
    const a = short(0.6);
    sync(a, world, at(a, 1, 7, 59));
    const open = at(a, 1, 8);
    const before = portfolio(a, world, open).total;
    expect(before).toBeLessThan(0);
    sync(a, world, open);
    expect(a.holdings).toEqual({});
    expect(debtOf(a)).toBe(0);
    expect(a.cash).toBeCloseTo(before, 6);
    // 마이너스 통장: 매수는 막힌다
    expect(maxBuy(a, world, at(a, 1, 10), STOCK, 'credit')).toBe(0);
  });
  it('주말을 끼면 다음 거래일(월요일) 아침에', () => {
    const a = newAccount(world, '2026-11-20'); // 금요일
    const t = at(a, 0, 10);
    buy(a, world, t, STOCK, maxBuy(a, world, t, STOCK, 'credit'), 'credit');
    a.credit!.debt = Math.round(portfolio(a, world, at(a, 0, 20)).stocks / 1.1);
    sync(a, world, at(a, 1, 7, 30));
    expect(cal.dateOf(a.startDay + 1)).toBe('2026-11-23');
    expect(forcedSales(a, a.startDay + 1)).toEqual([]);
    sync(a, world, at(a, 1, 8));
    expect(forcedSales(a, a.startDay + 1).length).toBe(1);
  });
});

describe('총 자산과 저장', () => {
  it('총 자산·오늘 손익은 빌린 돈을 뺀 내 돈으로 센다', () => {
    const a = leveraged();
    const t = at(a, 0, 14);
    const p = portfolio(a, world, t);
    expect(p.total).toBeCloseTo(p.cash + p.stocks - p.debt, 6);
    // 첫날 손익 = 빌려 산 주식까지 포함한 평가 손익 (빌린 돈 자체는 손익이 아니다)
    const held = p.holdings.reduce((s, h) => s + h.pnl, 0);
    expect(accountSnapshot(a, world, t).today * MONEY.startCash).toBeCloseTo(held, 2);
  });
  it('친구에게 보이는 보유 금액은 현금으로 못 메운 빌린 돈을 뺀 값', () => {
    const a = leveraged();
    const t = at(a, 0, 14);
    sync(a, world, t);
    const p = portfolio(a, world, t);
    expect(ownStocks(p)).toBeCloseTo(Math.max(0, p.stocks - Math.max(0, p.debt - Math.max(0, p.cash))), 6);
    expect(ownStocks(p)).toBeLessThan(p.stocks);
    a.cash += p.debt; // 현금으로 다 메울 수 있으면 주식 평가 금액 그대로
    expect(ownStocks(portfolio(a, world, t))).toBeCloseTo(p.stocks, 6);
  });
  it('저장했다 불러와도 같다', () => {
    const a = leveraged();
    sync(a, world, at(a, 3, 21));
    expect(loadAccount(saveAccount(a))).toEqual(a);
  });
});
