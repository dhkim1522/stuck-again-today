import { describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets, previousAiLifeMarkets, previousPacedLifeMarkets, previousSeriesLifeMarkets, seededLifeMarketsV2 } from '../data/lifeMarkets.ts';
import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { Calendar } from '../engine/calendar.ts';
import { openChapterMarket, prepareChapterCheckpoints } from '../engine/chapterMarket.ts';
import { chapterDelisting } from '../engine/delisting.ts';
import { createEventSource } from '../engine/events.ts';
import { buy, CHAPTER_TRADE_RULES, newAccount } from '../engine/player.ts';
import { tickSize } from '../engine/ticks.ts';
import { World } from '../engine/world.ts';
import { MINUTE_INTERVALS, stockChartData, type ChartBar } from './stockChartData.ts';
import { candlePrices, chartColumns, chartPriceScale } from './stockChartScale.ts';

const id = 'mirae-chips';
const market = lifeMarkets[0]!;
const createWorld = () => openChapterMarket(market, HOLIDAYS);
const stock = STOCKS.find(stock => stock.id === id)!;
const smallWorld = (startDate: string = TIME.startDate, since?: string) => new World({
  seed: market.seed, calendar: new Calendar(startDate, HOLIDAYS),
  stocks: [{ ...stock, since }], events: createEventSource(),
});

