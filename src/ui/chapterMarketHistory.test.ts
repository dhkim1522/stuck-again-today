import { gzipSync } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket, prepareChapterCheckpoints, type ChapterCheckpoints } from '../engine/chapterMarket.ts';
import { chapterMarketVersion } from '../engine/checkpoints.ts';
import { historyDay } from '../engine/marketHistory.ts';
import { buy, newAccount, type GameWorld } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { latestNews, prevClose, quote, RANGES, series } = await import('./market.ts');
const { newsBetween, newsMove, recentNews } = await import('./news.ts');

const longRun = process.env.CHAPTER_HISTORY_2029 === '1';
const seed = 'live';
const startDate = TIME.startDate;
const entryDate = longRun ? '2029-01-12' : '2026-01-16';
const market = { seed, startDate, entryDate, dataVersion: chapterMarketVersion(seed, startDate, HOLIDAYS) };

describe('장 도착 직후의 차트와 뉴스', () => {
  it('소문과 공식 발표를 첫 영향 체결가와 같은 분에 속보·목록·종목 화면에서 공개한다', () => {
    const { world } = openChapterMarket(market, HOLIDAYS);
    const day = world.calendar.indexOf('2026-01-12');
    const account = newAccount(world, '2026-01-12');
    for (const [stock, id, minute, previous, price] of [
      ['mirae-chips', '2026-01-12-c3:rumor', 8 * 60 + 22, 40_950, 41_000],
      ['ppik-pay', '2026-01-12-c0:announce', 14 * 60 + 5, 43_900, 45_300],
    ] as const) {
      const before = { day, minute: minute - 1 };
      const at = { day, minute };
      const idsAt = (time: typeof at) => recentNews(time, 1, world).flatMap(g => g.items.map(e => e.item.id));
      expect(idsAt(before)).not.toContain(id);
      expect(latestNews(stock, before, world)?.item.id).not.toBe(id);
      expect(newsBetween({ day, minute: minute - 2 }, before, world).map(e => e.item.id)).not.toContain(id);
      expect(quote(stock, before, world).price).toBe(previous);
      expect(idsAt(at)).toContain(id);
      expect(latestNews(stock, at, world)?.item.id).toBe(id);
      expect(newsBetween(before, at, world).map(e => e.item.id)).toContain(id);
      expect(quote(stock, at, world).price).toBe(price);
      expect(buy(account, world, at, stock, 1)).toMatchObject({ ok: true, price });
      expect(account.ledger.at(-1)).toMatchObject({ stock, minute, price });
    }
  });

  it('JSON 왕복 후 기존 시장과 같은 차트·기사·등락을 과거 분봉 재생 없이 제공한다', () => {
    const start = performance.now();
    const json = JSON.stringify(prepareChapterCheckpoints(market, HOLIDAYS));
    const prepared = performance.now() - start;
    const restoreStart = performance.now();
    const saved: ChapterCheckpoints = JSON.parse(json);
    const { history, ...old } = saved;
    const open = (data: ChapterCheckpoints) => openChapterMarket(market, HOLIDAYS, data);
    const { entryDay, world } = open(saved);
    const restoreMs = performance.now() - restoreStart;
    const baselineChart = open(old).world;
    const baselineNews = open(old).world;
    const spy = vi.spyOn(world, 'day');
    const id = 'hanbit-semi';
    const at = { day: entryDay, minute: TIME.wakeMinute };
    const readNews = (w: GameWorld) => recentNews(at, 5, w).flatMap(group =>
      group.items.map(e => ({ group: group.date, label: group.label, ...e, move: newsMove(e, at, w) })));
    const measure = <T,>(run: () => T) => {
      const then = performance.now();
      const result = run();
      return { result, ms: performance.now() - then };
    };
    const chart = measure(() => series(id, 'q', at, world));
    const oldChart = measure(() => series(id, 'q', at, baselineChart));
    expect(chart.result).toEqual(oldChart.result);
    const newsWorld = open(saved).world;
    const newsSpy = vi.spyOn(newsWorld, 'day');
    const news = measure(() => readNews(newsWorld));
    const oldNews = measure(() => readNews(baselineNews));
    expect(news.result).toEqual(oldNews.result);
    expect(chart.result.base).toBe(baselineChart.day(history!.firstDay).stocks[id]!.base);
    expect(chart.result.s.at(-1)).toBe(baselineChart.day(entryDay - 1).stocks[id]!.close);
    expect(chart.result.s.length).toBe(history!.days.length * 4);
    expect(news.result.length).toBeGreaterThan(0);
    for (const minute of [TIME.wakeMinute, TIME.preOpen, TIME.preOpen + 1, TIME.regularClose, TIME.afterClose]) {
      const t = { ...at, minute };
      for (const { id: range } of RANGES) expect(series(id, range, t, world)).toEqual(series(id, range, t, baselineChart));
      expect(quote(id, t, world)).toEqual(quote(id, t, baselineChart));
      expect(latestNews(id, t, world)).toEqual(latestNews(id, t, baselineNews));
      expect(recentNews(t, 5, world)).toEqual(recentNews(t, 5, baselineNews));
    }
    expect(prevClose(id, entryDay, world)).toBe(baselineChart.day(entryDay - 1).stocks[id]!.close);
    expect([...spy.mock.calls, ...newsSpy.mock.calls].every(([day]) => day >= entryDay - 1)).toBe(true);
    expect(historyDay(world, entryDay)).toBeUndefined();
    expect(historyDay(world, history!.firstDay - 1)).toBeUndefined();
    expect(historyDay(baselineChart, entryDay - 1)).toBeUndefined();
    const next = { day: entryDay + 1, minute: TIME.regularOpen + 1 };
    expect(series(id, 'q', next, world)).toEqual(series(id, 'q', next, baselineChart));
    expect(recentNews(next, 5, world)).toEqual(recentNews(next, 5, baselineNews));
    if (longRun) {
      console.log({ entryDate, entryDay, days: history!.days.length, prepared, restoreMs, bytes: Buffer.byteLength(json),
        gzipBytes: gzipSync(json).length, chartMs: chart.ms, baselineChartMs: oldChart.ms,
        newsMs: news.ms, baselineNewsMs: oldNews.ms, points: chart.result.s.length, base: chart.result.base,
        last: chart.result.s.at(-1), newsItems: news.result.length });
    }
  }, longRun ? 240_000 : 15_000);
});
