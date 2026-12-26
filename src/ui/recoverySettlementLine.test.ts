// 새 판(life-v3)은 갚는 중인 결산 창의 한 줄을 고정 문장 대신 그날의 한 줄로 쓴다. 그날의 일이 따로 있는 묶음만 고정 문장
import { expect, it, vi } from 'vitest';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { recoveryStoryCopy } from '../data/recoveryStoryCopy.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import type { DayRecord } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { newGame } = await import('./game.ts');
const { recoverySettlementNotice } = await import('./RecoverySettlement.tsx');
const SEED = '0123456789abcdef0123456789abcdef';

function repaying(markets: ReturnType<typeof seededLifeMarketsV3>) {
  const market = markets[1]!;
  const { world } = openChapterMarket(market);
  const game = newGame('검수', market.entryDate, world);
  game.account.recovery = { phase: 'repaying', remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false, events: [] };
  game.account.cash = -500_000;
  const at = { day: game.account.startDay, minute: TIME.afterClose };
  const rec = (lineRule: string, line: string) => ({ day: at.day, date: world.calendar.dateOf(at.day), cash: -500_000, total: -500_000, lineRule, line }) as DayRecord;
  return { game, at, rec };
}

it('새 판: 갚는 중인 날은 그날의 한 줄, 그날의 일이 따로 있는 묶음과 다 갚은 날은 고정 문장', () => {
  const { game, at, rec } = repaying(seededLifeMarketsV3(SEED));
  expect(recoverySettlementNotice(game, at, rec('repay-down', '장부에 줄 하나를 그었다.'))?.line).toBe('장부에 줄 하나를 그었다.');
  expect(recoverySettlementNotice(game, at, rec('repay-still', '빚은 쉬는 날이 없다.'))?.line).toBe('빚은 쉬는 날이 없다.');
  expect(recoverySettlementNotice(game, at, rec('quiet-day', '불을 일찍 껐다.'))?.line).toBe('불을 일찍 껐다.');
  expect(recoverySettlementNotice(game, at, rec('payday', '월급날이라 치킨을 시켰다. 반반으로.'))?.line).toBe(recoveryStoryCopy.ending.repaying);
  expect(recoverySettlementNotice(game, at, rec('retired-payday', '월급날이라 치킨을 시켰다. 반반으로.'))?.line).toBe(recoveryStoryCopy.ending.repaying);
  // 재주행 2 alone 판: 갚는 중 묶음이 간격에 걸려 넘긴 날도 고정 문장으로 모이지 않는다
  expect(recoverySettlementNotice(game, at, rec('retired-no-holdings', '계좌가 비었다.'))?.line).toBe('계좌가 비었다.');
  expect(recoverySettlementNotice(game, at, rec('retired-minus-cash', '잔액이 마이너스다. 숫자는 예의가 없다.'))?.line).toBe('잔액이 마이너스다. 숫자는 예의가 없다.');
  game.account.cash = 0;
  expect(recoverySettlementNotice(game, at, rec('repay-down', '장부에 줄 하나를 그었다.'))?.line).toBe(recoveryStoryCopy.ending.repaidPending);
});

it('기존 판(life-v2)은 고정 문장 그대로', () => {
  const { game, at, rec } = repaying(seededLifeMarketsV2(SEED));
  expect(recoverySettlementNotice(game, at, rec('repay-down', '장부에 줄 하나를 그었다.'))?.line).toBe(recoveryStoryCopy.ending.repaying);
});
