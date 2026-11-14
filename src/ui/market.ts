// 증권 앱이 보여 줄 값: 지금 값과 오늘 등락, 많이 움직인 순, 차트 선, 종목의 최근 소식, 장이 다시 열리는 때.
// 모두 엔진의 세계(world)에서 계산한다. 화면에는 엔진 안의 숫자(성격, 세력 등)를 내지 않는다.

import { SECTORS } from '../data/sectors.ts';
import { STOCKS, type StockDef } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { WEEKDAY_NAMES, weekday } from '../engine/calendar.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import type { NewsItem } from '../engine/events.ts';
import { MINUTES_PER_DAY } from '../engine/market.ts';
import { portfolio, type Account } from '../engine/player.ts';
import { world } from './game.ts';

export const STOCK_BY_ID = new Map(STOCKS.map((s) => [s.id, s]));

export function stockOf(id: string): StockDef {
  return STOCK_BY_ID.get(id)!;
}

export function sectorName(s: StockDef): string {
  return SECTORS.find((x) => x.id === s.sector)!.name;
}

/** 장이 열리기 전(08:00 전)에는 어제 하루를 보여 준다 */
function shownDay(t: GameTime): { day: number; before: boolean } {
  const before = t.minute < TIME.preOpen;
  return { day: before ? Math.max(0, t.day - 1) : t.day, before };
}

/** 그날 1분 가격 중 지금까지 나온 마지막 칸 (-1이면 아직 없음) */
function lastIndex(t: GameTime): number {
  if (t.minute < TIME.preOpen) return MINUTES_PER_DAY - 1;
  return Math.min(MINUTES_PER_DAY - 1, Math.floor(t.minute - TIME.preOpen) - 1);
}

export interface Quote {
  stock: StockDef;
  price: number;
  /** 기준가 (전날 정규장 종가) */
  base: number;
  /** 오늘 등락률 (0.03 = +3%) */
  change: number;
  limit: 'upper' | 'lower' | null;
}

export function quote(id: string, t: GameTime): Quote {
  const stock = stockOf(id);
  const { day, before } = shownDay(t);
  const d = before && t.day === 0 ? undefined : world.day(day).stocks[id];
  if (!d) return { stock, price: stock.price, base: stock.price, change: 0, limit: null };
  const price = world.price(id, t);
  return { stock, price, base: d.base, change: price / d.base - 1, limit: price >= d.upper ? 'upper' : price <= d.lower ? 'lower' : null };
}

/** 그날 상장돼 있는 종목 전부, 오늘 많이 움직인 순 */
export function movers(t: GameTime): Quote[] {
  return world
    .listedOn(world.calendar.dateOf(t.day))
    .map((s) => quote(s.id, t))
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
}

export const LIMIT_NAME = { upper: '상한가', lower: '하한가' } as const;

// ───────────────────────── 차트 ─────────────────────────

export type Range = 'd' | 'w' | 'm' | 'q';
export const RANGES: { id: Range; name: string; days: number; perDay: number }[] = [
  { id: 'd', name: '1일', days: 1, perDay: MINUTES_PER_DAY },
  { id: 'w', name: '1주', days: 5, perDay: 48 },
  { id: 'm', name: '1달', days: 21, perDay: 12 },
  { id: 'q', name: '3달', days: 63, perDay: 4 },
];

/** 지난 날의 가격을 30분마다 하나씩 줄여 기억해 둔다 (하루를 다시 계산하는 데 시간이 들어서) */
const STEP = 15;
const past = new Map<number, Map<string, Float64Array>>();
function sampled(day: number): Map<string, Float64Array> {
  let m = past.get(day);
  if (!m) {
    m = new Map();
    for (const [id, s] of Object.entries(world.day(day).stocks)) {
      const a = new Float64Array(MINUTES_PER_DAY / STEP);
      for (let i = 0; i < a.length; i++) a[i] = s.prices[(i + 1) * STEP - 1]!;
      m.set(id, a);
    }
    past.set(day, m);
  }
  return m;
}

export interface Series {
  s: number[];
  base: number;
  /** "오늘", "어제", "1주" ... */
  label: string;
}

export function series(id: string, range: Range, t: GameTime): Series {
  const { day, before } = shownDay(t);
  const q = quote(id, t);
  const r = RANGES.find((x) => x.id === range)!;
  const idx = lastIndex(t);
  if (range === 'd') {
    const d = before && t.day === 0 ? undefined : world.day(day).stocks[id];
    const s = d && idx >= 0 ? Array.from(d.prices.subarray(0, idx + 1)) : [q.price];
    return { s, base: q.base, label: before ? '어제' : '오늘' };
  }
  const first = Math.max(0, day - r.days + 1);
  const s: number[] = [];
  let base = q.base;
  for (let n = first; n <= day; n++) {
    const today = n === day;
    const d = world.day(n).stocks[id];
    if (!d) continue;
    if (!s.length) base = d.base;
    const per = MINUTES_PER_DAY / r.perDay;
    const upto = today ? idx : MINUTES_PER_DAY - 1;
    if (today && n === t.day) {
      for (let m = per - 1; m <= upto; m += per) s.push(d.prices[m]!);
      if (upto >= 0 && (upto + 1) % per !== 0) s.push(d.prices[upto]!);
    } else {
      const a = sampled(n).get(id)!;
      const k = per / STEP;
      for (let i = k - 1; i < a.length; i += k) s.push(a[i]!);
    }
  }
  if (!s.length) s.push(q.price);
  return { s, base, label: r.name };
}

// ───────────────────────── 소식, 장 시간 ─────────────────────────

export interface StockNews {
  item: NewsItem;
  /** 이 소식이 딸린 거래일 */
  day: number;
  when: string;
}

/** 그 종목의 최근 소식 한 줄 (오늘과 어제에서). 없으면 undefined */
export function latestNews(id: string, t: GameTime): StockNews | undefined {
  const date = world.calendar.dateOf(t.day);
  for (const n of [t.day, t.day - 1]) {
    if (n < 0) continue;
    const list = world.day(n).news.filter((x) => x.stock === id && (n < t.day || x.date < date || x.minute <= t.minute));
    const item = list[list.length - 1];
    if (item) return { item, day: n, when: n === t.day && item.date === date ? formatMinute(item.minute) : '어제' };
  }
  return undefined;
}

/** 장이 닫혀 있을 때 버튼 자리에 쓰는 한 줄 */
export function closedText(t: GameTime): string {
  if (t.minute < TIME.preOpen) return '장 열기 전 · 08:00에 열려요';
  const today = world.calendar.epochDayOf(t.day);
  const next = world.calendar.epochDayOf(t.day + 1);
  const when = next - today === 1 ? '내일' : `${WEEKDAY_NAMES[weekday(next)]}요일`;
  return `장 마감 · ${when} 08:00에 열려요`;
}

/** 오늘 손익 (원, 손익률). 20시 결산 뒤에는 결산의 값 (엔진은 결산 때 다음 날 기준을 새로 잡는다) */
export function todayPnl(a: Account, t: GameTime): { pnl: number; rate: number } {
  const rec = a.days.find((d) => d.day === t.day);
  if (rec) return { pnl: rec.pnl, rate: rec.pnlRate };
  const total = portfolio(a, world, t).total;
  const pnl = total - a.base - a.flow;
  return { pnl, rate: a.base > 0 ? pnl / a.base : 0 };
}
