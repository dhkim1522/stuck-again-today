import { describe, expect, it } from 'vitest';
import { lifeMarkets } from '../../src/data/lifeMarkets.ts';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { applyLifeInput, checkClock, freshLife, validInput } from '../src/verifiedLife.ts';

describe('verified life inputs', () => {
  const { world, entryDay } = openChapterMarket(lifeMarkets[0]!, HOLIDAYS);
  const at = { day: entryDay, minute: 420 };
  const now = 1_000_000;
  function start() { return applyLifeInput(freshLife(), { kind: 'start', speed: 2 }, world, now); }

  it('accepts strictly typed cash orders, rejects client-supplied balances, prices and histories', () => {
    expect(validInput({ kind: 'buy', at, stock: world.stocks[0]!.id, qty: 2 })).toBe(true);
    for (const extra of [{ price: 0 }, { cash: 30 }, { history: [] }])
      expect(validInput({ kind: 'buy', at, stock: world.stocks[0]!.id, qty: 2, ...extra })).toBe(false);
    expect(validInput({ kind: 'settle', at, expectedCash: Infinity })).toBe(false);
  });

  it('enforces server time and prevents transport tolerance accumulating across changes of speed', () => {
    const run = start();
    const first = { kind: 'speed', speed: 3, at: { ...at, minute: 420.3 } } as const;
    checkClock(run, first, now);
    applyLifeInput(run, first, world, now);
    expect(() => checkClock(run, { kind: 'speed', speed: 2, at: { ...at, minute: 420.6 } }, now)).toThrow();
    expect(() => checkClock(run, { kind: 'settle', at: chapterDeadline(world.calendar, entryDay), expectedCash: 0 }, now)).toThrow();
    expect(() => checkClock(run, { kind: 'settle', at, expectedCash: 0 }, now)).toThrow();
    const end = chapterDeadline(world.calendar, entryDay);
    expect(() => checkClock(run, { kind: 'sell', stock: world.stocks[0]!.id, qty: 1,
      at: { ...end, minute: end.minute - 0.1 } }, now + 400 * 86400000)).toThrow();
  });

  it('rechecks stock, cash, card eligibility and story order', () => {
    const run = start();
    const open = { ...at, minute: 480 };
    applyLifeInput(run, { kind: 'work', at }, world, now);
    const stock = world.stocks[0]!.id;
    const price = world.price(stock, open);
    const cash = run.account.cash;
    applyLifeInput(run, { kind: 'buy', at: open, stock, qty: 1 }, world, now);
    expect(run.account.cash).toBe(cash - price);
    for (const invalid of [
      { kind: 'buy', at: open, stock, qty: Number.MAX_SAFE_INTEGER },
      { kind: 'card', at: open, key: 'missing', pick: 1 },
      { kind: 'story', at: open, step: 'reunion', accept: true },
    ] as const) expect(() => applyLifeInput(run, invalid, world, now)).toThrow();
  });
});
