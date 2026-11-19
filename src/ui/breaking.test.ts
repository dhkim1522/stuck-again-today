import { describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
});
const G = await import('./game.ts');
const B = await import('./breaking.ts');
const C = await import('./calls.ts');
const { EVENTS } = await import('../data/events.ts');
const { recentNews } = await import('./news.ts');
const { buy } = await import('../engine/player.ts');
import type { NewsEntry } from './news.ts';

const { world } = G;
const D = 40; // 세계 첫날부터 40거래일 뒤 (시작 날짜가 바뀌어도 그대로)
const all: NewsEntry[] = [];
for (let d = D - 25; d <= D; d++) all.push(...recentNews({ day: d, minute: 26 * 60 - 1 }, 1).flatMap((g) => g.items).filter((e) => e.day === d));

describe('속보: 호재·악재', () => {
  it('소식의 방향으로 정한다 (영향표 부호 × 단계 방향)', () => {
    expect(all.length).toBeGreaterThan(50);
    for (const e of all) {
      const tpl = EVENTS.find((x) => x.id === e.item.template)!;
      const v = B.verdictOf(e.item);
      if (e.item.direction === 0) expect(v).toBe('none');
      if (e.item.layer === 'company' && tpl.impact.target) {
        expect(v).toBe(Math.sign(tpl.impact.target) * e.item.direction > 0 ? 'good' : Math.sign(tpl.impact.target) * e.item.direction < 0 ? 'bad' : 'none');
      }
      const text = B.verdictText(e.item);
      if (v === 'none') expect(text).toBe('');
      else expect(text.endsWith('?')).toBe(e.item.tag === '소문');
    }
    // 호재도 악재도 나온다
    expect(all.some((e) => B.verdictOf(e.item) === 'good')).toBe(true);
    expect(all.some((e) => B.verdictOf(e.item) === 'bad')).toBe(true);
  });

  it('제목에서 종목 이름을 뗀다 (잘리지 않게, 이름뿐이면 그대로)', () => {
    for (const e of all.filter((x) => x.item.stock)) {
      const h = B.headOf(e.item);
      expect(h.length).toBeGreaterThan(0);
      expect(e.item.title.endsWith(h)).toBe(true);
    }
    const one = all.find((x) => x.item.stock && x.item.title.includes(','))!;
    if (one) expect(B.headOf(one.item).startsWith(',')).toBe(false);
  });
});

describe('속보: 세기', () => {
  const g = G.start('물개');
  it('시장 전체 공식 발표는 큰 사건, 가진 종목은 내 종목, 나머지는 보통', () => {
    const t = { day: D, minute: 26 * 60 - 1 };
    for (const e of all) {
      const t2 = { day: e.day, minute: 26 * 60 - 1 };
      const lv = B.levelOf(e, g.account, t2);
      if (e.item.layer === 'macro' && e.item.tag === '공식 발표') expect(lv).toBe(3);
      if (lv === 2) throw new Error('가진 것이 없는데 내 종목');
    }
    // 종목을 사면 그 종목 소식은 내 종목 이상
    const e = all.find((x) => x.item.stock && x.day === D && B.levelOf(x, g.account, t) === 1)!;
    const at = { day: D, minute: 10 * 60 };
    expect(buy(g.account, world, at, e.item.stock!, 1).ok).toBe(true);
    expect(B.levelOf(e, g.account, t)).toBe(2);
    expect(B.ownText(e.item, g.account)).toBe('보유 1주');
  });

  it('하루에 둘째 큰 사건부터는 내 종목 세기로', () => {
    expect(B.claimLevel(3, 999)).toBe(3);
    expect(B.claimLevel(3, 999)).toBe(2);
    expect(B.claimLevel(1, 999)).toBe(1);
    expect(B.claimLevel(3, 1000)).toBe(3);
  });

  it('같은 때 여럿이면 가장 센 것', () => {
    const t = { day: D, minute: 26 * 60 - 1 };
    const list = all.filter((x) => x.day === D);
    const i = B.strongest(list, g.account, t);
    const best = B.levelOf(list[i]!, g.account, t);
    for (const e of list) expect(B.levelOf(e, g.account, t)).toBeLessThanOrEqual(best);
  });
});

describe('오늘의 판단', () => {
  it('기업 속보에서 연 종목의 당일 체결과 이전 저장의 판단을 결산에 표시한다', () => {
    const g = G.start('물개');
    const stockNews = all.filter((x) => x.day === D && x.item.stock);
    const ids = [...new Set(stockNews.map((x) => x.item.stock!))];
    expect(ids.length).toBeGreaterThanOrEqual(4);
    const pick = ids.slice(0, 4).map((id) => stockNews.find((x) => x.item.stock === id)!);
    const t = { day: D, minute: 10 * 60 };
    g.calls = pick.slice(1).map(({ item }, i) => ({
      day: D, news: item.id, stock: item.stock!, kind: i === 0 ? 'buy' : 'watch',
      price: world.price(item.stock!, t),
    }));
    const r = buy(g.account, world, t, pick[0]!.item.stock!, 1);
    expect(r.ok).toBe(true);
    if (r.ok) C.traded(g, pick[0]!.item.stock!, 'buy', r.price, t, pick[0]!);
    const lines = C.dayCalls(g, D);
    expect(lines.length).toBe(3);
    expect(lines[0]).toMatchObject({ stock: pick[0]!.item.stock, label: '매수', after: false });
    const end = world.price(pick[0]!.item.stock!, { day: D, minute: 20 * 60 });
    expect(lines[0]!.rate).toBeCloseTo(end / (r.ok ? r.price : 1) - 1);
    for (const l of lines.slice(1)) expect(l).toMatchObject({ label: '지켜봄', after: true });
    // 지난 소식(뉴스 탭에서 다시 연 것)에서 고른 것은 남기지 않는다
    const old = all.find((x) => x.day === D - 1 && x.item.stock)!;
    C.traded(g, old.item.stock!, 'sell', world.price(old.item.stock!, t), t, old);
    expect(g.calls!.some((c) => c.news === old.item.id)).toBe(false);
    // 같은 소식으로 다시 체결하면 기존 기록만 바꾼다.
    C.traded(g, pick[2]!.item.stock!, 'buy', world.price(pick[2]!.item.stock!, t), t, pick[2]!);
    expect(g.calls!.filter((c) => c.news === pick[2]!.item.id)).toMatchObject([{ kind: 'buy', done: true }]);
  });
});
