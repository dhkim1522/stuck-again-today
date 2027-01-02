// 손익 크기별 반응 (이슈 #354, handoff/features/big-reactions.md)
import { describe, expect, it, vi } from 'vitest';

// 저장을 흉내 낸다: 같은 판을 다시 불러와 기록이 남는지 본다
const store = new Map<string, string>();
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
});
const events: string[] = [];
vi.stubGlobal('window', { dispatchEvent: (e: Event) => { events.push(e.type); return true; } });
vi.stubGlobal('CustomEvent', class { constructor(public type: string) {} });
const G = await import('./game.ts');
const { quote } = await import('./market.ts');
const { isBigMove } = await import('./notify.ts');
const R = await import('./bigReactions.ts');
const { BIG_REACTION } = await import('../data/bigReactions.ts');

describe('매도 한 번의 반응 크기', () => {
  const total = 10_000_000;
  /** 총자산 대비 share, 수익률 rate인 매도의 (손익, 받은 돈) */
  const sale = (share: number, rate: number) => {
    const pnl = Math.round(total * share);
    const cost = Math.round(pnl / rate);
    return [pnl, cost + pnl] as const;
  };

  it('총자산의 7% 이상을 벌거나 잃으면 크다', () => {
    expect(R.tradeReaction(...sale(BIG_REACTION.bigShare, 0.3), total)).toBe('big');
    expect(R.tradeReaction(...sale(-BIG_REACTION.bigShare, -0.3), total)).toBe('big');
    // 수익률이 작아도 금액이 크면 크다
    expect(R.tradeReaction(...sale(0.08, 0.01), total)).toBe('big');
    expect(R.tradeReaction(...sale(0.069, 0.3), total)).toBe('mid');
  });

  it('총자산의 2% 이상이면서 수익률이 ±5% 이상이면 중간이다', () => {
    expect(R.tradeReaction(...sale(BIG_REACTION.midShare, BIG_REACTION.midRate), total)).toBe('mid');
    expect(R.tradeReaction(...sale(-BIG_REACTION.midShare, -BIG_REACTION.midRate), total)).toBe('mid');
    expect(R.tradeReaction(...sale(0.019, 0.3), total)).toBe('quiet');
    expect(R.tradeReaction(...sale(0.03, 0.049), total)).toBe('quiet');
  });

  it('본전과 1주로 30%를 번 매도는 조용하다', () => {
    expect(R.tradeReaction(0, 1_000_000, total)).toBe('quiet');
    expect(R.tradeReaction(3_000, 13_000, total)).toBe('quiet');
    expect(R.tradeReaction(Number.NaN, 0, total)).toBe('quiet');
  });

  it('총자산이 0이어도 나누기 오류 없이 판정한다', () => {
    expect(R.tradeReaction(-500, 500, 0)).toBe('big');
  });
});

describe('들고 있는 종목의 장중 급등락', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 16, 13, 0));
  const g = G.start('물개');
  const d0 = g.clock.game.day;
  const ids = Object.keys(G.world.day(d0 + 1).stocks);

  /** 10시에 급등락인 (종목, 날) 하나 */
  function findMove(from: number) {
    for (let day = from; day < from + 400; day++) {
      const t = { day, minute: 10 * 60 };
      for (const stock of ids) {
        const q = quote(stock, t, G.world);
        if (!q.delisted && isBigMove(q)) return { stock, t };
      }
    }
    throw new Error('급등락을 찾지 못했다');
  }
  const { stock, t } = findMove(d0 + 1);

  it('들고 있지 않으면 알리지 않는다', () => {
    expect(R.unseenBigMove(g, t)).toBeUndefined();
  });

  it('장이 닫힌 때에는 알리지 않는다', () => {
    g.account.holdings[stock] = { qty: 1, avg: 1000 } as (typeof g.account.holdings)[string];
    expect(R.unseenBigMove(g, { day: t.day, minute: 7 * 60 })).toBeUndefined();
    expect(R.unseenBigMove(g, { day: t.day, minute: 21 * 60 })).toBeUndefined();
  });

  it('종목마다 거래일마다 한 번만 알린다', () => {
    const move = R.unseenBigMove(g, t);
    expect(move?.stock).toBe(stock);
    expect(move?.keys).toContain(R.bigMoveKey(stock, t.day));
    for (const key of move!.keys) G.markSeen(g, key);
    expect(R.unseenBigMove(g, t)).toBeUndefined();
    expect(R.unseenBigMove(g, { day: t.day, minute: 14 * 60 })).toBeUndefined();
    // 다음 급등락 날에는 다시 알린다
    const next = findMoveOf(stock, t.day + 1);
    expect(R.unseenBigMove(g, next)?.stock).toBe(stock);
  });

  it('저장했다가 이어해도 같은 날 다시 알리지 않는다', () => {
    G.save(g);
    const back = G.load();
    expect(back?.seen).toContain(R.bigMoveKey(stock, t.day));
    expect(R.unseenBigMove(back!, t)).toBeUndefined();
  });

  it('이미 급등락인 종목을 사면 곧바로 알리지 않는다', () => {
    const next = findMoveOf(stock, t.day + 1);
    R.markBigMoveSeen(g, stock, next);
    expect(R.unseenBigMove(g, next)).toBeUndefined();
    // 급등락이 아닌 때 산 기록은 남기지 않는다
    const before = g.seen.length;
    R.markBigMoveSeen(g, stock, { day: next.day, minute: 7 * 60 });
    expect(g.seen.length).toBe(before);
  });

  it('오늘 손익을 한 번 튀게 하는 신호를 보낸다', () => {
    R.bumpToday();
    expect(events).toContain(R.BUMP_TODAY);
  });

  function findMoveOf(id: string, from: number) {
    for (let day = from; day < from + 800; day++) {
      const at = { day, minute: 10 * 60 };
      const q = quote(id, at, G.world);
      if (!q.delisted && isBigMove(q)) return at;
    }
    throw new Error('다음 급등락을 찾지 못했다');
  }
});
