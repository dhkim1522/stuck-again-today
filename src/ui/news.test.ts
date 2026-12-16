import { describe, expect, it, vi } from 'vitest';
import type { NewsItem } from '../engine/events.ts';
import type { GameWorld } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { newGame, world } = await import('./game.ts');
const { latestNews } = await import('./market.ts');
const { dailyAttention } = await import('./DailyAttention.tsx');
const { sourceDayNews } = await import('./marketNews.ts');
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

describe('장 시작 이후 공개된 기사', () => {
  const monday = '2026-11-23';
  const friday = '2026-11-20';
  const stock = 'mirae-chips';
  const base = world.day(mon).news.find(item => item.stock)!;
  const article = (id: string, date: string, minute: number): NewsItem => ({
    ...base, id, story: id, title: id, template: 'calendar-test', layer: 'company', stock, date, minute, impact: undefined,
  });
  const beforeChapter = article('지난 거래일', friday, 1439);
  const saturday = article('토요일 새벽', friday, 1450);
  const sunday = article('일요일 소식', '2026-11-22', 600);
  const delayed = article('월요일 자정', '2026-11-22', 1440);
  const dawn = article('월요일 새벽', monday, 30);
  const later = article('월요일 개장 전', monday, 450);
  const gameWorld: GameWorld = Object.create(world);
  gameWorld.day = day => {
    const market = world.day(day);
    const news = day === mon - 1 ? [beforeChapter, saturday]
      : day === mon ? [sunday, delayed, dawn, later] : [];
    return { ...market, news };
  };
  const at = { day: mon, minute: 420 };

  it('첫 거래일 새벽을 남기고 지난 주말과 아직 공개되지 않은 소식을 제외한다', () => {
    expect(N.recentNews(at, 5, gameWorld, monday)).toEqual([
      { label: '오늘', date: monday, items: [{ day: mon, item: dawn }, { day: mon, item: delayed }] },
    ]);
    expect(latestNews(stock, at, gameWorld, monday)).toMatchObject({ item: dawn, when: '00:30' });
    expect(latestNews(stock, { ...at, minute: 0 }, gameWorld, monday)).toMatchObject({ item: delayed, when: '00:00' });
    expect(latestNews(stock, { ...at, minute: later.minute }, gameWorld, monday)?.item).toEqual(later);
    expect(sourceDayNews(gameWorld, mon - 1)).toEqual([beforeChapter, saturday]);
    expect(sourceDayNews(gameWorld, mon)).toContainEqual(sunday);
  });

  it('장 안에서 맞는 주말 기사와 자정을 지난 발행 시각을 달력에 맞춰 그린다', () => {
    const all = N.recentNews(at, 5, gameWorld, friday).flatMap(group => group.items);
    expect(all.map(entry => entry.item)).toEqual([dawn, delayed, sunday, saturday, beforeChapter]);
    expect(N.recentNews({ day: mon - 1, minute: 1449 }, 5, gameWorld, friday)[0]?.items[0]?.item).toEqual(beforeChapter);
    expect(N.recentNews({ day: mon - 1, minute: 1450 }, 5, gameWorld, friday)[0]).toMatchObject({
      date: '2026-11-21', label: '오늘', items: [{ item: saturday }],
    });
  });

  it('관심 종목의 지난 발표는 오늘 한 줄로 되살아나지 않는다', () => {
    const game = newGame('봄', friday, world);
    game.world = gameWorld;
    game.account.watch = [stock];
    const story = (item: NewsItem) => ({
      story: item.story, template: item.template, layer: item.layer, stock, lastTag: item.tag, startedOn: item.date,
    });
    expect(dailyAttention(game, at, [story(sunday)]).headline).toBeUndefined();
    expect(dailyAttention(game, at, [story(dawn)]).headline).toMatchObject({ day: mon, item: dawn });
  });
});
