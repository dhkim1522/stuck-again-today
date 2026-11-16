// 내 지금 상태 한 장: 보유 금액(주식 평가 금액), 보유 종목마다 수익률과 평균 매수가, 누적 수익률, 기준 게임 시각.
// 현금·총자산·수량은 넣지 않는다(사용자 결정, 2026-11-15). 평균 매수가는 친구 화면에서 보인다(사용자 결정, 2026-11-16).
// 신용(빚투)으로 빌린 돈이 있으면 보유 금액은 현금으로 못 메운 빌린 돈을 뺀 값(ownStocks), 누적 수익률은 이자를 뺀 값.

import { investProfit, ownStocks, portfolio, type Account, type GameWorld } from '../engine/player.ts';
import type { GameTime } from '../engine/clock.ts';
import type { Snapshot } from './types.ts';

const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0);

/** 그 게임 시각의 내 상태 한 장 (보유 종목은 평가 금액이 큰 순) */
export function snapshotOf(a: Account, world: GameWorld, t: GameTime): Snapshot {
  const p = portfolio(a, world, t);
  return {
    held: Math.round(ownStocks(p)),
    totalRate: clamp(investProfit(a, world, t).rate, -1, 1000),
    holdings: p.holdings
      .filter((h) => h.qty > 0)
      .sort((x, y) => y.value - x.value)
      .map((h) => ({ stock: h.stock, rate: clamp(h.pnlRate, -1, 1000), avg: Math.round(clamp(h.avg, 0, 1e15)) })),
    date: world.calendar.dateOf(t.day),
    minute: Math.floor(t.minute),
  };
}

/** 두 장이 화면에 보이는 값으로 같은가 (같으면 다시 올리지 않아도 된다. 시각은 보지 않는다) */
export function sameSnapshot(x: Snapshot | null | undefined, y: Snapshot): boolean {
  if (!x) return false;
  const r = (v: number) => Math.round(v * 10_000);
  return (
    x.held === y.held &&
    r(x.totalRate) === r(y.totalRate) &&
    x.holdings.length === y.holdings.length &&
    x.holdings.every((h, i) => h.stock === y.holdings[i]!.stock && r(h.rate) === r(y.holdings[i]!.rate) && h.avg === y.holdings[i]!.avg)
  );
}
