import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const G = await import('./game.ts');
const D = await import('./dex.ts');
const M = await import('./moments.ts');
const { pickScene } = await import('../engine/scenes.ts');
const { placeAt } = await import('../engine/conditions.ts');
const { EVENTS } = await import('../data/events.ts');
const { recentNews } = await import('./news.ts');
const { sync } = await import('../engine/player.ts');

describe('사건 도감', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 14, 10, 0));
  const g = G.start('물개');
  const t = { day: g.clock.game.day + 10, minute: 23 * 60 };

  it('처음 본 소식으로 칸이 열리고, 결말을 보면 도장이 찍힌다(같은 결말은 한 번)', () => {
    const all = recentNews(t, 10).flatMap((x) => x.items);
    expect(all.length).toBeGreaterThan(0);
    for (const e of all) D.recordDex(g, e);
    for (const e of all) D.recordDex(g, e);
    const p = D.dexProgress(g);
    expect(p.seen).toBe(new Set(all.map((e) => e.item.template)).size);
    expect(p.total).toBe(EVENTS.length);
    const ended = all.find((e) => D.dexEndings(g, e.item.template).seen > 0);
    if (ended) {
      const r = D.dexEndings(g, ended.item.template);
      expect(r.seen).toBeLessThanOrEqual(r.total);
      expect(new Set(D.dexOf(g)[ended.item.template]!.endings).size).toBe(D.dexOf(g)[ended.item.template]!.endings.length);
    }
  });

  it('결말 도장 수는 사건마다 본 결말의 합, 결말 목록은 단계 순서대로 마지막 단계만', () => {
    const dex = D.dexOf(g);
    expect(D.dexProgress(g).stamps).toBe(Object.values(dex).reduce((n, d) => n + d.endings.length, 0));
    for (const e of EVENTS) {
      const list = D.dexEndingList(e.id);
      expect(list.length).toBe(D.dexEndings(g, e.id).total);
      expect(list.length).toBeGreaterThan(0);
      const order = Object.keys(e.stages);
      expect(list.map((x) => order.indexOf(x.k))).toEqual([...list.map((x) => order.indexOf(x.k))].sort((a, b) => a - b));
      for (const x of list) expect(e.stages[x.k]!.next?.length ?? 0).toBe(0);
    }
  });

  it('도감 칸의 이름: events.ts의 name, 없으면 첫 단계 제목(종목·사람 자리는 ○○)', () => {
    for (const e of EVENTS) {
      const n = D.dexName(e.id);
      expect(n.length).toBeGreaterThan(0);
      expect(n).not.toMatch(/[{}]/);
      if (e.name) expect(n).toBe(e.name);
    }
  });
});

