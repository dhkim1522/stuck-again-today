// 증권 앱이 보여 줄 값: 지금 값과 오늘 등락, 많이 움직인 순, 차트 선, 종목의 최근 소식, 장이 다시 열리는 때.
// 모두 엔진의 세계(world)에서 계산한다. 화면에는 엔진 안의 숫자(성격, 세력 등)를 내지 않는다.

import { SECTORS } from '../data/sectors.ts';
import { STOCKS, type StockDef } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { dateToEpochDay, epochDayToDate, WEEKDAY_NAMES, weekday } from '../engine/calendar.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import { delistedAt, isDelisted } from '../engine/delisting.ts';
import type { NewsItem } from '../engine/events.ts';
import { MINUTES_PER_DAY } from '../engine/market.ts';
import { historyDay, HISTORY_DAYS, SAMPLE_MINUTES, sampleStocks, type HistoryDay } from '../engine/marketHistory.ts';
import { pnlRateOf, portfolio, type Account, type GameWorld, type Portfolio } from '../engine/player.ts';
import { world as legacyWorld } from './game.ts';
import { calendarDateTime, dateLabel } from './format.ts';
import { isChapterArticleVisible, publishedDayNews } from './marketNews.ts';
import { detailedNewsAffectsStock } from './newsImpact.ts';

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

type Limit = 'upper' | 'lower' | null;

export interface Quote {
  stock: StockDef;
  delisted?: boolean;
  /** 지금 사고팔 수 있는 값 (평가 금액·주문). 장 열기 전에는 어제 20:00 마지막 값 */
  price: number;
  /** 등락의 기준: 전날 정규장 종가 (refPrice) */
  base: number;
  /** 화면의 큰 값: 정규장이 끝나기 전(08:00~15:30)에는 지금 값, 15:30 뒤와 장 열기 전에는 정규장 종가("종가", "어제 종가") */
  shown: number;
  /** 오늘 등락률 = shown / base − 1 (0.03 = +3%). 상한가면 딱 +30% */
  change: number;
  /** 큰 값(shown)이 상·하한가인가 ("상한가로 마쳤다"도 여기) */
  limit: Limit;
  /** 표시 가격과 별개로, 실제 거래 가격(price)이 상·하한가에 붙어 있는지 */
  lock: Limit;
  /** 정규장이 끝난 뒤(장 열기 전에는 어제 저녁)의 움직임: 지금 값과 정규장 종가에서 움직인 비율 ("애프터" 작은 줄) */
  after?: { price: number; change: number };
}

/** 거래일마다 종목의 20:00 마지막 값. 같은 날을 여러 번 묻는 일이 많아 따로 기억해 둔다 */
const closesByWorld = new WeakMap<GameWorld, Map<number, Map<string, number>>>();
function closeOf(id: string, day: number, world: GameWorld): number | undefined {
  const history = historyDay(world, day);
  if (history) return history.stocks[id]?.close;
  let closes = closesByWorld.get(world);
  if (!closes) {
    closes = new Map();
    closesByWorld.set(world, closes);
  }
  let m = closes.get(day);
  if (!m) {
    m = new Map(Object.entries(world.day(day).stocks).map(([sid, s]) => [sid, s.close]));
    closes.set(day, m);
    if (closes.size > 90) closes.delete(closes.keys().next().value!);
  }
  return m.get(id);
}

/**
 * 종목의 그날 등락을 재는 기준: 전날 정규장 종가(15:30, 장 열기 전 화면의 "어제 종가"). 실제 증권 앱처럼 (사용자 결정 2026-11-16).
 * 엔진의 상·하한가 폭도 이 값에서 재므로 상한가는 딱 +30%. 장 끝난 뒤 저녁 움직임은 Quote.after로 따로.
 */
export function refPrice(id: string, day: number, world = legacyWorld): number {
  const dayData = historyDay(world, day) ?? world.day(day);
  return dayData.stocks[id]?.base ?? stockOf(id).price;
}

/**
 * 계좌 쪽 기준: 전날 20:00 마지막 값. 계좌의 오늘 손익은 20시 결산부터 다음 20시 결산까지(애프터 포함, 날마다 빠짐없이 한 번씩)라서
 * 종목마다 번·잃은 돈(stockDayPnl)은 이 값에서 잰다. 종목 등락(refPrice)과는 어제 저녁 애프터에서 움직인 몫만큼 다르다
 */
export function prevClose(id: string, day: number, world = legacyWorld): number {
  return (day > 0 ? closeOf(id, day - 1, world) : undefined) ?? refPrice(id, day, world);
}