describe('차트 표시', () => {
  const bar: ChartBar = {
    date: '2026-11-02', minute: 581, endDate: '2026-11-02', endMinute: 581, partial: false,
    open: 71000, high: 71000, low: 71000, close: 71000,
  };

  it('1분봉은 직전 공개가와 현재 공개가만 사용하고 첫 시세를 별도로 표시한다', () => {
    expect(candlePrices(bar, 1)).toEqual({ open: 71000, close: 71000, high: 71000, low: 71000, singlePrice: true });
    expect(candlePrices({ ...bar, previousClose: 71000 }, 1)).toMatchObject({ high: 71000, low: 71000, singlePrice: false });
    expect(candlePrices({ ...bar, previousClose: 71100 }, 1)).toMatchObject({ open: 71100, high: 71100, low: 71000 });
    expect(candlePrices({ ...bar, previousClose: 70900 }, 1)).toMatchObject({ open: 70900, high: 71000, low: 70900 });
    expect(candlePrices({ ...bar, open: 70900, high: 71200, low: 70800 }, 5))
      .toEqual({ open: 70900, close: 71000, high: 71200, low: 70800, singlePrice: false });
  });

  it('좁은 가격대와 호가 단위가 바뀌는 가격대에서 실제 고저를 표시한다', () => {
    const minute = chartPriceScale([candlePrices({ ...bar, previousClose: 70900 }, 1)], 71000, 118);
    expect(minute.low).toBeLessThan(70900);
    expect(minute.high).toBeGreaterThan(71000);
    expect(minute.high - minute.low).toBeLessThan(200);
    expect(minute.ticks).toEqual([70900]);
    const flat = chartPriceScale([{ low: 1, high: 1 }], 1, 118);
    expect(flat).toMatchObject({ low: 0, ticks: [2] });
    expect(chartPriceScale([{ low: 71000, high: 71000 }], 71000, 118).ticks).toEqual([70900, 71100]);
    const crossesTickBoundary = chartPriceScale([{ low: 199800, high: 200500 }], 200000, 118);
    expect(crossesTickBoundary.ticks.length).toBeGreaterThan(1);
    expect(crossesTickBoundary.ticks.every(price => price % tickSize(price) === 0)).toBe(true);
  });

  it('봉 수에 관계없이 마지막 봉을 같은 곳에 두고 왼쪽 빈 칸에서는 선택하지 않는다', () => {
    const single = chartColumns(8, 258, 1, 1);
    const full = chartColumns(8, 258, 25, 60);
    expect(single.center(0)).toBe(full.center(24));
    expect(single.indexAt(247)).toBe(-1);
    expect(single.indexAt(248)).toBe(0);
    expect(single.indexAt(258)).toBe(0);
    expect(single.indexAt(259)).toBe(-1);
    expect(full.indexAt(full.center(0))).toBe(0);
    expect(full.indexAt(full.center(24))).toBe(24);
  });

  it.each([
    { edition: '기존 AI 시장', settings: previousAiLifeMarkets[0]!, expectedPrice: 61_100 },
    { edition: '이전 시리즈 시장', settings: previousSeriesLifeMarkets[0]!, expectedPrice: 62_100 },
    { edition: '직전 공개 시장', settings: previousPacedLifeMarkets[0]!, expectedPrice: 62_200 },
    { edition: '새 시장', settings: market, expectedPrice: 62_200 },
  ])('$edition 에서 열 달 시세를 12칸에 놓고 좁은 화면에도 현재가 위아래 눈금을 표시한다',
    ({ settings, expectedPrice }) => {
      const monthly = chartColumns(8, 248, 10, 'm');
      expect(monthly.spacing).toBe(20);
      expect(monthly.indexAt(47)).toBe(-1);
      expect(monthly.indexAt(48)).toBe(0);
      expect(monthly.center(9)).toBe(chartColumns(8, 248, 12, 'm').center(11));
      expect(chartColumns(8, 258, 22, 'd').spacing).toBe(10);
      expect(chartColumns(8, 258, 24, 'w').spacing).toBe(10);

      const { world } = openChapterMarket(settings, HOLIDAYS);
      const t = { day: world.calendar.indexOf('2026-10-28'), minute: 660 };
      world.checkpoint(t.day);
      const bars = stockChartData('eunbit-aero', 'm', t, world);
      expect(bars).toHaveLength(10);
      const price = bars.at(-1)!.close;
      expect(price).toBe(expectedPrice);
      for (const plotHeight of [118, 214]) {
        const { low, high, ticks } = chartPriceScale(bars, price, plotHeight);
        expect(ticks[0]).toBeLessThan(price);
        expect(ticks.at(-1)).toBeGreaterThan(price);
        const rows = [...ticks, price].sort((a, b) => a - b);
        for (let i = 1; i < rows.length; i++) {
          expect((rows[i]! - rows[i - 1]!) / (high - low) * plotHeight).toBeGreaterThanOrEqual(18);
        }
      }
    });

  it('극단적으로 큰 변동에서도 가격 범위를 유지하며 유효한 호가 눈금을 제한한다', () => {
    const { low, high, ticks } = chartPriceScale([{ low: 1, high: 1_000_000_000 }], 1_000_000_000, 118);
    expect(low).toBe(0);
    expect(high).toBeCloseTo(1_099_999_999.9);
    expect(ticks.length).toBeGreaterThanOrEqual(2);
    expect(ticks.length).toBeLessThanOrEqual(5);
    for (const price of ticks) {
      expect(price).toBeGreaterThan(0);
      expect(price).toBeLessThan(1_000_000_000);
      expect(price % tickSize(price)).toBe(0);
    }
  });
});

