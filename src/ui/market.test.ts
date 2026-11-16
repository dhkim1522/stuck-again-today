import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('location', { hash: '' });
const { world } = await import('./game.ts');
const M = await import('./market.ts');

// 2026-11-20(금)은 5번째 거래일, 다음 거래일은 월요일
const fri = world.calendar.indexOf('2026-11-20');
const id = 'hanbit-semi';

describe('증권 앱이 보여 주는 값', () => {
  it('장중 값과 오늘 등락은 전날 종가(20:00)에서 잰다', () => {
    const t = { day: fri, minute: 10 * 60 };
    const q = M.quote(id, t);
    const d = world.day(fri).stocks[id]!;
    expect(q.price).toBe(d.prices[119]);
    expect(q.base).toBe(world.day(fri - 1).stocks[id]!.close);
    expect(q.change).toBeCloseTo(q.price / q.base - 1);
  });
  it('장 열기 전에는 어제 하루를 보여 준다', () => {
    const t = { day: fri, minute: 7 * 60 + 30 };
    const prev = world.day(fri - 1).stocks[id]!;
    expect(M.quote(id, t).price).toBe(prev.close);
    expect(M.quote(id, t).base).toBe(world.day(fri - 2).stocks[id]!.close);
    expect(M.series(id, 'd', t).label).toBe('어제');
    expect(M.series(id, 'd', t).s.length).toBe(720);
  });
  it('장 열기 전 "어제 종가"가 장이 열린 뒤 오늘 등락의 기준이다 (값이 그대로면 0%)', () => {
    const before = M.quote(id, { day: fri, minute: 7 * 60 + 59 });
    const after = M.quote(id, { day: fri, minute: 8 * 60 + 1 });
    expect(after.base).toBe(before.price);
  });
  it('1일 차트는 지금까지 지난 분만큼, 1주 차트는 지난 거래일부터', () => {
    const t = { day: fri, minute: 9 * 60 };
    expect(M.series(id, 'd', t).s.length).toBe(60); // 08:01 ~ 09:00
    const w = M.series(id, 'w', t);
    expect(w.base).toBe(world.day(fri - 5).stocks[id]!.close);
    expect(w.s[w.s.length - 1]).toBe(M.quote(id, t).price);
  });
  it('많이 움직인 순', () => {
    const list = M.movers({ day: fri, minute: 14 * 60 });
    for (let i = 1; i < list.length; i++) expect(Math.abs(list[i - 1]!.change)).toBeGreaterThanOrEqual(Math.abs(list[i]!.change));
  });
  it('장이 닫힌 때의 한 줄', () => {
    expect(M.closedText({ day: fri, minute: 21 * 60 })).toBe('장 마감 · 월요일 08:00에 열려요');
    expect(M.closedText({ day: fri - 1, minute: 21 * 60 })).toBe('장 마감 · 내일 08:00에 열려요');
    expect(M.closedText({ day: fri, minute: 7 * 60 })).toBe('장 열기 전 · 08:00에 열려요');
  });
});