const limitOf = (p: number, d: { upper: number; lower: number }): Limit => (p >= d.upper ? 'upper' : p <= d.lower ? 'lower' : null);

export function quote(id: string, t: GameTime, world = legacyWorld): Quote {
  const stock = stockOf(id);
  if (isDelisted(world.seed, id, t)) {
    const base = refPrice(id, delistedAt(world.seed, id)!.day, world);
    return { stock, delisted: true, price: 0, base, shown: 0, change: -1, limit: null, lock: null };
  }
  const { day, before } = shownDay(t);
  const d = before && t.day === 0 ? undefined : world.day(day).stocks[id];
  if (!d) return { stock, price: stock.price, base: stock.price, shown: stock.price, change: 0, limit: null, lock: null };
  const price = world.price(id, t);
  const base = refPrice(id, day, world);
  // 정규장이 끝났으면(장 열기 전이면 어제) 큰 값은 정규장 종가에 멈추고, 그 뒤 움직임은 애프터 줄로
  const closed = before || t.minute >= TIME.regularClose;
  const shown = closed ? d.regularClose : price;
  return {
    stock,
    price,
    base,
    shown,
    change: shown / base - 1,
    limit: limitOf(shown, d),
    lock: limitOf(price, d),
    after: closed ? { price, change: price / d.regularClose - 1 } : undefined,
  };
}

/** 그날 상장돼 있는 종목 전부, 오늘 많이 움직인 순 */
export function movers(t: GameTime, world = legacyWorld): Quote[] {
  return world
    .listedOn(world.calendar.dateOf(t.day))
    .filter((s) => !isDelisted(world.seed, s.id, t))
    .map((s) => quote(s.id, t, world))
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
}

export const LIMIT_NAME = { upper: '상한가', lower: '하한가' } as const;

// ───────────────────────── 차트 ─────────────────────────

export type Range = 'd' | 'w' | 'm' | 'q';
export const RANGES: { id: Range; name: string; days: number; perDay: number }[] = [
  { id: 'd', name: '1일', days: 1, perDay: MINUTES_PER_DAY },
  { id: 'w', name: '1주', days: 5, perDay: 48 },
  { id: 'm', name: '1달', days: 21, perDay: 12 },
  { id: 'q', name: '3달', days: HISTORY_DAYS, perDay: 4 },
];

/** 준비한 날은 저장된 15분 표본을 읽고, 다른 날은 처음 열 때 만들어 기억한다. */
type SampledStocks = HistoryDay['stocks'];
const pastByWorld = new WeakMap<GameWorld, Map<number, SampledStocks>>();
function sampled(day: number, world: GameWorld): SampledStocks {
  const history = historyDay(world, day);
  if (history) return history.stocks;
  let past = pastByWorld.get(world);
  if (!past) {
    past = new Map();
    pastByWorld.set(world, past);
  }
  let m = past.get(day);
  if (!m) {
    m = sampleStocks(world.day(day).stocks);
    past.set(day, m);
    if (past.size > 90) past.delete(past.keys().next().value!);
  }
  return m;
}

export interface Series {
  s: number[];
  base: number;
  /** "오늘", "어제", "1주" ... */
  label: string;
}

