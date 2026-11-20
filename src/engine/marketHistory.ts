import { SECTORS } from '../data/sectors.ts';
import { MINUTES_PER_DAY, type MarketDay, type StockDay } from './market.ts';
import type { NewsItem } from './events.ts';
import type { GameWorld } from './player.ts';

export const HISTORY_DAYS = 63;
export const SAMPLE_MINUTES = 15;

function sampleStock(stock: StockDay) {
  const samples: number[] = [];
  for (let i = SAMPLE_MINUTES - 1; i < stock.prices.length; i += SAMPLE_MINUTES) samples.push(stock.prices[i]!);
  return { base: stock.base, regularClose: stock.regularClose, close: stock.close, samples };
}

export function sampleStocks(stocks: MarketDay['stocks']): Record<string, ReturnType<typeof sampleStock>> {
  return Object.fromEntries(Object.entries(stocks).map(([id, stock]) => [id, sampleStock(stock)]));
}

export interface HistoryDay {
  date: string;
  stocks: ReturnType<typeof sampleStocks>;
  news: NewsItem[];
}

export interface MarketHistory {
  /** 15분 표본 순서나 거래일 자료 형식이 바뀌면 올린다. */
  format: 1;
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
  if (history?.format !== 1 || history.dataVersion !== dataVersion || history.entryDate !== world.calendar.dateOf(entryDay) ||
      history.firstDay !== first || !Array.isArray(history.days) || history.days.length !== entryDay - first ||
      !history.days.every((d, i) => validHistoryDay(world, d, world.calendar.dateOf(first + i)))) {
    throw new Error('Chapter history mismatch');
  }
  byWorld.set(world, structuredClone(history));
}

export function historyDay(world: GameWorld, day: number): HistoryDay | undefined {
  const history = byWorld.get(world);
  return history?.days[day - history.firstDay];
}
