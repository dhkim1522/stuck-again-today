// 매도한 종목이 크게 오르면 알려 주기 (이슈 #372).
// 전량 매도한 종목의 지금 값이 마지막 매도 체결가보다 크게 오르면 기존 상단 알림에 한 줄을 띄운다. 놀림·보상·선택지는 없다.
// 경계값과 문구는 src/data/soldStockRise.ts. 장부(account.ledger)만 읽고 계좌·저장 구조는 바꾸지 않는다. 본 알림은 g.seen의 rise: 키로 남긴다.

import { SOLD_STOCK_RISE } from '../data/soldStockRise.ts';
import { isMarketOpen, type GameTime } from '../engine/clock.ts';
import type { Account } from '../engine/player.ts';
import { soldStockMate } from '../engine/soldStockMate.ts';
import type { Game } from './game.ts';
import { quote, type Quote } from './market.ts';

export interface SoldRise {
  stock: string;
  quote: Quote;
  /** 마지막 매도가 대비 오름폭(%, 내림한 정수) */
  pct: number;
  /** 본 알림으로 g.seen에 남길 키 */
  key: string;
}

const PREFIX = 'rise:';

/** 종목 하나를 한 나이에 한 번 알린 기록. 거래일을 함께 적어 알림 간격을 잰다 */
export function soldRiseKey(stock: string, day: number): string {
  return `${PREFIX}${stock}:${day}`;
}

/** seen에 남은 rise: 키들. 종목 ID에 ':'가 있어도 마지막 ':' 뒤를 거래일로 읽는다 */
function riseRecords(seen: readonly string[]): { stock: string; day: number }[] {
  return seen.filter(k => k.startsWith(PREFIX)).map(k => {
    const at = k.lastIndexOf(':');
    return { stock: k.slice(PREFIX.length, at), day: Number(k.slice(at + 1)) };
  });
}

/**
 * 알릴 종목 하나. 전량 매도한 종목 중 지금 값이 마지막 매도 체결가보다 가장 많이 오른 것.
 * 빼는 것: 지금 들고 있는 종목, 반대매매·파산 정리로 끝난 종목, 상장폐지, 이미 알린 종목,
 * 동기 이야기(첫 매도) 장면이 열렸거나 아직 열릴 예정인 종목. 알림 사이 간격이 안 찼으면 아무것도 내지 않는다.
 * 나이 전환 정리 매도는 새 나이의 장부에 남지 않아 따로 뺄 것이 없다.
 */
export function soldRiseCandidate(
  a: Pick<Account, 'ledger' | 'holdings' | 'recovery' | 'soldStockMates'>,
  world: Game['world'],
  seen: readonly string[],
  t: GameTime,
): SoldRise | undefined {
  const records = riseRecords(seen);
  const lastDay = records.reduce((d, r) => Math.max(d, Number.isFinite(r.day) ? r.day : d), -Infinity);
  if (t.day - lastDay < SOLD_STOCK_RISE.gapDays) return;
  const told = new Set(records.map(r => r.stock));
  const lastSell = new Map<string, Account['ledger'][number]>();
  for (const e of a.ledger) if (e.kind === 'sell' && e.stock) lastSell.set(e.stock, e);
  const bankrupt = (a.recovery?.events ?? []).filter(e => e.kind === 'bankrupt');
  const mate = soldStockMate(a);
  const need = Math.round(SOLD_STOCK_RISE.rate * 100);
  let best: SoldRise | undefined;
  for (const [stock, sale] of lastSell) {
    if (told.has(stock) || (a.holdings[stock]?.qty ?? 0) > 0 || sale.forced) continue;
    const sold = sale.price ?? 0;
    if (!(sold > 0)) continue;
    if (bankrupt.some(e => e.minute === sale.minute && e.date === world.calendar.dateOf(sale.day))) continue;
    if (mate?.stock === stock && (mate.lunchOpen || mate.reportOpen || (!mate.skipped && !mate.unscheduled && t.day <= mate.reportDay))) continue;
    const q = quote(stock, t, world);
    if (q.delisted || !(q.price > 0)) continue;
    const pct = Math.floor((q.price * 100) / sold) - 100;
    if (pct < need || (best && best.pct >= pct)) continue;
    best = { stock, quote: q, pct, key: soldRiseKey(stock, t.day) };
  }
  return best;
}

/**
 * 지금 띄울 매도 종목 알림. 장이 열린 시간에만, 같은 거래일에 급등락 알림이 이미 나왔으면 내지 않는다.
 * 창·진행 중 여부는 부르는 쪽(App)이 먼저 거른다.
 */
export function unseenSoldRise(g: Game, t: GameTime): SoldRise | undefined {
  if (!isMarketOpen(t.minute)) return;
  const sameDayMove = `:${t.day}`;
  if (g.seen.some(k => k.startsWith('move:') && k.endsWith(sameDayMove))) return;
  return soldRiseCandidate(g.account, g.world, g.seen, t);
}
