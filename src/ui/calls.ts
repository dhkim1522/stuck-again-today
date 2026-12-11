// 첫날에 본 소문과 기업 속보에서 체결한 주문을 20시 결산의 "오늘의 판단"에 보여 준다.
// 이전 저장의 매수·매도 선택과 지켜봄 기록도 같은 형식으로 읽는다.

import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { firstDayRumor } from './firstDay.ts';
import { save, type Game } from './game.ts';
import type { NewsEntry } from './news.ts';
import { detailedNewsAffectsStock } from './newsImpact.ts';

export type CallKind = 'buy' | 'sell' | 'watch';

export interface Call {
  /** 고른 거래일 */
  day: number;
  /** 소식 id (같은 소식에서 다시 고르면 바꾼다) */
  news: string;
  stock: string;
  kind: CallKind;
  /** 고른 때(체결했으면 체결한 때)의 값 */
  price: number;
  /** 살래요·팔래요를 실제로 체결했나 */
  done?: boolean;
}

/** 결산에 남기는 날 수 (그보다 오래된 판단은 지운다) */
const KEEP_DAYS = 10;

function saveCall(g: Game, call: Call): void {
  const rest = (g.calls ?? []).filter((c) => (c.news !== call.news || c.stock !== call.stock) && c.day > call.day - KEEP_DAYS);
  g.calls = [...rest, call];
  save(g);
}

/** 체결 뒤 오늘의 판단을 남긴다. 이전 저장에 있던 미체결 판단도 체결가를 반영한다. */
export function traded(g: Game, stock: string, side: 'buy' | 'sell', price: number, t: GameTime, news?: NewsEntry): void {
  const details = news?.item.impact;
  const tradedStock = details && STOCKS.find(s => s.id === stock);
  if (news?.day === t.day && (details && tradedStock ? detailedNewsAffectsStock(details, tradedStock) : news.item.stock === stock)) {
    saveCall(g, { day: t.day, news: news.item.id, stock, kind: side, price, done: true });
    return;
  }
  const c = (g.calls ?? []).filter((x) => x.day === t.day && x.stock === stock && x.kind === side && !x.done).pop();
  if (!c) return;
  c.done = true;
  c.price = price;
  save(g);
}

/** 결산 한 줄: 종목, 무엇을 했나, 그 뒤 등락 */
export interface CallLine {
  stock: string;
  /** "매수" / "매도" / "지켜봄" / 첫날의 "매수 후"·"소문 후" */
  label: string;
  /** 고른(체결한) 값에서 그날 20:00까지 움직인 비율 */
  rate: number;
  /** 매도·지켜봄은 "그 뒤 −3.1%"처럼 */
  after: boolean;
  firstRumor?: true;
}

function firstRumorResult(g: Game, day: number): CallLine | undefined {
  if (!g.account.firstWeekStories || day !== g.account.startDay) return;
  const item = firstDayRumor(g)?.item;
  if (!item?.stock || !g.seen.includes(item.id)) return;
  const stock = item.stock;
  const bought = g.account.ledger.find((e) => e.kind === 'buy' && e.stock === stock && e.day === day && e.minute >= item.minute && e.minute < TIME.afterClose);
  const price = bought?.price ?? g.world.price(stock, { day, minute: item.minute });
  const close = g.world.price(stock, { day, minute: TIME.afterClose });
  return { stock, label: bought ? '매수 후' : '소문 후', rate: close / price - 1, after: false, firstRumor: true };
}

/** 그날 결산에 보일 판단 (많아야 셋: 체결한 것 먼저, 그다음 많이 움직인 순. 같은 종목·같은 판단은 한 번) */
export function dayCalls(g: Game, day: number, max = 3): CallLine[] {
  const end = { day, minute: TIME.afterClose };
  const first = firstRumorResult(g, day);
  const seen = new Set<string>();
  const lines: (CallLine & { done: boolean })[] = [];
  for (const c of g.calls ?? []) {
    if (c.day !== day || c.stock === first?.stock) continue;
    const done = !!c.done && c.kind !== 'watch';
    const label = done ? (c.kind === 'buy' ? '매수' : '매도') : '지켜봄';
    const key = `${c.stock}:${label}`;
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push({ stock: c.stock, label, rate: g.world.price(c.stock, end) / c.price - 1, after: label !== '매수', done });
  }
  const sorted = lines.sort((a, b) => Number(b.done) - Number(a.done) || Math.abs(b.rate) - Math.abs(a.rate)).map(({ done: _d, ...l }) => l);
  return (first ? [first, ...sorted] : sorted).slice(0, max);
}

/**
 * 화면 확인용 -calls: 그날 판단 셋을 고른 것으로 (가진 종목 하나는 매수, 그 밖에 소식 난 종목 둘은 지켜봄).
 * -hold와 함께 결산 시각으로 본다. 예: #2030-hold-calls-still
 */
export function devCalls(g: Game): void {
  const day = g.clock.game.day;
  const at = { day, minute: 11 * 60 };
  const held = Object.keys(g.account.holdings)[0];
  const calls: Call[] = held ? [{ day, news: 'dev:held', stock: held, kind: 'buy', price: g.account.holdings[held]!.avg, done: true }] : [];
  const ids = [...new Set(g.world.day(day).news.map((n) => n.stock).filter((id): id is string => !!id && id !== held))].slice(0, 2);
  for (const id of ids) calls.push({ day, news: `dev:${id}`, stock: id, kind: 'watch', price: g.world.price(id, at) });
  g.calls = calls;
}
