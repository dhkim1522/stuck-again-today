import { describe, expect, it, vi } from 'vitest';
import { MONEY } from '../data/money.ts';
import { buy, loadAccount, newAccount, saveAccount, sell, sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { world } = await import('./game.ts');
const { chapterAssetSummary, monthBudget } = await import('./budget.ts');
const { plainPct, signedWon } = await import('./format.ts');

const at = (date: string, minute = 10 * 60) => ({ day: world.calendar.indexOf(date), minute });

/** realDate에 시작해서 date까지 지낸 계좌 */
function lived(start: string, date: string) {
  const a = newAccount(world, start);
  const t = at(date);
  sync(a, world, t);
  return { a, t };
}

describe('이번 달 살림', () => {
  it('월급날 전: 아직 안 받았고, 월세는 1일 뒤에 시작해서 다음 달부터', () => {
    const { a, t } = lived('2026-11-16', '2026-11-20');
    const b = monthBudget(a, world.calendar, t);
    expect(b.month).toBe('2026-11');
    expect(b.salary).toEqual({ amount: 0, received: false, nextMonth: false, daysLeft: 5 });
    expect(b.rent).toEqual({ amount: 0, paid: false, nextMonth: true });
    expect(b.living).toEqual({ amount: -5 * MONEY.livingPerDay, days: 5 });
  });
  it('월급날 뒤: 받은 월급, 다음 월급날(12월 25일이 성탄절이라 24일)까지 남은 날', () => {
    const { a, t } = lived('2026-11-16', '2026-11-25');
    const b = monthBudget(a, world.calendar, t);
    expect(b.salary).toEqual({ amount: MONEY.salary, received: true, nextMonth: false, daysLeft: 29 });
  });
  it('월급날 뒤에 시작하면 다음 달부터', () => {
    const { a, t } = lived('2026-11-26', '2026-11-27');
    const b = monthBudget(a, world.calendar, t);
    expect(b.salary.nextMonth).toBe(true);
    expect(b.salary.daysLeft).toBe(27);
  });
  it('새 달: 월세(1일이 신정이라 4일)를 냈고, 연휴에 몰아 낸 생활비는 이번 달 날짜만 센다', () => {
    const { a, t } = lived('2026-11-16', '2027-01-04');
    const b = monthBudget(a, world.calendar, t);
    expect(b.month).toBe('2027-01');
    expect(b.rent).toEqual({ amount: -MONEY.rent, paid: true, nextMonth: false });
    // 12월 31일(휴장)~1월 4일이 한꺼번에 나갔지만 1월 몫은 4일치
    expect(b.living).toEqual({ amount: -4 * MONEY.livingPerDay, days: 4 });
    expect(b.salary).toEqual({ amount: 0, received: false, nextMonth: false, daysLeft: 21 });
    const cards = a.ledger.filter((e) => e.kind === 'card' && world.calendar.dateOf(e.day).startsWith('2027-01'));
    expect(b.card).toMatchObject({ amount: cards.reduce((s, e) => s + e.amount, 0), count: cards.length });
  });
  it.each([-170_000, -290_000])('생활 카드 수입·지출과 횟수를 각각 센다 (두 번째 지출 %d원)', expense => {
    const a = newAccount(world, '2026-01-12');
    const t = at('2026-02-19');
    a.ledger = [
      { ...at('2026-01-30'), kind: 'card', amount: -80_000 },
      { ...at('2026-02-04'), kind: 'card', amount: 320_000 },
      { ...at('2026-02-05'), kind: 'card', amount: 0 },
      { ...at('2026-02-13'), kind: 'card', amount: -30_000 },
      { ...t, kind: 'card', amount: expense },
      { ...at('2026-03-03'), kind: 'card', amount: 40_000 },
    ];
    const restored = loadAccount(saveAccount(a));
    const february = {
      amount: 290_000 + expense,
      count: 4,
      income: { amount: 320_000, count: 1 },
      expense: { amount: expense - 30_000, count: 2 },
    };
    expect(monthBudget(a, world.calendar, t).card).toEqual(february);
    expect(monthBudget(restored, world.calendar, t).card).toEqual(february);
    expect(monthBudget(restored, world.calendar, at('2026-03-03')).card).toEqual({
      amount: 40_000,
      count: 1,
      income: { amount: 40_000, count: 1 },
      expense: { amount: 0, count: 0 },
    });
  });
  it('달이 지나도 생활비 날 수는 그달의 날짜와 같다', () => {
    for (const date of ['2026-12-01', '2026-12-14', '2027-01-29', '2027-02-26']) {
      const { a, t } = lived('2026-11-16', date);
      const b = monthBudget(a, world.calendar, t);
      expect(b.living.days).toBe(Number(date.slice(8)));
      expect(b.living.amount).toBe(-b.living.days * MONEY.livingPerDay);
    }
  });
});

describe('금액 모양', () => {
  it('부호는 금액 쪽에만', () => {
    expect(signedWon(214_000)).toBe('+214,000원');
    expect(signedWon(-64_200)).toBe('-64,200원');
    expect(signedWon(0)).toBe('0원');
    expect(plainPct(0.0428)).toBe('4.3%');
    expect(plainPct(-0.0128)).toBe('1.3%');
  });
});

describe('이번 장 자산 내역', () => {
  it('첫날에 낸 생활비는 생활 수지에만 들어간다', () => {
    const { a, t } = lived('2026-01-12', '2026-01-12');
    expect(chapterAssetSummary(a, world, t, MONEY.startCash)).toEqual({
      netWorth: MONEY.startCash - MONEY.livingPerDay,
      investment: 0,
      living: -MONEY.livingPerDay,
    });
  });

  it('장 시작 잔액을 기준으로 매매 원금과 월간 장부를 생활 수지에서 분리한다', () => {
    const a = newAccount(world, '2026-01-12');
    const startCash = 7_000_000;
    a.cash = a.base = startCash;
    const id = 'mirae-chips';
    const purchase = buy(a, world, at('2026-01-12', 570), id, 2);
    expect(purchase.ok).toBe(true);
    if (!purchase.ok) return;
    const sale = sell(a, world, at('2026-01-13', 570), id, 1);
    expect(sale.ok).toBe(true);
    if (!sale.ok) return;
    const t = at('2026-02-02');
    sync(a, world, t);
    const investment = sale.price + world.price(id, t) - purchase.amount;
    const living = a.ledger.reduce((sum, entry) => sum + (entry.kind === 'buy' || entry.kind === 'sell' ? 0 : entry.amount), 0);
    const expected = { netWorth: startCash + investment + living, investment, living };
    expect(chapterAssetSummary(a, world, t, startCash)).toEqual(expected);
    const monthly = monthBudget(a, world.calendar, t);
    expect(monthly.month).toBe('2026-02');
    expect(monthly.salary.amount + monthly.rent.amount + monthly.living.amount + monthly.card.amount).not.toBe(living);

    // 지난 장부를 덜어 낸 저장도 현재 계좌와 장 시작 잔액으로 같은 요약을 만든다.
    const saved = structuredClone(a);
    saved.ledger = saved.ledger.filter(entry => world.calendar.dateOf(entry.day).startsWith('2026-02'));
    expect(chapterAssetSummary(saved, world, t, startCash)).toEqual(expected);
  });
});
