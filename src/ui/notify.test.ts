import { describe, expect, it, vi } from 'vitest';

// 브라우저 알림을 흉내 낸다: 보낸 글을 모은다
const sent: string[] = [];
class FakeNotification {
  static permission = 'granted';
  constructor(_t: string, o: { body: string }) {
    sent.push(o.body);
  }
}
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
vi.stubGlobal('window', { Notification: FakeNotification });
vi.stubGlobal('Notification', FakeNotification);
const G = await import('./game.ts');
const N = await import('./notify.ts');
const { buy, sync } = await import('../engine/player.ts');
const { NOTICES, fillNotice } = await import('../data/notices.ts');
/** 글이 바뀌어도 시험이 깨지지 않게: 그 글의 {…} 앞부분 */
const head = (text: string) => text.split('{')[0]!;

describe('켜 둔 동안의 알림', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 16, 13, 0)); // 현실 낮
  const g = G.start('물개');
  const d0 = g.clock.game.day;

  it('켜지 않았으면 보내지 않는다', () => {
    N.notifyBetween(g, { day: d0, minute: 19 * 60 + 59 }, { day: d0, minute: 20 * 60 }, true);
    expect(sent.length).toBe(0);
  });

  it('창이 숨겨져 있을 때만, 결산은 하루 한 번, 하루 넷까지', () => {
    N.notifyState(g).on = true;
    const t = { day: d0 + 1, minute: 10 * 60 };
    sync(g.account, G.world, t);
    const id = Object.keys(G.world.day(t.day).stocks)[0]!;
    buy(g.account, G.world, t, id, 1);
    const before = { day: d0 + 1, minute: 19 * 60 + 59 };
    const after = { day: d0 + 1, minute: 20 * 60 };
    sync(g.account, G.world, after);
    N.notifyBetween(g, before, after, false);
    expect(sent.length).toBe(0); // 보고 있으면 안 보낸다
    N.notifyBetween(g, before, after, true);
    expect(sent.some((s) => s.includes(head(NOTICES.settle)))).toBe(true);
    const n = sent.length;
    N.notifyBetween(g, before, after, true);
    expect(sent.filter((s) => s.includes(head(NOTICES.settle))).length).toBe(1);
    expect(sent.length).toBeLessThanOrEqual(Math.max(n, 4));
    for (const s of sent) expect(s.startsWith(NOTICES.prefix)).toBe(true);
  });

  it('밤에는 모았다가 아침에 하나로', () => {
    const h = G.start('둘');
    N.notifyState(h).on = true;
    vi.setSystemTime(new Date(2026, 10, 17, 23, 30));
    const t = { day: h.clock.game.day + 1, minute: 20 * 60 };
    sync(h.account, G.world, t);
    const before = sent.length;
    N.notifyBetween(h, { day: t.day, minute: 19 * 60 + 59 }, t, true);
    expect(sent.length).toBe(before);
    const quiet = N.notifyState(h).quiet;
    expect(quiet).toBeGreaterThan(0);
    vi.setSystemTime(new Date(2026, 10, 18, 7, 30));
    N.notifyBetween(h, t, t, true);
    expect(sent[sent.length - 1]).toBe(NOTICES.prefix + fillNotice(NOTICES.night, { count: quiet }));
  });

  it('알림 글의 {…}는 보낼 때 모두 채워진다', () => {
    const values = { stock: '새싹바이오', tag: '소문', title: '제목', change: '+12.0%', pnl: '+1,000원', count: 3 };
    const texts = [NOTICES.news, NOTICES.move, NOTICES.upper, NOTICES.lower, NOTICES.settle, NOTICES.payday, NOTICES.night];
    for (const x of texts) expect(fillNotice(x, values)).not.toMatch(/[{}]/);
  });
});
