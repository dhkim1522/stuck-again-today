// 손익 크기별 반응 (이슈 #354, 시안 docs/screens/game-2.0/big-moments/spec.md).
// 매도 완료 화면의 크기(조용함·중간·큼)와, 들고 있는 종목의 장중 급등락을 종목마다 거래일마다 한 번 알리는 규칙.
// 경계값은 src/data/bigReactions.ts. 급등락의 기준(±10% 또는 상·하한가)은 지켜보기·백그라운드 알림과 같은 notify.ts의 isBigMove.

import { BIG_REACTION } from '../data/bigReactions.ts';
import { isMarketOpen, type GameTime } from '../engine/clock.ts';
import { markSeen, type Game } from './game.ts';
import { quote, type Quote } from './market.ts';
import { isNativeApp } from './nativeShare.ts';
import { isBigMove } from './notify.ts';
import { heldStocks } from './watch.ts';

export type TradeReaction = 'quiet' | 'mid' | 'big';

/**
 * 매도 한 번의 반응 크기. pnl은 실현 손익, amount는 받은 돈(손익 포함), total은 팔기 직전 총자산.
 * 1주로 30%를 번 매도가 크게 터지지 않게 총자산과 견준다.
 */
export function tradeReaction(pnl: number, amount: number, total: number): TradeReaction {
  if (!Number.isFinite(pnl) || pnl === 0) return 'quiet';
  const share = Math.abs(pnl) / Math.max(1, total);
  if (share >= BIG_REACTION.bigShare) return 'big';
  const rate = pnl / Math.max(1, amount - pnl);
  if (share >= BIG_REACTION.midShare && Math.abs(rate) >= BIG_REACTION.midRate) return 'mid';
  return 'quiet';
}

/** 종목 하나의 그날 급등락 알림을 봤다는 기록(g.seen) */
export function bigMoveKey(stock: string, day: number): string {
  return `move:${stock}:${day}`;
}

export interface BigMove {
  stock: string;
  quote: Quote;
  /** 같은 때 함께 닿은 종목까지 포함한 그날 키. 하나만 알리고 나머지도 본 것으로 한다 */
  keys: string[];
}

/** 장이 열린 동안 들고 있는 종목 중 오늘 처음 급등락에 닿은 것. 여럿이면 가장 크게 움직인 것 하나 */
export function unseenBigMove(g: Game, t: GameTime): BigMove | undefined {
  if (!isMarketOpen(t.minute)) return;
  const moved = heldStocks(g)
    .map(stock => ({ stock, quote: quote(stock, t, g.world), key: bigMoveKey(stock, t.day) }))
    .filter(m => !m.quote.delisted && isBigMove(m.quote) && !g.seen.includes(m.key));
  if (!moved.length) return;
  const top = moved.reduce((a, b) => (Math.abs(b.quote.change) > Math.abs(a.quote.change) ? b : a));
  return { stock: top.stock, quote: top.quote, keys: moved.map(m => m.key) };
}

/** 알린 급등락을 본 것으로 적는다. 이미 급등락인 종목을 산 때도 곧바로 알리지 않게 같은 키를 쓴다 */
export function markBigMoveSeen(g: Game, stock: string, t: GameTime): void {
  if (!isMarketOpen(t.minute)) return;
  const q = quote(stock, t, g.world);
  if (!q.delisted && isBigMove(q)) markSeen(g, bigMoveKey(stock, t.day));
}

/** 하단 「오늘 손익」이 한 번 튀게 하는 신호 */
export const BUMP_TODAY = 'stuck:bump-today';
export function bumpToday(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(BUMP_TODAY));
}

type HapticsPlugin = { impact(options: { style: 'HEAVY' | 'MEDIUM' | 'LIGHT' }): Promise<void> };

/**
 * 앱에서만 한 번 진동한다(상한가·하한가·반대매매). 웹에서는 아무것도 하지 않는다.
 * 플러그인(@capacitor/haptics)은 앱 안에 심겨 있어 이름으로만 부르고, 실패하면 조용히 넘긴다.
 */
export function haptic(): void {
  if (!isNativeApp()) return;
  void import('@capacitor/core')
    .then(({ registerPlugin }) => registerPlugin<HapticsPlugin>('Haptics').impact({ style: 'HEAVY' }))
    .catch(() => undefined);
}