describe('특별 장면의 때', () => {
  const g = G.start('둘');
  const d0 = g.clock.game.day;
  const cond = (day: number) => ({ ...placeHome(day) });
  function placeHome(day: number) {
    const p = placeAt(21 * 60);
    return { date: '', day, minute: 21 * 60, weekday: 1, place: p.id, placeName: p.name, timeOfDay: 'night' as const, session: 'closed' as const, season: 'autumn' as const, weather: 'clear' as const, special: [], events: { today: [], ongoing: [] }, fearGreed: 50, account: 'normal' as const };
  }
  const rules = [
    { scene: 'homeNight', place: 'home' as const },
    { scene: 'paydayHome', place: 'home' as const, moment: ['payday' as const] },
  ];

  it('월급날이면 특별 장면, 7거래일 쉰다(나온 그날은 계속)', () => {
    // 월급날 찾기
    let pay = -1;
    for (let n = d0; n < d0 + 40 && pay < 0; n++) {
      sync(g.account, G.world, { day: n, minute: 21 * 60 });
      if (g.account.ledger.some((e) => e.kind === 'salary' && e.day === n)) pay = n;
    }
    expect(pay).toBeGreaterThan(0);
    const t = { day: pay, minute: 21 * 60 };
    const m = M.specialMoment(g, t);
    expect(m).toBe('payday');
    expect(pickScene(cond(pay), rules, {}, m)?.scene).toBe('paydayHome');
    M.markMoment(g, 'payday', pay);
    expect(M.specialMoment(g, t)).toBe('payday'); // 그날은 계속
    // 평소 날에는 특별 장면이 아니다
    expect(pickScene(cond(pay + 1), rules, {}, undefined)?.scene).toBe('homeNight');
  });

  it('월급날 장면의 폰 값은 실제 월급·월세·생활비, 잔액은 실제 현금 (이사했으면 월세 85만)', () => {
    let pay = -1;
    for (let n = d0; n < d0 + 40 && pay < 0; n++) if (g.account.ledger.some((e) => e.kind === 'salary' && e.day === n)) pay = n;
    const t = { day: pay, minute: 18 * 60 + 30 };
    const v = M.momentPhone(g, t, 'payday');
    expect(v.salary).toBe(250);
    expect(v.rent).toBe(65);
    expect(v.living).toBeGreaterThanOrEqual(70);
    expect(v.start).toBe(g.account.cash - 2_500_000);
    // 폰에는 그날 실제로 움직이는 월급 한 줄만: 마지막 잔액 = 실제 현금
    expect(v.pay?.map((p) => p[2])).toEqual([250]);
    expect(v.start! + v.pay!.reduce((s, p) => s + p[2] * 10_000, 0)).toBe(g.account.cash);
    const moved = { ...g, account: { ...g.account, forks: [{ id: 'move-tworoom', day: d0, pending: false, choice: 'yes' as const }] } };
    expect(M.momentPhone(moved, t, 'payday').rent).toBe(85);
  });

  it('물린 날 장면의 폰 값은 오늘 계좌 등락과 손익', () => {
    const t = { day: d0, minute: 19 * 60 };
    const v = M.momentPhone(g, t, 'bigLoss');
    expect(v.change).toMatch(/^[+-]?\d+\.\d%$/);
    expect(v.amount).toMatch(/^[+-]?[\d,]+$/);
    expect(v.rows).toEqual([]);
  });

  it('물린 날 폰과 결산: 아침에 판 종목도 그날 손익에 들어간다 (판 손익은 장부에 남는다)', async () => {
    const { buy, sell, newAccount } = await import('../engine/player.ts');
    const Mk = await import('./market.ts');
    const a = newAccount(G.world, G.world.calendar.dateOf(d0));
    const id = 'hanbit-semi';
    // 전날에 사 두고, 오늘 아침에 판다
    expect(buy(a, G.world, { day: d0, minute: 10 * 60 }, id, 10).ok).toBe(true);
    const r = sell(a, G.world, { day: d0 + 1, minute: 9 * 60 }, id, 10);
    const bought = a.ledger.find((e) => e.kind === 'buy')!;
    expect(r.ok && r.pnl).toBe(r.ok ? (r.price - bought.price!) * 10 : NaN);
    expect(a.ledger.find((e) => e.kind === 'sell')?.pnl).toBe(r.ok ? r.pnl : NaN);
    const sold = Mk.daySells(a, d0 + 1);
    expect(sold).toEqual([{ stock: id, qty: 10, pnl: r.ok ? r.pnl : 0, rate: expect.any(Number) }]);
    const t = { day: d0 + 1, minute: 19 * 60 };
    const row = Mk.stockDayPnl(a, t).find((s) => s.stock === id)!;
    // 아침에 들고 있던 10주 × 전날 20:00 값(계좌 기준)에서 판 값까지
    expect(row.pnl).toBeCloseTo(((r.ok ? r.price : 0) - Mk.prevClose(id, d0 + 1)) * 10);
    const v = M.momentPhone({ ...g, account: a }, t, 'bigLoss');
    expect(v.rows?.[0]?.[0]).toBe(id);
  });

  it('최근 7거래일 안에 나왔으면 쉬고, 7거래일이 지나면 다시', () => {
    let pay = -1;
    for (let n = d0; n < d0 + 40 && pay < 0; n++) if (g.account.ledger.some((e) => e.kind === 'salary' && e.day === n)) pay = n;
    const t = { day: pay, minute: 21 * 60 };
    g.moments = { payday: pay - 3 };
    expect(M.specialMoment(g, t)).toBeUndefined();
    g.moments = { payday: pay - 7 };
    expect(M.specialMoment(g, t)).toBe('payday');
  });

  it('반대매매 날: 쉬는 중이어도 나오고, 폰에는 팔린 종목·주 수·담보 비율', async () => {
    const { buy, sell, newAccount, maxBuy } = await import('../engine/player.ts');
    const a = newAccount(G.world, G.world.calendar.dateOf(d0));
    const id = 'hanbit-semi';
    const t0 = { day: d0, minute: 10 * 60 };
    expect(buy(a, G.world, t0, id, maxBuy(a, G.world, t0, id, 'credit'), 'credit').ok).toBe(true);
    // 이튿날 08:00에 판 것을 반대매매로 친다
    expect(sell(a, G.world, { day: d0 + 1, minute: 9 * 60 }, id, 7).ok).toBe(true);
    a.ledger.find((e) => e.kind === 'sell')!.forced = true;
    const t = { day: d0 + 1, minute: 19 * 60 };
    const mg = { ...g, account: a, moments: { marginCall: d0 - 1, bigLoss: d0 - 1 } };
    expect(M.todayMoments(mg, t)).toContain('marginCall');
    expect(M.specialMoment(mg, t)).toBe('marginCall');
    const v = M.momentPhone(mg, t, 'marginCall');
    expect(v.stock).toBe(id);
    expect(v.qty).toBe('7');
    expect(v.change).toMatch(/^[+-]?\d+\.\d%$/);
    expect(v.ratio).toMatch(/^\d+%$/);
    expect(v.amount).toBeUndefined();
  });
});
