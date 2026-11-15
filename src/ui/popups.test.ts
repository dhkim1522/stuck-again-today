import { describe, expect, it, vi } from 'vitest';

// 브라우저 대신: 주소와 저장소만 흉내 낸다
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const G = await import('./game.ts');
const { nextCard, unseenSettle, settleSeen } = await import('./popups.ts');
const { chooseCard, sync } = await import('../engine/player.ts');
const { todayPnl } = await import('./market.ts');

describe('저절로 뜨는 것: 생활 카드와 20시 결산', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 14, 10, 0));
  const g = G.start('물개');
  const d0 = g.clock.game.day;

  it('오늘 뜬 카드는 한 번 보면 다시 뜨지 않는다', () => {
    const t = { day: d0, minute: 12 * 60 };
    sync(g.account, G.world, t);
    const c = nextCard(g, t);
    expect(c?.card).toBe('subscriptions'); // 첫날 10:01 구독료 (시드 live)
    G.markSeen(g, `card:${c!.key}`);
    expect(nextCard(g, t)).toBeUndefined();
  });

  it('고르는 카드는 그날 고를 때까지 뜨고, 날이 지나면 다른 날 화면에 나오지 않는다', () => {
    const t = { day: d0 + 3, minute: 13 * 60 };
    sync(g.account, G.world, t);
    const c = nextCard(g, t)!;
    expect(c.pending).toBe(true);
    const evening = { day: d0 + 3, minute: 23 * 60 };
    sync(g.account, G.world, evening);
    expect(nextCard(g, evening)?.key).toBe(c.key);
    const later = { day: d0 + 4, minute: 9 * 60 };
    sync(g.account, G.world, later);
    expect(nextCard(g, later)?.key).not.toBe(c.key);
    expect(c.pending).toBe(false);
    expect(c.missed).toBe(true);
    expect(chooseCard(g.account, c.key, 1, later)).toBe(false);
  });

  it('결산은 20시 뒤에 한 번, 본 뒤에 잠잘 수 있다', () => {
    const t = { day: d0 + 4, minute: 20 * 60 + 30 };
    sync(g.account, G.world, t);
    const rec = unseenSettle(g, t)!;
    expect(rec.day).toBe(t.day);
    expect(settleSeen(g, t)).toBe(false);
    G.markSeen(g, `settle:${rec.day}`);
    expect(unseenSettle(g, t)).toBeUndefined();
    expect(settleSeen(g, t)).toBe(true);
    // 결산 뒤에도 오늘 손익은 결산의 값
    expect(todayPnl(g.account, t).rate).toBe(rec.pnlRate);
  });
});
