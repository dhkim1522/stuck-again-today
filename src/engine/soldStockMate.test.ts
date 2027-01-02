import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { soldMateMove } from '../data/stories/soldStockMate.ts';
import { chapterTradeRules } from './account/orders.ts';
import type { Account } from './account/state.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { isLunchScheduled } from './lunchBet.ts';
import { buy, newAccount, sell, sync } from './player.ts';
import { applySoldMateChoice, soldMateOpened, soldMateRate, soldStockMate } from './soldStockMate.ts';

const SEED = '0123456789abcdef0123456789abcdef';
const V3 = seededLifeMarketsV3(SEED);

function play(market = V3[LIFE_AGES.indexOf(29)]!, fresh = true) {
  const { world, entryDay } = openChapterMarket(market, HOLIDAYS);
  const deadline = chapterDeadline(world.calendar, entryDay);
  const a: Account = {
    ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: 29,
    lifeEventDays: deadline.day - entryDay + 1, ...(fresh && { soldStockMates: [] }),
  };
  const rules = chapterTradeRules(world.calendar, 29);
  const stock = Object.keys(world.day(entryDay).stocks)[0]!;
  const at = (day: number, minute: number) => sync(a, world, { day, minute });
  const trade = (kind: 'buy' | 'sell', day: number, minute: number, qty = 1) => {
    at(day, minute);
    const t = { day, minute };
    const result = kind === 'buy' ? buy(a, world, t, stock, qty, 'cash', rules) : sell(a, world, t, stock, qty, rules);
    expect(result.ok).toBe(true);
    return result;
  };
  return { a, world, entryDay, deadline, stock, at, trade };
}

/** 점심 내기가 없는 판 안의 거래일(그 전날도 거래일) */
function quietDay(p: ReturnType<typeof play>, from: number) {
  for (let d = from; d < p.deadline.day - 1; d++)
    if (!isLunchScheduled(p.a, p.world, d) && !isLunchScheduled(p.a, p.world, d + 1)) return d;
  throw new Error('no quiet day');
}

