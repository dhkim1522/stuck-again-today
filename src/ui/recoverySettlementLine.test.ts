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
  // 그날의 일이 따로 있는 묶음: 지난 결산보다 빚이 줄지 않았으면 다 못 갚았다고 쓴다
  expect(recoverySettlementNotice(game, at, rec('payday', '월급날이라 치킨을 시켰다. 반반으로.'))?.line).toBe(recoveryStoryCopy.ending.repayingStalled);
  expect(recoverySettlementNotice(game, at, rec('retired-payday', '월급날이라 치킨을 시켰다. 반반으로.'))?.line).toBe(recoveryStoryCopy.ending.repayingStalled);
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

it('새 판: 고정 문장은 지난 결산보다 빚이 줄었을 때만 갚아 나간다고 쓴다', () => {
  const { game, at, rec } = repaying(seededLifeMarketsV3(SEED));
  const date = (day: number) => game.world.calendar.dateOf(day);
  const day = (n: number, cash: number) => ({ day: at.day - n, date: date(at.day - n), cash, total: cash }) as DayRecord;
  const payday = () => recoverySettlementNotice(game, at, rec('payday', '월급날이라 치킨을 시켰다. 반반으로.'))?.line;
  game.account.days = [day(1, -600_000)];
  expect(payday()).toBe(recoveryStoryCopy.ending.repaying);
  game.account.days = [day(1, -500_000)];
  expect(payday()).toBe(recoveryStoryCopy.ending.repayingStalled);
  game.account.days = [day(1, -400_000)];
  expect(payday()).toBe(recoveryStoryCopy.ending.repayingStalled);
  // 어제 결산 뒤 파산했으면 파산 때 남은 빚과 견준다
  const bankrupt = (n: number, amount: number) => ({ kind: 'bankrupt', age: 35, date: date(at.day - n), minute: TIME.afterClose, amount, before: -amount * 2, liquidated: 0, adjusted: amount }) as never;
  game.account.days = [day(1, -2_000_000)];
  game.account.recovery!.events = [bankrupt(1, 700_000)];
  expect(payday()).toBe(recoveryStoryCopy.ending.repaying);
  game.account.recovery!.events = [bankrupt(1, 400_000)];
  expect(payday()).toBe(recoveryStoryCopy.ending.repayingStalled);
  // 파산이 지난 결산보다 앞이면 지난 결산의 빚과 견준다
  game.account.days = [day(1, -450_000)];
  game.account.recovery!.events = [bankrupt(5, 700_000)];
  expect(payday()).toBe(recoveryStoryCopy.ending.repayingStalled);
});

it('새 판: 67세 마지막 장부의 빚이 파산 때보다 크면 늘었다고 쓴다', () => {
  const { game, at, rec } = repaying(seededLifeMarketsV3(SEED));
  const bankrupt = { kind: 'bankrupt', age: 67, date: game.world.calendar.dateOf(Math.max(0, at.day - 1)), minute: TIME.afterClose, amount: 300_000, before: -600_000, liquidated: 0, adjusted: 300_000 } as never;
  game.account.recovery!.events = [bankrupt];
  game.life = { age: 67, deadline: { day: at.day, minute: TIME.afterClose } } as never;
  expect(recoverySettlementNotice(game, at, rec('repay-still', '빚은 쉬는 날이 없다.'))?.line).toBe(recoveryStoryCopy.ending.debtGrew);
  // 마지막 날이 아니면 그날의 한 줄
  game.life = { age: 67, deadline: { day: at.day + 1, minute: TIME.afterClose } } as never;
  expect(recoverySettlementNotice(game, at, rec('repay-still', '빚은 쉬는 날이 없다.'))?.line).toBe('빚은 쉬는 날이 없다.');
  // 파산 때보다 줄었으면 늘었다고 쓰지 않는다
  game.life = { age: 67, deadline: { day: at.day, minute: TIME.afterClose } } as never;
  game.account.cash = -200_000;
  expect(recoverySettlementNotice(game, at, rec('repay-down', '장부에 줄 하나를 그었다.'))?.line).toBe('장부에 줄 하나를 그었다.');
});
