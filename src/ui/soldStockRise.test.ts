// 매도한 종목이 크게 오르면 알려 주기 (이슈 #372, handoff/features/sold-stock-rise.md)
import { describe, expect, it, vi } from 'vitest';

// 저장을 흉내 낸다: 같은 판을 다시 불러와 기록이 남는지 본다
const store = new Map<string, string>();
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
});
vi.stubGlobal('window', { dispatchEvent: () => true });
vi.stubGlobal('CustomEvent', class { constructor(public type: string) {} });
const G = await import('./game.ts');
const { quote } = await import('./market.ts');
const R = await import('./soldStockRise.ts');
const { SOLD_STOCK_RISE, soldRiseText } = await import('../data/soldStockRise.ts');
type Account = import('../engine/player.ts').Account;
type Entry = Account['ledger'][number];
type Mate = import('../engine/soldStockMate.ts').SoldStockMate;

vi.useFakeTimers();
vi.setSystemTime(new Date(2026, 10, 16, 13, 0));
const g = G.start('물개');
const d0 = g.clock.game.day;
const t = { day: d0 + 30, minute: 10 * 60 };
const ids = Object.keys(G.world.day(t.day).stocks)
  .filter(id => !quote(id, t, G.world).delisted && quote(id, t, G.world).price > 0);
const [A, B, C] = ids as [string, string, string];
const price = (id: string, at = t) => quote(id, at, G.world).price;

/** 그 종목을 지금 값의 1/ratio에 판 기록(ratio 1.3 → 30% 오름) */
const sell = (stock: string, ratio: number, day = d0 + 5, extra: Partial<Entry> = {}): Entry => {
  const p = Math.floor(price(stock) / ratio);
  return { day, minute: 11 * 60, kind: 'sell', amount: p * 10, stock, qty: 10, price: p, ...extra };
};
const buy = (stock: string, day: number): Entry =>
  ({ day, minute: 11 * 60, kind: 'buy', amount: -price(stock) * 10, stock, qty: 10, price: price(stock) });
const account = (ledger: Entry[], more: Partial<Account> = {}) =>
  ({ ledger, holdings: {}, ...more }) as Pick<Account, 'ledger' | 'holdings' | 'recovery' | 'soldStockMates'>;
const pick = (ledger: Entry[], seen: string[] = [], more: Partial<Account> = {}, at = t) =>
  R.soldRiseCandidate(account(ledger, more), G.world, seen, at);