describe('동기가 판 종목을 산다: 첫 매도', () => {
  it('팔지 않은 판에는 기록도 장면도 없다', () => {
    const p = play();
    p.trade('buy', p.entryDay, 570);
    p.at(p.entryDay + 1, 1000);
    expect(p.a.soldStockMates).toEqual([]);
    expect(soldMateOpened(p.a, 'lunch', p.entryDay)).toBe(false);
  });

  it('10시에 전량 팔면 12:20 점심과 15:40 성적이 같은 날 열린다', () => {
    const p = play();
    p.trade('buy', p.entryDay, 570);
    p.trade('sell', p.entryDay, 600);
    const price = soldStockMate(p.a)!.price;
    expect(soldStockMate(p.a)).toMatchObject({ stock: p.stock, sold: { day: p.entryDay, minute: 600 }, lunchDay: p.entryDay, reportDay: p.entryDay });
    p.at(p.entryDay, 739);
    expect(soldMateOpened(p.a, 'lunch', p.entryDay)).toBe(false);
    p.at(p.entryDay, 740);
    expect(soldMateOpened(p.a, 'lunch', p.entryDay)).toBe(true);
    // 선택은 점심이 열린 날 12:20부터 15:40 전까지 한 번만
    expect(applySoldMateChoice(p.a, { day: p.entryDay, minute: 739 }, 'why')).toBe(false);
    expect(applySoldMateChoice(p.a, { day: p.entryDay, minute: 800 }, 'why')).toBe(true);
    expect(applySoldMateChoice(p.a, { day: p.entryDay, minute: 801 }, 'stop')).toBe(false);
    expect(soldStockMate(p.a)!.choice).toBe('why');
    p.at(p.entryDay, 939);
    expect(soldMateOpened(p.a, 'report', p.entryDay)).toBe(false);
    p.at(p.entryDay, 940);
    expect(soldMateOpened(p.a, 'report', p.entryDay)).toBe(true);
    const now = p.world.price(p.stock, { day: p.entryDay, minute: 940 });
    expect(soldMateRate(p.world, soldStockMate(p.a)!)).toBeCloseTo(now / price - 1, 10);
    expect(soldMateMove(soldMateRate(p.world, soldStockMate(p.a)!))).toBe(soldMateMove(now / price - 1));
  });

  it('선택 없이 지나가도 15:40은 열리고, 15:40이 지나면 선택을 받지 않는다', () => {
    const p = play();
    p.trade('buy', p.entryDay, 570);
    p.trade('sell', p.entryDay, 600);
    p.at(p.entryDay, 945);
    expect(soldMateOpened(p.a, 'report', p.entryDay)).toBe(true);
    expect(applySoldMateChoice(p.a, { day: p.entryDay, minute: 945 }, 'stop')).toBe(false);
  });

  it('12시 이후에 팔면 12:20 없이 15:40 한 장으로 합친다', () => {
    const p = play();
    p.trade('buy', p.entryDay, 570);
    p.trade('sell', p.entryDay, 750);
    expect(soldStockMate(p.a)!.lunchDay).toBeUndefined();
    p.at(p.entryDay, 939);
    expect(soldMateOpened(p.a, 'lunch', p.entryDay)).toBe(false);
    p.at(p.entryDay, 940);
    expect(soldMateOpened(p.a, 'report', p.entryDay)).toBe(true);
  });

  it('15:20 이후에 팔면 다음 거래일 12:20부터 시작한다', () => {
    const p = play();
    p.trade('buy', p.entryDay, 570);
    p.trade('sell', p.entryDay, 925);
    expect(soldStockMate(p.a)).toMatchObject({ lunchDay: p.entryDay + 1, reportDay: p.entryDay + 1 });
    p.at(p.entryDay, 1000);
    expect(soldMateOpened(p.a, 'report', p.entryDay)).toBe(false);
    p.at(p.entryDay + 1, 740);
    expect(soldMateOpened(p.a, 'lunch', p.entryDay + 1)).toBe(true);
    p.at(p.entryDay + 1, 940);
    expect(soldMateOpened(p.a, 'report', p.entryDay + 1)).toBe(true);
  });

  it('일부만 판 첫 매도는 기록만 남고, 그 뒤 전량 매도에도 장면이 없다', () => {
    const p = play();
    p.trade('buy', p.entryDay, 570, 2);
    p.trade('sell', p.entryDay, 600, 1);
    expect(soldStockMate(p.a)).toMatchObject({ skipped: true, unscheduled: true });
    p.trade('sell', p.entryDay, 620, 1);
    expect(p.a.soldStockMates).toHaveLength(1);
    p.at(p.entryDay, 1000);
    expect(soldMateOpened(p.a, 'lunch', p.entryDay) || soldMateOpened(p.a, 'report', p.entryDay)).toBe(false);
  });

  it('장면 전에 같은 종목을 다시 사면 쉰다', () => {
    const p = play();
    p.trade('buy', p.entryDay, 570);
    p.trade('sell', p.entryDay, 600);
    p.trade('buy', p.entryDay, 700);
    p.at(p.entryDay, 1000);
    expect(soldStockMate(p.a)).toMatchObject({ rebought: true, skipped: true });
    expect(soldMateOpened(p.a, 'lunch', p.entryDay)).toBe(false);
  });

  it('점심 내기 날에는 쉬고, 다음 날로 몰아서 내지 않는다', () => {
    const p = play();
    const day = [...Array(p.deadline.day - p.entryDay).keys()].map(i => p.entryDay + 1 + i)
      .find(d => isLunchScheduled(p.a, p.world, d))!;
    p.trade('buy', day, 570);
    p.trade('sell', day, 600);
    p.at(day + 1, 1000);
    expect(soldStockMate(p.a)!.skipped).toBe(true);
    expect(soldMateOpened(p.a, 'lunch', day) || soldMateOpened(p.a, 'report', day)).toBe(false);
    expect(soldMateOpened(p.a, 'lunch', day + 1) || soldMateOpened(p.a, 'report', day + 1)).toBe(false);
  });

  it('조용한 날에 판 것은 그날 열린다', () => {
    const p = play();
    const day = quietDay(p, p.entryDay + 3);
    p.trade('buy', day, 570);
    p.trade('sell', day, 600);
    p.at(day, 1000);
    const rec = soldStockMate(p.a)!;
    // 그날 다른 이야기가 겹쳐 쉬었을 수는 있지만, 열렸다면 그날이다
    if (!rec.skipped) expect(soldMateOpened(p.a, 'lunch', day)).toBe(true);
    expect(rec.reportDay).toBe(day);
  });

  it('기존 판(목록 없는 계좌, 옛 시장)에는 나오지 않는다', () => {
    for (const p of [
      play(V3[LIFE_AGES.indexOf(29)]!, false),
      play(seededLifeMarkets(SEED)[LIFE_AGES.indexOf(29)]!),
      play(seededLifeMarketsV2(SEED)[LIFE_AGES.indexOf(29)]!),
    ]) {
      p.trade('buy', p.entryDay, 570);
      p.trade('sell', p.entryDay, 600);
      p.at(p.entryDay, 1000);
      expect(soldStockMate(p.a)).toBeUndefined();
      expect(soldMateOpened(p.a, 'lunch', p.entryDay) || soldMateOpened(p.a, 'report', p.entryDay)).toBe(false);
    }
  });

  it('동기화를 어디서 나눠도 결과가 같다(이어하기)', () => {
    const run = (cuts: number[]) => {
      const p = play();
      p.trade('buy', p.entryDay, 570);
      p.trade('sell', p.entryDay, 600);
      for (const m of cuts) p.at(p.entryDay, m);
      const saved = structuredClone(p.a);
      return { rec: soldStockMate(saved), cash: saved.cash, cards: saved.cards.length };
    };
    expect(run([1000])).toEqual(run([700, 741, 800, 939, 941, 1000]));
  });

  it('등락 갈래는 +3% 이상, -3% 이하, 그 사이', () => {
    expect(soldMateMove(0.03)).toBe('up');
    expect(soldMateMove(1.03 - 1)).toBe('up');
    expect(soldMateMove(0.029)).toBe('flat');
    expect(soldMateMove(0)).toBe('flat');
    expect(soldMateMove(-0.029)).toBe('flat');
    expect(soldMateMove(-0.03)).toBe('down');
    expect(soldMateMove(0.97 - 1)).toBe('down');
  });
});
