import { SECTORS } from '../data/sectors.ts';
import { MINUTES_PER_DAY, type MarketDay, type StockDay } from './market.ts';
import { upgradeChapterNewsTimes, type NewsItem } from './events.ts';
import type { GameWorld } from './player.ts';
import type { DailyStockPrices } from './world.ts';

export const HISTORY_DAYS = 63;
export const SAMPLE_MINUTES = 15;

interface HistoryStock {
  base: number;
  regularClose: number;
  close: number;
  samples: number[];
  /** 예전 시장 파일에는 일봉의 시가·고가·저가가 없다. */
  range?: Omit<DailyStockPrices, 'close'>;
}

function sampleStock(stock: StockDay): HistoryStock {
  const samples: number[] = [];
  for (let i = SAMPLE_MINUTES - 1; i < stock.prices.length; i += SAMPLE_MINUTES) samples.push(stock.prices[i]!);
  const { base, regularClose, close, open, high, low } = stock;
  return { base, regularClose, close, samples, range: { open, high, low } };
}

export function sampleStocks(stocks: MarketDay['stocks']): Record<string, HistoryStock> {
  return Object.fromEntries(Object.entries(stocks).map(([id, stock]) => [id, sampleStock(stock)]));
}

export interface HistoryDay {
  date: string;
  stocks: ReturnType<typeof sampleStocks>;
  news: NewsItem[];
}

export interface MarketHistory {
  /** 1은 사건 발생 시각, 2는 기사 공개 시각을 저장한다. */
  format: 1 | 2;
  dataVersion: string;
  entryDate: string;
  firstDay: number;
  days: HistoryDay[];
}

const byWorld = new WeakMap<GameWorld, MarketHistory>();

const validPrice = (p: number) => Number.isFinite(p) && p > 0;
const sectorIds = new Set(SECTORS.map(s => s.id));

function validHistoryDay(world: GameWorld, day: HistoryDay, date: string) {
  if (day?.date !== date || !day.stocks || !Array.isArray(day.news)) return false;
  const listed = world.listedOn(date);
  if (Object.keys(day.stocks).length !== listed.length) return false;
  for (const { id } of listed) {
    const s = day.stocks[id];
    if (!s || !validPrice(s.base) || !validPrice(s.regularClose) || !validPrice(s.close) ||
        !Array.isArray(s.samples) || s.samples.length !== MINUTES_PER_DAY / SAMPLE_MINUTES ||
        !s.samples.every(validPrice) || s.samples.at(-1) !== s.close) return false;
    if (s.range !== undefined) {
      const range = s.range;
      if (!range || !validPrice(range.low) || !validPrice(range.high) ||
          !validPrice(range.open) || ![range.open, s.regularClose, ...s.samples].every(
            price => price >= range.low && price <= range.high,
          )) return false;
    }
  }
  return day.news.every(n => {
    if (!n || !Array.isArray(n.sectors) || !n.sectors.every(s => sectorIds.has(s))) return false;
    const strings = [n.id, n.story, n.template, n.stage, n.tag, n.layer, n.title, n.body, n.date];
    return strings.every(v => typeof v === 'string') && Number.isFinite(Date.parse(n.date)) &&
      Number.isFinite(n.minute) && Number.isFinite(n.direction) &&
      (n.stock === undefined || typeof n.stock === 'string' && Object.hasOwn(day.stocks, n.stock));
  });
}

export function attachHistory(world: GameWorld, dataVersion: string, entryDay: number, history: MarketHistory) {
  const first = Math.max(0, entryDay - HISTORY_DAYS);
  if ((history?.format !== 1 && history?.format !== 2) || history.dataVersion !== dataVersion || history.entryDate !== world.calendar.dateOf(entryDay) ||
      history.firstDay !== first || !Array.isArray(history.days) || history.days.length !== entryDay - first ||
      !history.days.every((d, i) => validHistoryDay(world, d, world.calendar.dateOf(first + i)))) {
    throw new Error('Chapter history mismatch');
  }
  const copy = structuredClone(history);
  if (copy.format === 1) {
    for (const day of copy.days) day.news = upgradeChapterNewsTimes(day.news, day.date, world.listedOn(day.date));
    copy.format = 2;
  }
  byWorld.set(world, copy);
}

export function historyDay(world: GameWorld, day: number): HistoryDay | undefined {
  const history = byWorld.get(world);
  return history?.days[day - history.firstDay];
}
