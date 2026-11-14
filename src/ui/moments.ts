// 가까이 잡은 특별 장면의 때 (V2-4, 기획서 7장 "특별 장면"): 드물어야 특별하다.
// - 상한가 날: 그날 보유 종목 하나가 상한가이고 그 종목이 내 평가 금액의 10% 이상
// - 크게 물린 날: 그날 계좌 -7% 이하 / 대박 날: +7% 이상 / 월급날: 월급이 들어온 날
// 겹치면 상한가 > 크게 물린 날 > 대박 > 월급날. 같은 특별 장면은 7거래일 안에 다시 나오지 않는다(나온 그날은 계속).
// 장면 목록(src/data/scenes.ts)의 moment 칸과 견준다. 그 그림이 아직 없으면 평소 장면이 나오고 쉬는 날도 세지 않는다.

import type { GameTime } from '../engine/clock.ts';
import { portfolio } from '../engine/player.ts';
import { save, world, type Game } from './game.ts';
import { quote, todayPnl } from './market.ts';

export type Moment = 'upperDay' | 'bigLoss' | 'bigWin' | 'payday';
const ORDER: Moment[] = ['upperDay', 'bigLoss', 'bigWin', 'payday'];
const REST_DAYS = 7;
const BIG = 0.07;

/** 오늘 해당하는 특별한 때 (우선순위 순) */
export function todayMoments(g: Game, t: GameTime): Moment[] {
  const a = g.account;
  const out: Moment[] = [];
  const p = portfolio(a, world, t);
  if (p.stocks > 0 && p.holdings.some((h) => h.value >= p.stocks * 0.1 && quote(h.stock, t).limit === 'upper')) out.push('upperDay');
  const { rate } = todayPnl(a, t);
  if (rate <= -BIG) out.push('bigLoss');
  if (rate >= BIG) out.push('bigWin');
  if (a.ledger.some((e) => e.kind === 'salary' && e.day === t.day)) out.push('payday');
  return out;
}

/** 지금 보여 줄 수 있는 특별한 때 하나 (쉬는 중인 것은 빼고, 우선순위가 높은 것) */
export function specialMoment(g: Game, t: GameTime): Moment | undefined {
  const last = g.moments ?? {};
  return todayMoments(g, t)
    .sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y))
    .find((m) => last[m] === undefined || last[m] === t.day || t.day - last[m]! >= REST_DAYS);
}

/** 특별 장면이 실제로 나왔다 (그날부터 7거래일 쉰다) */
export function markMoment(g: Game, m: Moment, day: number): void {
  g.moments ??= {};
  if (g.moments[m] === day) return;
  g.moments[m] = day;
  save(g);
}
