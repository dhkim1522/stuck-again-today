// 지켜보기 (새 판, handoff/features/v2-1-clock-rules.md). 주식을 들고 있는 거래일 08:00~20:00에 장면 버튼으로 누른다.
// 고를 일, 보유 종목 소식, 보유 종목 급등락, 돈이 오가는 날에 멈추고 화면을 누르면 멈춘다. 20:00 결산은 보여 주고 닫으면 이어 가며,
// 밤과 아침, 평범한 주말은 넘긴다. 최대 5거래일. 한 구간은 서버가 다시 계산하는 dailyStop 멈춤을 넘지 못한다(dailyPlay.ts applyWatch).

import { compareTime, isMarketOpen, type GameTime } from '../engine/clock.ts';
import { nextDailyStop } from '../engine/dailyStop.ts';
import { bundleFactIds } from '../engine/lifeStoryBundle.ts';
import type { LedgerKind } from '../engine/account/state.ts';
import { pausable, shownChoices } from './clockPause.ts';
import { canFastForward, nextStop } from './fastForward.ts';
import { pct } from './format.ts';
import type { Game } from './game.ts';
import { quote, stockOf } from './market.ts';
import type { NewsEntry } from './news.ts';
import { isBigMove } from './notify.ts';

/** 한 번에 넘기는 거래일 수의 끝 */
export const WATCH_DAYS = 5;

/** 한 구간이 선 까닭. settle·breaking은 보여 준 뒤 이어 가고, 나머지는 지켜보기를 끝낸다 */
export type WatchWhy = 'settle' | 'breaking' | 'news' | 'card' | 'story' | 'move';

export interface Watching {
  from: GameTime;
  /** 시작할 때 들고 있던 주식과 그때 값 (결과를 이 묶음으로 잰다) */
  lots: { stock: string; qty: number }[];
  startValue: number;
  /** 지켜본 거래일 */
  days: number[];
  /** 그날 이미 급등락에 닿은 종목 (다시 멈추지 않는다) */
  moved: { day: number; stocks: string[] };
}

export function heldStocks(g: Game): string[] {
  return Object.entries(g.account.holdings).filter(([, lot]) => lot.qty > 0).map(([stock]) => stock);
}

/** 지켜보기 버튼이 보이는 때: 새 판, 거래일 08:00~20:00, 주식이 있고 고를 일이 떠 있지 않다 */
export function canWatch(g: Game, t: GameTime): boolean {
  return pausable(g) && !!g.commands && canFastForward(t) && heldStocks(g).length > 0 && shownChoices(g, t).length === 0;
}

function movedStocks(g: Game, t: GameTime): string[] {
  return isMarketOpen(t.minute) ? heldStocks(g).filter(stock => isBigMove(quote(stock, t, g.world))) : [];
}

function valueOf(g: Game, lots: Watching['lots'], t: GameTime): number {
  return lots.reduce((sum, lot) => sum + lot.qty * quote(lot.stock, t, g.world).price, 0);
}

export function startWatching(g: Game, t: GameTime): Watching {
  const lots = heldStocks(g).map(stock => ({ stock, qty: g.account.holdings[stock]!.qty }));
  return { from: t, lots, startValue: valueOf(g, lots, t), days: [t.day], moved: { day: t.day, stocks: movedStocks(g, t) } };
}

/** 새 거래일에 이어 간다. 그날 아침에 이미 급등락이면 그 자리에서 선다 */
export function watchNewDay(g: Game, w: Watching, t: GameTime): 'move' | undefined {
  if (!w.days.includes(t.day)) w.days.push(t.day);
  w.moved = { day: t.day, stocks: [] };
  const moved = movedStocks(g, t);
  if (moved.length) {
    w.moved.stocks = moved;
    return 'move';
  }
}

/** 처음 급등락에 닿는 분 (from 뒤, until까지). 장이 열린 동안만 본다 */
export function bigMoveAt(g: Game, from: GameTime, until: GameTime, skip: readonly string[]): GameTime | undefined {
  const stocks = heldStocks(g).filter(stock => !skip.includes(stock));
  if (!stocks.length) return;
  for (let minute = Math.floor(from.minute) + 1; minute < until.minute; minute++) {
    if (!isMarketOpen(minute)) continue;
    const at = { day: from.day, minute };
    if (stocks.some(stock => isBigMove(quote(stock, at, g.world)))) return at;
  }
}

/**
 * 지켜보기 한 구간의 끝. 계좌는 from까지 정산돼 있어야 한다(tick).
 * 서버가 다시 계산하는 dailyStop 멈춤이 상한이고, 그보다 먼저 오는 속보 창과 급등락에서 선다.
 */
export function watchTarget(g: Game, from: GameTime, queue: readonly NewsEntry[], w: Watching): { at: GameTime; why: WatchWhy } | undefined {
  if (!g.life || !canFastForward(from)) return;
  const daily = nextDailyStop(g.account, g.world, from, g.life.deadline, bundleFactIds(g.life.facts));
  if (!daily) return;
  let best: { at: GameTime; why: WatchWhy } = { at: daily.at, why: daily.kind === 'settlement' ? 'settle' : daily.kind };
  const ff = nextStop(g, from, queue);
  if (ff && compareTime(ff.at, best.at) < 0) best = { at: ff.at, why: ff.why === 'news' ? 'breaking' : ff.why === 'card' ? 'card' : 'settle' };
  const move = bigMoveAt(g, from, best.at, w.moved.day === from.day ? w.moved.stocks : []);
  if (move) best = { at: move, why: 'move' };
  return best;
}

/** 돈이 오간 날: 월급·월세·상여·위로금이 들어오고 나갔거나 반대매매로 팔렸다 */
const MONEY_KINDS: readonly LedgerKind[] = ['salary', 'rent', 'bonus', 'severance'];
export function moneyDay(g: Game, day: number): boolean {
  return g.account.ledger.some(e => e.day === day && (MONEY_KINDS.includes(e.kind) || e.kind === 'sell' && !!e.forced));
}

const DAY_WORDS = ['하루', '이틀', '사흘', '나흘', '닷새'];

/** 끝난 뒤 위쪽 알림 한 줄: 「사흘 동안 +12.0%」. 넘어간 시간이 없으면 없다 */
export function watchResult(g: Game, w: Watching, t: GameTime, moveAt?: GameTime): string | undefined {
  if (compareTime(t, w.from) <= 0 || w.startValue <= 0) return;
  const rate = valueOf(g, w.lots, t) / w.startValue - 1;
  const summary = `${DAY_WORDS[Math.min(w.days.length, DAY_WORDS.length) - 1]} 동안 ${pct(rate)}`;
  if (!moveAt) return summary;
  // 시작할 때 이미 급등락이던 종목만 제외한다. 새 날 아침에는 그날 처음 닿은 종목도 moved에 들어 있다.
  const stock = movedStocks(g, moveAt).find(id => moveAt.day !== w.from.day || !w.moved.stocks.includes(id));
  if (!stock) return summary;
  const direction = quote(stock, moveAt, g.world).change > 0 ? '급등' : '급락';
  return `${stockOf(stock).name} ${direction} · ${summary}`;
}
