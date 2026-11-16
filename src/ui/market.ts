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
  /** 등락의 기준: 전날 종가 (refPrice) */
  base: number;
  /** 오늘 등락률 (0.03 = +3%) */
  change: number;
  limit: 'upper' | 'lower' | null;
}

/** 거래일마다 종목의 종가(20:00 마지막 값). 같은 날을 여러 번 묻는 일이 많아 따로 기억해 둔다 */
const closes = new Map<number, Map<string, number>>();
function closeOf(id: string, day: number): number | undefined {
  let m = closes.get(day);
  if (!m) {
    m = new Map(Object.entries(world.day(day).stocks).map(([sid, s]) => [sid, s.close]));
    closes.set(day, m);
    if (closes.size > 90) closes.delete(closes.keys().next().value!);
  }
  return m.get(id);
}

/**
 * 그날 등락을 재는 기준: 전날 종가(20:00 마지막 값, 장 열기 전 화면의 "어제 종가").
 * 계좌의 오늘 손익(20시 결산 때의 총자산이 기준)과 같은 기준이라, 장 열기 전 "어제 종가"와 장이 열린 뒤 "오늘" 등락이 이어진다.
 * 엔진의 상·하한가 폭은 정규장 종가(base)에서 잰다(세계는 그대로).
 */
export function refPrice(id: string, day: number): number {
  const prev = day > 0 ? closeOf(id, day - 1) : undefined;
  return prev ?? world.day(day).stocks[id]?.base ?? stockOf(id).price;
}

export function quote(id: string, t: GameTime): Quote {
  const stock = stockOf(id);
  const { day, before } = shownDay(t);
  const d = before && t.day === 0 ? undefined : world.day(day).stocks[id];
  if (!d) return { stock, price: stock.price, base: stock.price, change: 0, limit: null };
  const price = world.price(id, t);
  const base = refPrice(id, day);
  return { stock, price, base, change: price / base - 1, limit: price >= d.upper ? 'upper' : price <= d.lower ? 'lower' : null };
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
    if (!s.length) base = refPrice(id, n);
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

/** 그날 판 종목 (종목마다 묶어서, 많이 번·잃은 순): 수량, 판 손익(장부에 손익이 없는 옛 기록이면 undefined), 판 손익률 */
export function daySells(a: Account, day: number): { stock: string; qty: number; pnl?: number; rate?: number }[] {
  const by = new Map<string, { stock: string; qty: number; amount: number; pnl?: number; old: boolean }>();
  for (const e of a.ledger) {
    if (e.day !== day || e.kind !== 'sell' || !e.stock) continue;
    const s = by.get(e.stock) ?? { stock: e.stock, qty: 0, amount: 0, pnl: 0, old: false };
    s.qty += e.qty ?? 0;
    s.amount += e.amount;
    if (e.pnl == null) s.old = true;
    else s.pnl = (s.pnl ?? 0) + e.pnl;
    by.set(e.stock, s);
  }
  return [...by.values()]
    .map((s) => (s.old ? { stock: s.stock, qty: s.qty } : { stock: s.stock, qty: s.qty, pnl: s.pnl!, rate: s.pnl! / Math.max(1, s.amount - s.pnl!) }))
    .sort((x, y) => Math.abs(y.pnl ?? 0) - Math.abs(x.pnl ?? 0));
}

/**
 * 오늘 종목마다 번·잃은 돈 (판 것 포함): 지금 평가 금액 + 오늘 판 돈 − 오늘 산 돈 − 아침에 들고 있던 수량 × 전날 종가.
 * 계좌의 오늘 손익과 같은 기준(전날 종가)이라 모두 더하면 오늘 매매 손익이 된다. rate는 그 종목에 걸었던 돈에 견준 비율.
 */
export function stockDayPnl(a: Account, t: GameTime): { stock: string; pnl: number; rate: number }[] {
  const ids = new Set<string>(Object.keys(a.holdings));
  const trades = a.ledger.filter((e) => e.day === t.day && (e.kind === 'buy' || e.kind === 'sell') && e.stock);
  for (const e of trades) ids.add(e.stock!);
  const out: { stock: string; pnl: number; rate: number }[] = [];
  for (const id of ids) {
    const now = a.holdings[id]?.qty ?? 0;
    let bought = 0;
    let sold = 0;
    let cost = 0;
    let got = 0;
    for (const e of trades) {
      if (e.stock !== id) continue;
      if (e.kind === 'buy') {
        bought += e.qty ?? 0;
        cost += -e.amount;
      } else {
        sold += e.qty ?? 0;
        got += e.amount;
      }
    }
    const start = Math.max(0, now - bought + sold);
    const startValue = start * refPrice(id, t.day);
    const pnl = now * world.price(id, t) + got - cost - startValue;
    out.push({ stock: id, pnl, rate: pnl / Math.max(1, startValue + cost) });
  }
  return out;
}

/** 오늘 손익 (원, 손익률). 20시 결산 뒤에는 결산의 값 (엔진은 결산 때 다음 날 기준을 새로 잡는다) */
export function todayPnl(a: Account, t: GameTime): { pnl: number; rate: number } {
  const rec = a.days.find((d) => d.day === t.day);
  if (rec) return { pnl: rec.pnl, rate: rec.pnlRate };
  const total = portfolio(a, world, t).total;
  const pnl = total - a.base - a.flow;
  return { pnl, rate: a.base > 0 ? pnl / a.base : 0 };
}
