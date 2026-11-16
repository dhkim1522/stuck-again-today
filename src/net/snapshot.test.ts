import { describe, expect, it } from 'vitest';
import { createEventSource } from '../engine/events.ts';
import { buy, newAccount, portfolio, type GameWorld } from '../engine/player.ts';
import { World } from '../engine/world.ts';
import { EVENTS } from '../data/events.ts';
import { TIME } from '../data/time.ts';
import { MONEY } from '../data/money.ts';
import { sameSnapshot, snapshotOf } from './snapshot.ts';

const world: GameWorld = new World({ seed: TIME.worldSeed, events: createEventSource(EVENTS) });

describe('지금 상태 한 장', () => {
  it('보유 금액·종목별 수익률·평균 매수가·누적 수익률만, 현금·수량은 없다', () => {
    const a = newAccount(world, '2026-11-16');
    const t = { day: a.startDay, minute: 10 * 60 };
    const ids = Object.keys(world.day(a.startDay).stocks).slice(0, 2);
    buy(a, world, t, ids[0]!, 10);
    buy(a, world, t, ids[1]!, 3);
    const later = { day: a.startDay, minute: 14 * 60 + 10 };
    const s = snapshotOf(a, world, later);
    const p = portfolio(a, world, later);
    expect(s.held).toBe(Math.round(p.stocks));
    expect(s.date).toBe(world.calendar.dateOf(a.startDay));
    expect(s.minute).toBe(850);
    expect(s.holdings.map((h) => h.stock).sort()).toEqual([...ids].sort());
    for (const h of s.holdings) expect(h.rate).toBeCloseTo(p.holdings.find((x) => x.stock === h.stock)!.pnlRate, 10);
    expect(s.totalRate).toBeCloseTo(p.holdings.reduce((x, h) => x + h.pnl, 0) / MONEY.startCash, 10);
    expect(Object.keys(s).sort()).toEqual(['date', 'held', 'holdings', 'minute', 'totalRate']);
    expect(Object.keys(s.holdings[0]!).sort()).toEqual(['avg', 'rate', 'stock']);
    // 평가 금액이 큰 순
    const values = s.holdings.map((h) => p.holdings.find((x) => x.stock === h.stock)!.value);
    expect(values[0]).toBeGreaterThanOrEqual(values[1]!);
    // 종목 id는 서버가 받는 모양 (server/src/index.ts cleanSnapshot)
    for (const h of s.holdings) expect(h.stock).toMatch(/^[A-Za-z0-9._-]{1,40}$/);
  });

  it('보유가 없으면 0원·빈 목록', () => {
    const a = newAccount(world, '2026-11-16');
    const s = snapshotOf(a, world, { day: a.startDay, minute: 9 * 60 });
    expect(s).toMatchObject({ held: 0, totalRate: 0, holdings: [] });
  });

  it('같은 값이면 다시 올리지 않아도 된다', () => {
    const base = { held: 100, totalRate: 0.1, holdings: [{ stock: 'a', rate: 0.2 }], date: '2026-11-16', minute: 600 };
    expect(sameSnapshot(base, { ...base, minute: 700 })).toBe(true);
    expect(sameSnapshot(base, { ...base, held: 101 })).toBe(false);
    expect(sameSnapshot(null, base)).toBe(false);
  });
});
