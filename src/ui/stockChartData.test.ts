import { describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket, prepareChapterCheckpoints } from '../engine/chapterMarket.ts';
import { stockChartData } from './stockChartData.ts';

const id = 'mirae-chips';
const market = lifeMarkets[0]!;
const createWorld = () => openChapterMarket(market, HOLIDAYS);

describe('종목 차트', () => {
  it('거래할 수 있는 시각까지만 분봉에 넣고 현재 봉을 갱신한다', () => {
    const { world, entryDay: day } = createWorld();
    const dayPrices = world.day(day).stocks[id]!.prices;
    const at = { day, minute: TIME.preOpen + 3 };
    const recent = stockChartData(id, 1, at, world);
    expect(recent.map(bar => bar.close)).toEqual(Array.from(dayPrices.subarray(0, 3)));
    expect(recent.at(-1)?.close).toBe(world.price(id, at));
    const first = stockChartData(id, 5, at, world).at(-1);
    expect(first).toMatchObject({
      minute: TIME.preOpen + 1,
      endMinute: TIME.preOpen + 3,
      open: dayPrices[0],
      high: Math.max(...dayPrices.subarray(0, 3)),
      low: Math.min(...dayPrices.subarray(0, 3)),
      close: dayPrices[2],
      partial: true,
    });
    expect(stockChartData(id, 5, { ...at, minute: TIME.preOpen + 5 }, world).at(-1))
      .toMatchObject({ close: dayPrices[4], partial: false });
    expect(stockChartData(id, 5, { ...at, minute: TIME.preOpen + 6 }, world).at(-1))
      .toMatchObject({ minute: TIME.preOpen + 6, open: dayPrices[5], close: dayPrices[5], partial: true });
    expect(stockChartData(id, 1, { ...at, minute: TIME.regularOpen + 1 }, world)).toHaveLength(30);
  });

  it('최초 개장 전에는 비어 있고 당일 첫 체결 전·마감 뒤에는 마지막 체결가를 보여 준다', () => {
    const { world, entryDay: day } = createWorld();
    const first = { day: 0, minute: TIME.preOpen };
    expect(stockChartData(id, 1, first, world)).toEqual([]);
    expect(stockChartData(id, 'd', first, world)).toEqual([]);
    for (const at of [{ day, minute: TIME.wakeMinute }, { day, minute: TIME.preOpen },
      { day, minute: TIME.afterClose }, { day, minute: TIME.afterClose + 30 }]) {
      const latest = stockChartData(id, 1, at, world).at(-1);
      expect(latest).toMatchObject({ endMinute: TIME.afterClose, close: world.price(id, at) });
      expect(latest?.date).toBe(world.calendar.dateOf(at.minute < TIME.preOpen + 1 ? day - 1 : day));
    }
  });

  it('60분봉이 정규장과 애프터장에 걸쳐 섞이지 않는다', () => {
    const { world, entryDay: day } = createWorld();
    const minute = TIME.regularClose + 1;
    const bars = stockChartData(id, 60, { day, minute }, world);
    expect(bars.at(-2)).toMatchObject({ minute: 15 * 60 + 1, endMinute: TIME.regularClose, partial: false });
    expect(bars.at(-1)).toMatchObject({ minute, endMinute: minute, partial: true });
  });

  it('일·주·월을 시간 단위로 집계하고 주말과 월이 바뀌면 새 봉을 연다', () => {
    const { world } = createWorld();
    const day = world.calendar.indexOf('2026-02-02');
    const at = { day, minute: TIME.preOpen + 1 };
    const close = world.price(id, at);
    for (const interval of ['d', 'w', 'm'] as const) {
      const bars = stockChartData(id, interval, at, world);
      expect(bars.at(-1)).toMatchObject({ date: '2026-02-02', endDate: '2026-02-02', open: close,
        high: close, low: close, close, partial: true });
      expect(bars.at(-2)).toMatchObject({ endDate: '2026-01-30', endMinute: TIME.afterClose, partial: false });
    }
    const prevWeek = stockChartData(id, 'w', at, world).at(-2);
    expect(prevWeek?.date).toBe('2026-01-26');
    const weekDays = Array.from({ length: 5 }, (_, i) => world.day(day - 5 + i).stocks[id]!);
    expect(prevWeek).toMatchObject({
      open: weekDays[0]!.open,
      close: weekDays.at(-1)!.close,
      high: Math.max(...weekDays.map(d => d.high)),
      low: Math.min(...weekDays.map(d => d.low)),
    });
    expect(stockChartData(id, 'm', at, world).at(-2)?.date).toBe('2026-01-02');
    expect(stockChartData(id, 'w', { ...at, minute: TIME.wakeMinute }, world).at(-1)?.partial).toBe(false);
    expect(stockChartData(id, 'w', { ...at, minute: TIME.afterClose }, world).at(-1)?.partial).toBe(true);
  });

  it('과거 일봉 자료를 재계산 없이 읽고 기존 표본 파일은 정확한 자료가 있는 날까지만 읽는다', () => {
    const checkpoints = prepareChapterCheckpoints(market, HOLIDAYS);
    const { world, entryDay: day } = openChapterMarket(market, HOLIDAYS, checkpoints);
    const dayRead = vi.spyOn(world, 'day');
    const at = { day, minute: TIME.wakeMinute };
    const chart = stockChartData(id, 'm', at, world);
    expect(dayRead).not.toHaveBeenCalled();
    expect(chart.length).toBeGreaterThan(0);
    for (const row of checkpoints.history!.days) {
      for (const stock of Object.values(row.stocks)) delete stock.range;
    }
    const older = openChapterMarket(market, HOLIDAYS, checkpoints);
    const olderRead = vi.spyOn(older.world, 'day');
    const legacyChart = stockChartData(id, 'm', at, older.world);
    const { open, high, low, close } = world.day(day - 1).stocks[id]!;
    const date = world.calendar.dateOf(day - 1);
    expect(olderRead.mock.calls).toEqual([[day - 1]]);
    expect(legacyChart).toMatchObject([{ date, endDate: date, open, high, low, close, incomplete: true }]);
  });
});
