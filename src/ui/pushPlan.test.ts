import { describe, expect, it, vi } from 'vitest';

// 닫아 둔 동안의 알림 계획 (V3-5): 지금 계좌·시계 그대로 앞으로 올 알림과 그 현실 시각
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
const P = await import('./pushPlan.ts');
const N = await import('./notify.ts');
const { buy, sync, loadAccount, saveAccount } = await import('../engine/player.ts');
const { advance } = await import('../engine/clock.ts');
const { specialDaysOf } = await import('../engine/conditions.ts');
const { quote } = await import('./market.ts');
const { NOTICES } = await import('../data/notices.ts');
const head = (text: string) => text.split('{')[0]!;

describe('닫아 둔 동안의 알림 계획', () => {
  vi.useFakeTimers();
  const start = new Date(2026, 10, 16, 9, 30).getTime(); // 현실 월요일 09:30
  vi.setSystemTime(start);
  const g = G.start('물개');
  const t0 = G.now(g);
  // 오늘 많이 움직인 종목 셋을 산다
  const movers = Object.keys(G.world.day(t0.day).stocks)
    .map((id) => ({ id, c: Math.abs(quote(id, { day: t0.day, minute: 15 * 60 }).change) }))
    .sort((a, b) => b.c - a.c)
    .slice(0, 3);
  sync(g.account, G.world, t0);
  for (const m of movers) buy(g.account, G.world, t0, m.id, 1);
  N.notifyState(g).on = true;
  const realNow = start + 60_000;
  const plan = P.planPush(g, realNow);

  it('게임 시각 ↔ 현실 시각 (잠든 02:00~07:00은 건너뛴다)', () => {
    for (const m of [1, 90, 1139, 1140, 1141, 5000]) {
      const t = advance(g.clock.game, m);
      expect(G.now(g, P.realAt(g, t))).toEqual(t);
    }
    const twice = { ...g, clock: { ...g.clock, speed: 2 } };
    expect(P.realAt(twice, advance(g.clock.game, 120)) - g.clock.real).toBe(60 * 60_000);
  });

  it('앞으로 올 것만, 시각 순, 이름표는 하나씩', () => {
    expect(plan.length).toBeGreaterThan(3);
    expect(plan.every((i) => i.at > realNow && i.at <= realNow + P.PLAN.hours * 3_600_000)).toBe(true);
    expect([...plan].sort((a, b) => a.at - b.at)).toEqual(plan);
    expect(new Set(plan.map((i) => i.key)).size).toBe(plan.length);
    for (const i of plan) expect(i.body).not.toMatch(/[{}]/);
  });

  it('20:00 결산: 날마다 하나, 손익은 그날 실제 결산과 같다', () => {
    const settles = plan.filter((i) => i.kind === 'settle');
    expect(settles.length).toBeGreaterThanOrEqual(3);
    const a = loadAccount(saveAccount(g.account));
    for (const s of settles) {
      const day = Number(s.key.slice(2));
      const t = { day, minute: 20 * 60 };
      expect(s.at).toBe(P.realAt(g, t));
      sync(a, G.world, t);
      const rec = a.days.find((r) => r.day === day)!;
      expect(s.body).toContain(Math.abs(rec.pnl).toLocaleString('ko-KR'));
      expect(s.body.startsWith(head(NOTICES.settle))).toBe(true);
    }
  });

  it('±10%·상하한가: 가진 종목이 처음 닿은 때, 종목마다 하루 한 번', () => {
    for (const i of plan.filter((x) => x.kind === 'move')) {
      const [, id, day] = i.key.split(':');
      const minute = t0.minute + Math.round((i.at - P.realAt(g, { day: Number(day), minute: t0.minute })) / 60_000);
      const q = quote(id!, { day: Number(day), minute });
      expect(q.limit != null || Math.abs(q.change) >= 0.1).toBe(true);
      const prev = quote(id!, { day: Number(day), minute: minute - 1 });
      expect(minute - 1 <= 8 * 60 || !(prev.limit != null || Math.abs(prev.change) >= 0.1)).toBe(true);
    }
  });

  it('소문·공식 발표는 가진 종목 것만', () => {
    const held = new Set(movers.map((m) => m.id));
    for (const i of plan.filter((x) => x.kind === 'news')) {
      const [day] = [...Array(P.PLAN.days + 1).keys()].map((k) => t0.day + k).filter((d) => G.world.day(d).news.some((n) => `n:${n.id}` === i.key));
      const n = G.world.day(day!).news.find((x) => `n:${x.id}` === i.key)!;
      expect(held.has(n.stock!)).toBe(true);
      expect(['소문', '공식 발표']).toContain(n.tag);
    }
  });

  it('월급날이 앞에 있으면 그날 아침', () => {
    // 월급날까지 시계를 옮긴 계좌
    let d = t0.day;
    while (!specialDaysOf(G.world.calendar, d, g.account.startDay).includes('payday')) d++;
    const h = { ...g, clock: { ...g.clock, game: { day: d - 1, minute: 21 * 60 } } };
    const p = P.planPush(h, h.clock.real);
    const pay = p.find((i) => i.kind === 'payday');
    expect(pay?.at).toBe(P.realAt(h, { day: d, minute: 7 * 60 }));
    expect(pay?.body).toBe(NOTICES.payday);
  });

  it('가진 종목이 없으면 결산·월급날만', () => {
    const empty = G.start('빈');
    const p = P.planPush(empty, empty.clock.real + 60_000);
    expect(p.every((i) => i.kind === 'settle' || i.kind === 'payday')).toBe(true);
  });

  it('잠자기로 시계가 바뀌면 계획도 바뀐다', () => {
    const h = { ...g, clock: { ...g.clock, game: { day: t0.day + 1, minute: 7 * 60 }, real: realNow } };
    expect(P.planPush(h, realNow)).not.toEqual(plan);
  });

  it('웹 푸시를 쓰는 기기에서는 켜 둔 동안의 알림이 쉰다 (두 번 오지 않게)', () => {
    const t = { day: t0.day, minute: 19 * 60 + 59 };
    const after = { day: t0.day, minute: 20 * 60 };
    sync(g.account, G.world, after);
    N.setPushOn(true);
    N.notifyBetween(g, t, after, true);
    expect(sent.length).toBe(0);
    N.setPushOn(false);
    N.notifyBetween(g, t, after, true);
    expect(sent.some((s) => s.includes(head(NOTICES.settle)))).toBe(true);
  });
});