describe('매도한 종목의 오름폭', () => {
  it('마지막 매도가보다 30% 이상 오르면 알리고, 29.9%면 알리지 않는다', () => {
    const sold = Math.floor((price(A) * 100) / 130);
    const at30 = pick([{ ...sell(A, 1.3), price: sold }]);
    expect(at30?.stock).toBe(A);
    expect(at30?.pct).toBe(30);
    // 29.9%: 지금 값이 매도가의 1.299배
    const sold299 = Math.ceil(price(A) / 1.299);
    expect(Math.floor((price(A) * 100) / sold299) - 100).toBe(29);
    expect(pick([{ ...sell(A, 1.3), price: sold299 }])).toBeUndefined();
    expect(SOLD_STOCK_RISE.rate).toBe(0.3);
  });

  it('오름폭은 내림한 정수로 보여 준다', () => {
    const p = price(A);
    const sold = Math.floor(p / 1.357);
    const rise = pick([{ ...sell(A, 1.3), price: sold }])!;
    expect(rise.pct).toBe(Math.floor((p * 100) / sold) - 100);
    expect(Number.isInteger(rise.pct)).toBe(true);
    expect(soldRiseText('물개전자', rise.pct)).toBe(`물개전자 주식이 매도한 가격보다 ${rise.pct}% 올랐어요`);
  });

  it('일부만 팔아 아직 들고 있으면 알리지 않는다', () => {
    const holdings = { [A]: { qty: 5, avg: 1000 } } as unknown as Account['holdings'];
    expect(pick([sell(A, 2)], [], { holdings })).toBeUndefined();
  });

  it('나눠 팔았으면 마지막 매도 체결가가 기준이다', () => {
    // 먼저 싸게 판 뒤 마지막은 거의 지금 값에 팔았다 → 알리지 않는다
    expect(pick([sell(A, 2, d0 + 4), sell(A, 1.1, d0 + 5)])).toBeUndefined();
    // 반대로 마지막을 싸게 팔았으면 마지막 값으로 잰다
    const rise = pick([sell(A, 1.1, d0 + 4), sell(A, 1.5, d0 + 5)]);
    expect(rise?.stock).toBe(A);
    expect(rise?.pct).toBeGreaterThanOrEqual(49);
  });

  it('다시 사서 들고 있으면 빼고, 다시 사서 또 팔았으면 마지막 매도가로 잰다', () => {
    const holdings = { [A]: { qty: 10, avg: price(A) } } as unknown as Account['holdings'];
    expect(pick([sell(A, 2, d0 + 3), buy(A, d0 + 6)], [], { holdings })).toBeUndefined();
    expect(pick([sell(A, 2, d0 + 3), buy(A, d0 + 6), sell(A, 1.05, d0 + 8)])).toBeUndefined();
    expect(pick([sell(A, 1.05, d0 + 3), buy(A, d0 + 6), sell(A, 1.4, d0 + 8)])?.stock).toBe(A);
  });

  it('여럿이 기준을 넘으면 가장 많이 오른 하나만 알린다', () => {
    const rise = pick([sell(A, 1.4), sell(B, 2.2), sell(C, 1.6)]);
    expect(rise?.stock).toBe(B);
    expect(rise?.key).toBe(R.soldRiseKey(B, t.day));
  });
});

describe('빼는 매도', () => {
  it('반대매매로 정리된 종목은 알리지 않는다', () => {
    expect(pick([sell(A, 2, d0 + 5, { forced: true })])).toBeUndefined();
  });

  it('파산 정리 매도는 알리지 않는다', () => {
    const sale = sell(A, 2, d0 + 5);
    const recovery = {
      phase: 'grace', remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false,
      events: [{ kind: 'bankrupt', age: 29, date: G.world.calendar.dateOf(sale.day), minute: sale.minute, amount: 0 }],
    } as unknown as Account['recovery'];
    expect(pick([sale], [], { recovery })).toBeUndefined();
    // 다른 시각의 매도는 그대로 본다
    expect(pick([{ ...sale, minute: sale.minute + 1 }], [], { recovery })?.stock).toBe(A);
  });

  it('첫 매도 동기 이야기가 열렸거나 열릴 예정인 종목은 알리지 않는다', () => {
    const sale = sell(A, 2, d0 + 5);
    const mate = (m: Partial<Mate>): Partial<Account> => ({
      soldStockMates: [{ stock: A, sold: { day: sale.day, minute: sale.minute }, price: sale.price!, reportDay: d0 + 6, ...m }],
    });
    expect(pick([sale], [], mate({ reportOpen: true }))).toBeUndefined();
    expect(pick([sale], [], mate({ lunchOpen: true }))).toBeUndefined();
    // 아직 15:40 장면을 기다리는 중
    expect(pick([sale], [], mate({ reportDay: t.day }))).toBeUndefined();
    // 장면 없이 지나간 기록이면 알린다. 다른 종목도 그대로 본다
    expect(pick([sale], [], mate({ skipped: true }))?.stock).toBe(A);
    expect(pick([sale, sell(B, 1.5)], [], mate({ reportOpen: true }))?.stock).toBe(B);
  });
});

