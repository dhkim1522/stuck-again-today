import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { TIME } from '../data/time.ts';
import { Calendar } from './calendar.ts';
import { openChapterMarket, prepareChapterCheckpoints } from './chapterMarket.ts';
import { createChapterProgress, previewChapter } from './chapterProgress.ts';
import { chapterMarketVersion } from './checkpoints.ts';
import { createEventSource } from './events.ts';
import { newAccount, sell, sync } from './player.ts';
import { World } from './world.ts';

const startDate = TIME.startDate;
const seed = 'chapter-test';
const holidays = [...HOLIDAYS, { date: '2026-01-09', name: '검수 휴장' }];
const market = { seed, startDate, entryDate: '2026-01-12', dataVersion: chapterMarketVersion(seed, startDate, holidays) };

describe('장별 시장 진입', () => {
  it('서로 다른 두 진입일을 JSON에서 열어도 개장 전부터 다음 거래일까지 같은 시세·뉴스를 쓴다', () => {
    const direct = new World({ seed, calendar: new Calendar(startDate, holidays), events: createEventSource() });
    for (const entryDate of [market.entryDate, '2026-01-15']) {
      const setup = { ...market, entryDate };
      const saved = JSON.parse(JSON.stringify(prepareChapterCheckpoints(setup, holidays)));
      const opened = openChapterMarket(setup, holidays, saved);
      const { entryDay, world } = opened;
      expect(saved.list.map((c: { day: number }) => c.day)).toEqual([entryDay - 1, entryDay]);
      expect(entryDay).toBe(direct.calendar.indexOf(entryDate));
      for (const day of [entryDay, entryDay + 1]) {
        expect(world.calendar.dateOf(day)).toBe(direct.calendar.dateOf(day));
        expect(world.day(day).news).toEqual(direct.day(day).news);
        expect(world.storyAt(day)).toEqual(direct.storyAt(day));
        for (const stock of direct.listedOn(entryDate)) {
          for (const minute of [TIME.wakeMinute, TIME.regularClose, TIME.afterClose]) {
            expect(world.price(stock.id, { day, minute })).toBe(direct.price(stock.id, { day, minute }));
          }
        }
      }
      const account = newAccount(world, entryDate);
      const progress = createChapterProgress('market-test', { market: setup, age: 28, target: 1 }, account);
      const at = { day: entryDay, minute: TIME.wakeMinute };
      sync(progress.account, world, at);
      expect(previewChapter(progress, opened, at, sell).ok).toBe(true);
    }
  });

  it('시드·시작일·휴장표·자료 버전·진입일 또는 아침 번호가 맞지 않으면 거부한다', () => {
    const saved = prepareChapterCheckpoints(market, holidays);
    for (const [nextSeed, nextStart, nextHolidays] of [
      ['other', startDate, holidays],
      [seed, '2026-01-05', holidays],
      [seed, startDate, HOLIDAYS],
    ] as const) {
      const changed = { ...market, seed: nextSeed, startDate: nextStart };
      expect(() => openChapterMarket(changed, nextHolidays)).toThrow(/version/);
      changed.dataVersion = chapterMarketVersion(nextSeed, nextStart, nextHolidays);
      expect(() => openChapterMarket(changed, nextHolidays, saved)).toThrow(/checkpoint/);
    }
    expect(() => openChapterMarket({ ...market, entryDate: '2026-01-13' }, holidays, saved)).toThrow(/checkpoint/);
    for (const invalid of [{ ...saved, dataVersion: 'old' }, { ...saved, list: saved.list.slice(1) },
      { ...saved, list: [...saved.list].reverse() }]) {
      expect(() => openChapterMarket(market, holidays, invalid)).toThrow(/checkpoint/);
    }
    const history = saved.history!;
    for (const invalid of [{ ...history, dataVersion: 'old' }, { ...history, firstDay: 1 },
      { ...history, entryDate: startDate }, { ...history, days: history.days.slice(1) },
      { ...history, days: [...history.days].reverse() }]) {
      expect(() => openChapterMarket(market, holidays, { ...saved, history: invalid })).toThrow(/history/);
    }
    const day = history.days[0]!;
    const [id, stock] = Object.entries(day.stocks)[0]!;
    for (const badDay of [{ ...day, stocks: {} }, { ...day, news: {} },
      ...[stock.samples.slice(1), stock.samples.map(() => null)].map(samples =>
        ({ ...day, stocks: { ...day.stocks, [id]: { ...stock, samples } } }))]) {
      const invalid = JSON.parse(JSON.stringify({ ...saved, history: { ...history, days: [badDay, ...history.days.slice(1)] } }));
      expect(() => openChapterMarket(market, holidays, invalid)).toThrow(/history/);
    }
  });

  it('시장 첫날은 아침 하나를 쓰고 닫힌 날짜와 잘못된 날짜는 거절한다', () => {
    const first = { ...market, entryDate: startDate };
    const saved = prepareChapterCheckpoints(first, holidays);
    expect(saved.list.map(c => c.day)).toEqual([0]);
    const { world } = openChapterMarket(first, holidays, saved);
    const stock = world.listedOn(startDate)[0]!;
    expect(world.price(stock.id, { day: 0, minute: TIME.wakeMinute })).toBe(stock.price);
    for (const entryDate of ['2026-01-01', '2026-01-09', '2026-01-10', '2026-02-30']) {
      expect(() => openChapterMarket({ ...market, entryDate }, holidays)).toThrow(RangeError);
    }
    const closed = '2026-01-09';
    expect(() => openChapterMarket({ ...market, startDate: closed, dataVersion: chapterMarketVersion(seed, closed, holidays) },
      holidays)).toThrow(/closed/);
  });
});