describe('종목 차트', () => {
  it('상장폐지 뒤에도 마지막 거래일의 분봉과 일봉을 다시 볼 수 있다', () => {
    const market = seededLifeMarketsV2('00000000000000000000000000000009')[0]!;
    const { world } = openChapterMarket(market, HOLIDAYS);
    const plan = chapterDelisting(market.seed)!;
    expect(plan.outcome).toBe('exit');
    const close = { day: plan.exitDay, minute: TIME.afterClose };
    const next = { day: close.day + 1, minute: TIME.regularOpen + 1 };
    world.checkpoint(next.day);
    for (const interval of [1, 'd', 'w', 'm'] as const) {
      const bars = stockChartData(plan.stock, interval, close, world);
      expect(bars.at(-1)).toMatchObject({ endDate: world.calendar.dateOf(close.day), endMinute: TIME.afterClose, partial: false });
      expect(stockChartData(plan.stock, interval, next, world)).toEqual(bars);
    }
  });

  it('거래할 수 있는 시각까지만 분봉에 넣고 현재 봉을 갱신한다', () => {
    const { world, entryDay: day } = createWorld();
    const dayPrices = world.day(day).stocks[id]!.prices;
    const at = { day, minute: TIME.preOpen + 3.9 };
    const recent = stockChartData(id, 1, at, world);
    expect(recent).toHaveLength(25);
    expect(recent.slice(-3).map(bar => bar.close)).toEqual(Array.from(dayPrices.subarray(0, 3)));
    const prior = world.day(day - 1).stocks[id]!.prices;
    expect(recent.at(-4)).toMatchObject({ close: prior.at(-1) });
    expect(recent.at(-3)).toMatchObject({
      open: dayPrices[0], high: dayPrices[0], low: dayPrices[0], close: dayPrices[0], previousClose: prior.at(-1),
    });
    expect(recent.at(-1)).toMatchObject({ endMinute: TIME.preOpen + 3, previousClose: dayPrices[1], partial: false });
    expect(recent.at(-1)?.close).toBe(world.price(id, at));
    const account = newAccount(world, world.calendar.dateOf(day));
    expect(buy(account, world, at, id, 1, 'cash', CHAPTER_TRADE_RULES))
      .toMatchObject({ ok: true, price: recent.at(-1)?.close });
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
    const regular = stockChartData(id, 1, { ...at, minute: TIME.regularOpen + 1 }, world);
    expect(regular).toHaveLength(25);
    expect(regular.at(-1)?.previousClose).toBe(regular.at(-2)?.close);
  });

  it('최초 개장 전에는 비어 있고 당일 첫 체결 전·마감 뒤에는 마지막 체결가를 보여 준다', () => {
    const { world, entryDay: day } = createWorld();
    const first = { day: 0, minute: TIME.preOpen };
    expect(stockChartData(id, 1, first, world)).toEqual([]);
    expect(stockChartData(id, 'd', first, world)).toEqual([]);
    const [firstBar] = stockChartData(id, 1, { ...first, minute: TIME.preOpen + 1 }, world);
    expect(firstBar?.close).toBe(world.price(id, { ...first, minute: TIME.preOpen + 1 }));
    expect(firstBar).not.toHaveProperty('previousClose');
    for (const at of [{ day, minute: TIME.wakeMinute }, { day, minute: TIME.preOpen },
      { day, minute: TIME.afterClose }, { day, minute: TIME.afterClose + 30 }]) {
      const latest = stockChartData(id, 1, at, world).at(-1);
      expect(latest).toMatchObject({ endMinute: TIME.afterClose, close: world.price(id, at) });
      expect(latest?.date).toBe(world.calendar.dateOf(at.minute < TIME.preOpen + 1 ? day - 1 : day));
    }
  });

  it('장초반에도 25봉을 채우고 간격이 클수록 휴일 앞의 더 긴 구간을 조회한다', () => {
    const world = smallWorld('2026-10-06');
    const day = world.calendar.indexOf('2026-10-12');
    const at = { day, minute: TIME.preOpen + 1 };
    const intervals = MINUTE_INTERVALS.map(interval => stockChartData(id, interval, at, world));
    const startPoints = intervals.map(bars => [bars[0]?.date, bars[0]?.minute]);
    expect(startPoints).toEqual([
      ['2026-10-08', 19 * 60 + 37],
      ['2026-10-08', 18 * 60 + 1],
      ['2026-10-08', 14 * 60 + 1],
      ['2026-10-08', TIME.preOpen + 1],
      ['2026-10-07', 10 * 60 + 1],
    ]);
    for (const bars of intervals) {
      expect(bars).toHaveLength(25);
      expect(bars.at(-2)).toMatchObject({ endDate: '2026-10-08', endMinute: TIME.afterClose, partial: false });
      expect(bars.at(-1)).toMatchObject({ date: '2026-10-12', endMinute: at.minute, close: world.price(id, at) });
      for (const bar of bars) {
        expect(bar.date).toBe(bar.endDate);
        const prices = world.day(world.calendar.indexOf(bar.date)).stocks[id]!.prices;
        const span = prices.subarray(bar.minute - TIME.preOpen - 1, bar.endMinute - TIME.preOpen);
        expect(bar).toMatchObject({
          open: span[0], high: Math.max(...span), low: Math.min(...span), close: span.at(-1),
        });
      }
    }
  });

  it('60분봉이 프리·정규·애프터장 경계에서 닫히고 당일 마감 뒤에는 더 생기지 않는다', () => {
    const { world, entryDay: day } = createWorld();
    for (const [sessionStart, lastBarStart] of [[TIME.regularOpen, TIME.preOpen], [TIME.regularClose, 15 * 60]] as const) {
      const closed = stockChartData(id, 60, { day, minute: sessionStart }, world);
      const minute = sessionStart + 1;
      const opened = stockChartData(id, 60, { day, minute }, world);
      expect(closed.at(-1)).toMatchObject({ minute: lastBarStart + 1, endMinute: sessionStart, partial: false });
      expect(opened.at(-2)).toEqual(closed.at(-1));
      expect(opened.at(-1)).toMatchObject({ minute, endMinute: minute, partial: true });
    }
    const close = stockChartData(id, 60, { day, minute: TIME.afterClose }, world);
    expect(close.at(-1)).toMatchObject({ minute: 19 * 60 + 31, endMinute: TIME.afterClose, partial: false });
    expect(stockChartData(id, 60, { day, minute: TIME.afterClose + 30 }, world)).toEqual(close);
  });

  it('상장일 첫 시세 전에는 비어 있고 이전 시세를 만들지 않는다', () => {
    const since = '2026-01-07';
    const world = smallWorld(TIME.startDate, since);
    const day = world.calendar.indexOf(since);
    for (const interval of [1, 60, 'd', 'w', 'm'] as const) {
      expect(stockChartData(id, interval, { day, minute: TIME.preOpen }, world)).toEqual([]);
      const at = { day, minute: TIME.preOpen + 1 };
      const bars = stockChartData(id, interval, at, world);
      expect(bars).toMatchObject([{ date: since, endMinute: at.minute, close: world.price(id, at) }]);
      expect(bars[0]).not.toHaveProperty('previousClose');
    }
  });

  it('아침 상태가 있는 직전 거래일만 복원하고 오래된 분봉을 찾으려고 시장을 다시 돌리지 않는다', () => {
    const source = smallWorld();
    const day = source.calendar.indexOf('2026-02-02');
    const world = smallWorld();
    world.addCheckpoints([source.checkpoint(day - 1), source.checkpoint(day)]);
    const dayRead = vi.spyOn(world, 'day');
    const at = { day, minute: TIME.preOpen + 1 };
    const bars = stockChartData(id, 60, at, world);
    expect(bars).toHaveLength(14);
    expect(bars[0]?.date).toBe('2026-01-30');
    expect(bars.at(-1)?.close).toBe(source.price(id, at));
    expect(dayRead.mock.calls).toEqual([[day], [day - 1]]);
    expect(stockChartData(id, 60, { ...at, day: day - 2 }, world)).toEqual([]);
    expect(stockChartData(id, 'd', { ...at, day: day - 2 }, world)).toEqual([]);
    expect(dayRead.mock.calls).toEqual([[day], [day - 1]]);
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

  it('일봉 22개와 주봉 24개를 집계하고 월봉은 연도를 넘어 월 단위로 이어진다', () => {
    const world = smallWorld();
    const date = '2027-02-01';
    const day = world.calendar.indexOf(date);
    world.checkpoint(day);
    const at = { day, minute: TIME.preOpen + 1 };
    const daily = stockChartData(id, 'd', at, world);
    const weekly = stockChartData(id, 'w', at, world);
    const monthly = stockChartData(id, 'm', at, world);
    expect(daily).toHaveLength(22);
    expect(daily[0]?.date).toBe(world.calendar.dateOf(day - 21));
    expect(weekly).toHaveLength(24);
    expect(weekly[0]?.date).toBe('2026-08-24');
    expect(monthly).toHaveLength(12);
    expect(monthly[0]?.date.slice(0, 7)).toBe('2026-03');
    expect(monthly.at(-2)).toMatchObject({ endDate: '2027-01-29', partial: false });
    expect(monthly.at(-1)).toMatchObject({ date, endDate: date, partial: true });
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
