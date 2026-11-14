import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('location', { hash: '' });
const { world } = await import('./game.ts');
const N = await import('./news.ts');

const mon = world.calendar.indexOf('2026-11-23');

describe('뉴스', () => {
  it('지켜보는 동안 나온 소식만 새로 뜬다', () => {
    const all = N.newsBetween({ day: mon, minute: 7 * 60 }, { day: mon, minute: 25 * 60 });
    expect(all.length).toBeGreaterThan(0);
    for (const e of all) expect(e.item.date).toBe('2026-11-23');
    // 둘로 나눠 지켜봐도 같은 소식이 한 번씩만
    const a = N.newsBetween({ day: mon, minute: 7 * 60 }, { day: mon, minute: 13 * 60 });
    const b = N.newsBetween({ day: mon, minute: 13 * 60 }, { day: mon, minute: 25 * 60 });
    expect([...a, ...b].map((e) => e.item.id)).toEqual(all.map((e) => e.item.id));
    // 날이 바뀌었으면(잠든 사이) 띄우지 않는다
    expect(N.newsBetween({ day: mon - 1, minute: 23 * 60 }, { day: mon, minute: 8 * 60 })).toEqual([]);
  });
  it('뉴스 탭: 날짜별로, 새것이 위, 아직 안 나온 소식은 없다', () => {
    const t = { day: mon, minute: 12 * 60 };
    const groups = N.recentNews(t);
    expect(groups[0]!.label).toBe('오늘');
    // 자정 넘긴 소식(전날 25:00 = 01:00)까지 실제 시각으로 비교한다
    const real = (e: { item: { date: string; minute: number } }) => Date.parse(e.item.date) / 60_000 + e.item.minute;
    for (const g of groups) for (let i = 1; i < g.items.length; i++) expect(real(g.items[i - 1]!)).toBeGreaterThanOrEqual(real(g.items[i]!));
    for (const e of groups[0]!.items) expect(e.item.minute).toBeLessThanOrEqual(12 * 60);
    // 월요일 목록에는 주말 소식이 토·일 날짜로 들어간다
    const dates = groups.map((g) => g.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });
  it('소식마다 움직임 한 줄', () => {
    const t = { day: mon, minute: 20 * 60 };
    for (const g of N.recentNews(t)) for (const e of g.items) {
      const m = N.newsMove(e, t);
      expect(m.label.length).toBeGreaterThan(0);
      expect(Number.isFinite(m.change)).toBe(true);
    }
  });
});
