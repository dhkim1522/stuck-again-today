import { EVENTS } from '../data/events.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { FIRST_LIFE_MARKET_EVENTS } from '../data/firstLifeMarketEvents.ts';
import { CHAPTER_VOLATILITY } from '../data/chapterVolatility.ts';
import type { HOLIDAYS } from '../data/holidays.ts';
import { Calendar, dateToEpochDay, epochDayToDate } from './calendar.ts';
import type { ChapterMarket, ChapterWorld } from './chapterProgress.ts';
import { chapterMarketVersion, firstLifeMarketVersion } from './checkpoints.ts';
import { createEventSource, type EventState } from './events.ts';
import { attachHistory, HISTORY_DAYS, sampleStocks, type HistoryDay, type MarketHistory } from './marketHistory.ts';
import { World, type Checkpoint } from './world.ts';

export interface ChapterCheckpoints {
  dataVersion: string;
  entryDate: string;
  list: Checkpoint<EventState>[];
  history?: MarketHistory;
}

function checkDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || epochDayToDate(dateToEpochDay(date)) !== date) {
    throw new RangeError(`Invalid market date: ${date}`);
  }
}

function checkpointDays(entryDay: number) {
  return entryDay === 0 ? [0] : [entryDay - 1, entryDay];
}

/** 저장한 장의 설정과 현재 자료가 일치할 때만 거래에 쓸 세계를 연다. */
export function openChapterMarket(market: ChapterMarket, holidays: typeof HOLIDAYS, saved?: ChapterCheckpoints) {
  checkDate(market.startDate);
  checkDate(market.entryDate);
  for (const holiday of holidays) checkDate(holiday.date);
  const dataVersion = market.dataVersion;
  const scheduled = market.seed === FIRST_CHAPTER.seed && market.startDate === FIRST_CHAPTER.startDate &&
    dataVersion === firstLifeMarketVersion(holidays);
  const balanced = scheduled || dataVersion === chapterMarketVersion(market.seed, market.startDate, holidays, true);
  if (!balanced && dataVersion !== chapterMarketVersion(market.seed, market.startDate, holidays)) {
    throw new Error('Chapter market data version mismatch');
  }
  const calendar = new Calendar(market.startDate, holidays);
  if (calendar.dateOf(0) !== market.startDate) throw new RangeError('Market start date is closed');
  const entryDay = calendar.indexOf(market.entryDate);
  if (entryDay < 0) throw new RangeError('Chapter entry date must be a market trading day');

  const world = new World({
    seed: market.seed, calendar,
    events: scheduled
      ? createEventSource([...EVENTS, ...FIRST_LIFE_MARKET_EVENTS.templates], 'barClose', true, FIRST_LIFE_MARKET_EVENTS.schedule)
      : createEventSource(undefined, 'barClose', balanced),
    balance: balanced ? CHAPTER_VOLATILITY : undefined,
  });
  if (saved) {
    const days = checkpointDays(entryDay);
    if (saved.dataVersion !== dataVersion || saved.entryDate !== market.entryDate ||
      saved.list.length !== days.length || !days.every((day, i) => saved.list[i]?.day === day)) {
      throw new Error('Chapter checkpoint mismatch');
    }
    world.addCheckpoints(saved.list);
    if (saved.history !== undefined) attachHistory(world, dataVersion, entryDay, saved.history);
  }
  return { world, dataVersion, entryDay } satisfies ChapterWorld & { entryDay: number };
}

/** 배포 자료를 만들 때 호출한다. 개장 전 가격은 전 거래일의 애프터장 마감가를 쓴다. */
export function prepareChapterCheckpoints(market: ChapterMarket, holidays: typeof HOLIDAYS): ChapterCheckpoints {
  const { world, entryDay, dataVersion } = openChapterMarket(market, holidays);
  const list = checkpointDays(entryDay).map(day => world.checkpoint(day));
  const firstDay = Math.max(0, entryDay - HISTORY_DAYS);
  const days: HistoryDay[] = [];
  for (let n = firstDay; n < entryDay; n++) {
    const { date, stocks, news } = world.day(n);
    days.push({ date, news, stocks: sampleStocks(stocks) });
  }
  const entryDate = market.entryDate;
  return { dataVersion, entryDate, list, history: { format: 2, dataVersion, entryDate, firstDay, days } };
}
