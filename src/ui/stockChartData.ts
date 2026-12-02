import { TIME } from '../data/time.ts';
import { weekday, type Calendar } from '../engine/calendar.ts';
import type { GameTime } from '../engine/clock.ts';
import { BAR_DURATION_MINUTES, MINUTES_PER_DAY } from '../engine/market.ts';
import { historyDay } from '../engine/marketHistory.ts';
import type { GameWorld } from '../engine/player.ts';
import { DAILY_PRICE_HISTORY_LIMIT, type DailyStockPrices } from '../engine/world.ts';

export const MINUTE_INTERVALS = [1, 5, 15, 30, 60] as const;
type MinuteInterval = (typeof MINUTE_INTERVALS)[number];
type CalendarInterval = 'd' | 'w' | 'm';
export type ChartInterval = MinuteInterval | CalendarInterval;

export interface ChartBar extends DailyStockPrices {
  /** 첫 가격과 마지막 가격이 공개된 게임 시각. */
  date: string;
  minute: number;
  endDate: string;
  endMinute: number;
  partial: boolean;
  /** 이 기간의 앞쪽에 있는 시세가 로드된 시장 자료에 없을 때. */
  incomplete?: boolean;
}

const MINUTE_BARS = 30;
const CALENDAR_BARS = { d: 30, w: 24, m: 12 };
const sessionStops = [TIME.preOpen, TIME.regularOpen, TIME.regularClose, TIME.afterClose];

function spanPrices(prices: Float64Array, start: number, end: number): DailyStockPrices {
  const open = prices[start]!;
  let high = open;
  let low = open;
  for (let i = start + 1; i < end; i++) {
    const price = prices[i]!;
    if (price > high) high = price;
    if (price < low) low = price;
  }
  return { open, high, low, close: prices[end - 1]! };
}

function minuteBars(id: string, interval: MinuteInterval, day: number, count: number, world: GameWorld): ChartBar[] {
  const prices = world.day(day).stocks[id]?.prices;
  if (!prices) return [];
  const date = world.calendar.dateOf(day);
  const bars: ChartBar[] = [];
  for (let session = sessionStops.length - 1; session > 0 && bars.length < MINUTE_BARS; session--) {
    const sessionStart = sessionStops[session - 1]! - TIME.preOpen;
    const sessionEnd = sessionStops[session]! - TIME.preOpen;
    const publishedEnd = Math.min(count, sessionEnd);
    const lastStart = sessionStart + Math.floor((publishedEnd - 1 - sessionStart) / interval) * interval;
    for (let start = lastStart; start >= sessionStart && bars.length < MINUTE_BARS; start -= interval) {
      const fullEnd = Math.min(start + interval, sessionEnd);
      const end = Math.min(publishedEnd, fullEnd);
      bars.push({
        ...spanPrices(prices, start, end),
        date,
        minute: TIME.preOpen + start + BAR_DURATION_MINUTES,
        endDate: date,
        endMinute: TIME.preOpen + end,
        partial: end < fullEnd,
      });
    }
  }
  return bars.reverse();
}

function dailyPrices(
  id: string, day: number, count: number, world: GameWorld, latest: boolean,
): DailyStockPrices | undefined {
  if (count < MINUTES_PER_DAY) {
    const prices = world.day(day).stocks[id]?.prices;
    return prices && spanPrices(prices, 0, count);
  }
  const history = historyDay(world, day);
  const stored = history?.stocks[id];
  if (stored?.range) return { ...stored.range, close: stored.close };
  return history && !stored ? undefined : world.stockDayPrices(day, latest)?.[id];
}

function periodOf(calendar: Calendar, day: number, date: string, interval: CalendarInterval): number | string {
  if (interval === 'd') return day;
  if (interval === 'm') return date.slice(0, 7);
  const epochDay = calendar.epochDayOf(day);
  return epochDay - (weekday(epochDay) + 6) % 7;
}

function calendarBars(
  id: string, interval: CalendarInterval, day: number, count: number, world: GameWorld, listedSince?: string,
): ChartBar[] {
  const { calendar } = world;
  const bars: ChartBar[] = [];
  let lastPeriod: number | string | undefined;
  const firstDay = Math.max(0, day - DAILY_PRICE_HISTORY_LIMIT + 1);
  for (let d = day; d >= firstDay; d--) {
    const date = calendar.dateOf(d);
    if (listedSince && date < listedSince) break;
    const period = periodOf(calendar, d, date, interval);
    const previous = bars.at(-1);
    const merge = previous && lastPeriod === period;
    if (!merge && bars.length === CALENDAR_BARS[interval]) break;
    const published = d === day ? count : MINUTES_PER_DAY;
    const prices = dailyPrices(id, d, published, world, d === day);
    if (!prices) {
      if (merge) previous.incomplete = true;
      break;
    }
    if (merge) {
      previous.open = prices.open;
      previous.high = Math.max(previous.high, prices.high);
      previous.low = Math.min(previous.low, prices.low);
      previous.date = date;
      continue;
    }
    const partial = d === day && (published < MINUTES_PER_DAY ||
      period === periodOf(calendar, d + 1, calendar.dateOf(d + 1), interval));
    lastPeriod = period;
    bars.push({
      ...prices,
      date,
      minute: TIME.preOpen + BAR_DURATION_MINUTES,
      endDate: date,
      endMinute: TIME.preOpen + published,
      partial,
    });
  }
  return bars.reverse();
}

/** 주문가와 동일하게 해당 분이 지난 가격만 차트에 포함한다. */
export function stockChartData(id: string, interval: ChartInterval, t: GameTime, world: GameWorld): ChartBar[] {
  const count = Math.min(MINUTES_PER_DAY, Math.floor(t.minute - TIME.preOpen));
  const day = count > 0 ? t.day : t.day - 1;
  const stock = world.stocks.find(stock => stock.id === id);
  if (day < 0 || !stock) return [];
  const published = count > 0 ? count : MINUTES_PER_DAY;
  return typeof interval === 'number'
    ? minuteBars(id, interval, day, published, world)
    : calendarBars(id, interval, day, published, world, stock.since);
}