export function series(id: string, range: Range, t: GameTime, world = legacyWorld): Series {
  const { day, before } = shownDay(t);
  const q = quote(id, t, world);
  const r = RANGES.find((x) => x.id === range)!;
  const idx = lastIndex(t);
  if (range === 'd') {
    const d = before && t.day === 0 ? undefined : world.day(day).stocks[id];
    const s = d && idx >= 0 ? Array.from(d.prices.subarray(0, idx + 1)) : [q.price];
    return { s, base: q.base, label: before ? '어제' : '오늘' };
  }
  const first = Math.max(0, day - r.days + 1);
  const per = MINUTES_PER_DAY / r.perDay;
  const s: number[] = [];
  let base = q.base;
  for (let n = first; n <= day; n++) {
    if (n === t.day) {
      const d = world.day(n).stocks[id];
      if (!d) continue;
      if (!s.length) base = d.base;
      for (let m = per - 1; m <= idx; m += per) s.push(d.prices[m]!);
      if (idx >= 0 && (idx + 1) % per !== 0) s.push(d.prices[idx]!);
    } else {
      const past = sampled(n, world)[id];
      if (!past) continue;
      if (!s.length) base = past.base;
      const a = past.samples;
      const k = per / SAMPLE_MINUTES;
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
export function latestNews(id: string, t: GameTime, world = legacyWorld, chapterDate?: string): StockNews | undefined {
  const last = isDelisted(world.seed, id, t) ? delistedAt(world.seed, id)! : t;
  const date = world.calendar.dateOf(t.day);
  const now = calendarDateTime(date, t.minute);
  const yesterday = epochDayToDate(dateToEpochDay(now.date) - 1);
  const candidates: StockNews[] = [];
  for (const n of [last.day, last.day - 1]) {
    if (n < 0) continue;
    const items = publishedDayNews(world, n, n === last.day ? last.minute : Infinity)
      .filter(item => (!chapterDate || isChapterArticleVisible(item, chapterDate, now)) &&
        (item.impact ? detailedNewsAffectsStock(item.impact, stockOf(id)) : item.stock === id));
    if (chapterDate) {
      for (const item of items) {
        const published = calendarDateTime(item.date, item.minute);
        const when = published.date === now.date ? formatMinute(published.minute)
          : published.date === yesterday ? '어제' : dateLabel(published.date);
        candidates.push({ item, day: n, when });
      }
    } else {
      const item = items.at(-1);
      if (!item) continue;
      const when = n === t.day && item.date === date ? formatMinute(item.minute)
        : n === t.day - 1 ? '어제' : dateLabel(item.date);
      return { item, day: n, when };
    }
  }
  return candidates.sort((a, b) => {
    const first = calendarDateTime(a.item.date, a.item.minute);
    const second = calendarDateTime(b.item.date, b.item.minute);
    return second.date.localeCompare(first.date) || second.minute - first.minute;
  })[0];
}

/** 장이 닫혀 있을 때 버튼 자리에 쓰는 한 줄 */
export function closedText(t: GameTime, world = legacyWorld): string {
  if (t.minute < TIME.preOpen) return '장 열기 전 · 08:00에 열려요';
  const today = world.calendar.epochDayOf(t.day);
  const next = world.calendar.epochDayOf(t.day + 1);
  const when = next - today === 1 ? '내일' : `${WEEKDAY_NAMES[weekday(next)]}요일`;
  return `장 마감 · ${when} 08:00에 열려요`;
}

/** 그날 판 종목 (종목마다 묶어서, 많이 번·잃은 순). forced로 반대매매 또는 직접 매도만 고른다. 옛 장부에는 손익이 없을 수 있다. */
export function daySells(a: Account, day: number, forced?: boolean): { stock: string; qty: number; pnl?: number; rate?: number }[] {
  const by = new Map<string, { stock: string; qty: number; amount: number; pnl?: number; old: boolean }>();
  for (const e of a.ledger) {
    if (e.day !== day || e.kind !== 'sell' || !e.stock || (forced !== undefined && !!e.forced !== forced)) continue;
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
 * 오늘 종목마다 번·잃은 돈 (판 것 포함): 지금 평가 금액 + 오늘 판 돈 − 오늘 산 돈 − 아침에 들고 있던 수량 × 전날 20:00 값.
 * 계좌의 오늘 손익과 같은 기준(prevClose)이라 모두 더하면 오늘 매매 손익이 된다. rate는 그 종목에 걸었던 돈에 견준 비율.
 */
export function stockDayPnl(a: Account, t: GameTime, world = legacyWorld): { stock: string; pnl: number; rate: number }[] {
  const ids = new Set<string>(Object.keys(a.holdings));
  const trades = a.ledger.filter((e) => e.day === t.day && (e.kind === 'buy' || e.kind === 'sell' || e.kind === 'delisting') && e.stock);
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
    const startValue = start * prevClose(id, t.day, world);
    const pnl = now * world.price(id, t) + got - cost - startValue;
    out.push({ stock: id, pnl, rate: pnl / Math.max(1, startValue + cost) });
  }
  return out;
}

/** 보유 종목 합산 평가 손익과 매수원가 기준 수익률. */
export function holdingEvaluation({ holdings }: Portfolio): { pnl: number; rate: number } {
  let cost = 0;
  let pnl = 0;
  for (const holding of holdings) {
    cost += holding.avg * holding.qty;
    pnl += holding.pnl;
  }
  return { pnl, rate: cost > 0 ? pnl / cost : 0 };
}

/** 오늘 손익 (원, 손익률). 20시 결산 뒤에는 결산의 값 (엔진은 결산 때 다음 날 기준을 새로 잡는다) */
export function todayPnl(a: Account, t: GameTime, world = legacyWorld): { pnl: number; rate: number } {
  const rec = a.days.find((d) => d.day === t.day);
  if (rec) return { pnl: rec.pnl, rate: rec.pnlRate };
  const total = portfolio(a, world, t).total;
  const pnl = total - a.base - a.flow;
  return { pnl, rate: pnlRateOf(a, world, pnl) };
}
