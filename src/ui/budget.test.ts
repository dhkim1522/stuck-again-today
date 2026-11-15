import { describe, expect, it, vi } from 'vitest';
import { MONEY } from '../data/money.ts';
import { newAccount, sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { world } = await import('./game.ts');
const { monthBudget } = await import('./budget.ts');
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
    expect(b.card).toEqual({ amount: cards.reduce((s, e) => s + e.amount, 0), count: cards.length });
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