describe('알림 횟수와 간격', () => {
  const ledger = [sell(A, 3), sell(B, 3)];

  it('한 종목은 한 번만 알린다', () => {
    const first = pick(ledger)!;
    const seen = [R.soldRiseKey(first.stock, t.day - 40)];
    expect(pick(ledger, seen)?.stock).not.toBe(first.stock);
    expect(pick([sell(first.stock, 3)], seen)).toBeUndefined();
  });

  it('알림 사이는 15거래일을 띄운다. 14일째는 기다리고 15일째에 다음 종목을 알린다', () => {
    const seen = [R.soldRiseKey(A, t.day)];
    const d14 = { day: t.day + 14, minute: 10 * 60 };
    const d15 = { day: t.day + 15, minute: 10 * 60 };
    const low = (stock: string) => ({ ...sell(stock, 3), price: Math.floor(Math.min(price(stock), price(stock, d14), price(stock, d15)) / 3) });
    expect(SOLD_STOCK_RISE.gapDays).toBe(15);
    expect(pick([low(A), low(B)], seen, {}, d14)).toBeUndefined();
    expect(pick([low(A), low(B)], seen, {}, d15)?.stock).toBe(B);
  });

  it('간격을 기다리는 동안 기준을 넘은 종목은 간격이 지난 뒤에도 30% 이상이면 그때 알린다', () => {
    const half = Math.ceil(SOLD_STOCK_RISE.gapDays / 2);
    const seen = [R.soldRiseKey(A, t.day - half)];
    expect(pick([sell(B, 1.5)], seen)).toBeUndefined();
    const later = { day: t.day + half, minute: 10 * 60 };
    const sale = { ...sell(B, 1.5), price: Math.floor(price(B, later) / 1.5) };
    expect(pick([sale], seen, {}, later)?.stock).toBe(B);
  });
});

describe('게임 판 위에서', () => {
  it('장이 닫힌 때에는 알리지 않는다', () => {
    g.account.ledger.push(sell(A, 2));
    expect(R.unseenSoldRise(g, t)?.stock).toBe(A);
    expect(R.unseenSoldRise(g, { day: t.day, minute: 7 * 60 })).toBeUndefined();
    expect(R.unseenSoldRise(g, { day: t.day, minute: 21 * 60 })).toBeUndefined();
  });

  it('같은 거래일에 급등락 알림이 나왔으면 잇달아 띄우지 않는다', () => {
    const seen = g.seen;
    g.seen = [...seen, `move:${B}:${t.day}`];
    expect(R.unseenSoldRise(g, t)).toBeUndefined();
    g.seen = [...seen, `move:${B}:${t.day - 1}`];
    expect(R.unseenSoldRise(g, t)?.stock).toBe(A);
    g.seen = seen;
  });

  it('본 알림은 오래된 소식 기록에 밀려도 남는다', () => {
    const rise = R.unseenSoldRise(g, t)!;
    G.markSeen(g, rise.key);
    for (let i = 0; i < 320; i++) G.markSeen(g, `old:${i}`);
    expect(g.seen).toContain(rise.key);
    expect(g.seen.length).toBeLessThanOrEqual(300);
    expect(R.unseenSoldRise(g, { day: t.day + 20, minute: 10 * 60 })?.stock).not.toBe(A);
  });

  it('저장했다가 이어해도 같은 알림을 다시 띄우지 않는다', () => {
    G.save(g);
    const back = G.load()!;
    expect(back.seen.some(k => k.startsWith(`rise:${A}:`))).toBe(true);
    expect(R.unseenSoldRise(back, t)).toBeUndefined();
    expect(R.unseenSoldRise(back, { day: t.day + 40, minute: 10 * 60 })?.stock).not.toBe(A);
  });

  it('이 기능 이전의 저장(rise 기록 없음)도 장부만으로 오류 없이 판정한다', () => {
    const old = { ...g.account, soldStockMates: undefined, recovery: undefined };
    expect(() => R.soldRiseCandidate(old, G.world, [], t)).not.toThrow();
    expect(() => R.soldRiseCandidate({ ...old, ledger: [] }, G.world, [], t)).not.toThrow();
  });
});
