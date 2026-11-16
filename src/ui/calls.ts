// 판단 카드 (사용자 결정 2026-11-17, 기획서 7장 "친구 피드백 뒤 결정"): 사건 창에서 바로 살래요 / 팔래요 / 지켜볼래요를 고르고,
// 그날 고른 판단과 그 뒤 결과를 20시 결산에 한 줄씩 보여 준다("오늘의 판단: 로봇친구 매수 → +4.2%"). 많아야 세 줄.
// 살래요·팔래요는 그 종목 주문 화면으로 바로 간다. 실제로 체결되면 그 값에서, 체결하지 않았으면 지켜본 것으로 친다.

import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { save, world, type Game } from './game.ts';
import type { NewsEntry } from './news.ts';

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

/** 사건 창에서 고른다. 그날 소식에서 고른 것만 남긴다 (뉴스 탭에서 지난 소식을 다시 열어 고른 것은 남기지 않는다) */
export function choose(g: Game, e: NewsEntry, kind: CallKind, t: GameTime): void {
  const stock = e.item.stock;
  if (!stock || e.day !== t.day) return;
  const rest = (g.calls ?? []).filter((c) => c.news !== e.item.id && c.day > t.day - KEEP_DAYS);
  g.calls = [...rest, { day: t.day, news: e.item.id, stock, kind, price: world.price(stock, t) }];
  save(g);
}

/** 주문이 체결됐다: 그날 그 종목에서 같은 쪽으로 고른 판단(아직 체결 전)을 체결한 값으로 */
export function traded(g: Game, stock: string, side: 'buy' | 'sell', price: number, t: GameTime): void {
  const c = (g.calls ?? []).filter((x) => x.day === t.day && x.stock === stock && x.kind === side && !x.done).pop();
  if (!c) return;
  c.done = true;
  c.price = price;
  save(g);
}

/** 결산 한 줄: 종목, 무엇을 했나, 그 뒤 등락 */
export interface CallLine {
  stock: string;
  /** "매수" / "매도" / "지켜봄" */
  label: string;
  /** 고른(체결한) 값에서 그날 20:00까지 움직인 비율 */
  rate: number;
  /** 매도·지켜봄은 "그 뒤 −3.1%"처럼 */
  after: boolean;
}

/** 그날 결산에 보일 판단 (많아야 셋: 체결한 것 먼저, 그다음 많이 움직인 순. 같은 종목·같은 판단은 한 번) */
export function dayCalls(g: Game, day: number, max = 3): CallLine[] {
  const end = { day, minute: TIME.afterClose };
  const seen = new Set<string>();
  const lines: (CallLine & { done: boolean })[] = [];
  for (const c of g.calls ?? []) {
    if (c.day !== day) continue;
    const done = !!c.done && c.kind !== 'watch';
    const label = done ? (c.kind === 'buy' ? '매수' : '매도') : '지켜봄';
    const key = `${c.stock}:${label}`;
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push({ stock: c.stock, label, rate: world.price(c.stock, end) / c.price - 1, after: label !== '매수', done });
  }
  return lines
    .sort((a, b) => Number(b.done) - Number(a.done) || Math.abs(b.rate) - Math.abs(a.rate))
    .slice(0, max)
    .map(({ done: _d, ...l }) => l);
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
  const ids = [...new Set(world.day(day).news.map((n) => n.stock).filter((id): id is string => !!id && id !== held))].slice(0, 2);
  for (const id of ids) calls.push({ day, news: `dev:${id}`, stock: id, kind: 'watch', price: world.price(id, at) });
  g.calls = calls;
}
