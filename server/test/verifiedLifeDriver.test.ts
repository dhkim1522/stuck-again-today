import { expect, it } from 'vitest';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { lifeMarkets } from '../../src/data/lifeMarkets.ts';
import { TIME } from '../../src/data/time.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { sync } from '../../src/engine/player.ts';
import { applyLifeInput, checkClock, freshLife, validInput } from '../src/verifiedLife.ts';

const market = openChapterMarket(lifeMarkets[0]!, HOLIDAYS);
const at = { day: market.entryDay + 4, minute: TIME.afterClose };
const input = { kind: 'designatedDrive', at } as const;

it('검증 API는 호출 시각만 받고 지급액·경과 시간 필드와 잘못된 시각을 거절한다', () => {
  expect(validInput(input)).toBe(true);
  expect(validInput({ ...input, cash: 40_000 })).toBe(false);
  expect(validInput({ ...input, minutes: 0 })).toBe(false);
  expect(validInput({ ...input, at: { day: 0, minute: Infinity } })).toBe(false);
});

it('검증 서버가 장부와 시간을 재생하고 도착 직후 새로운 입력의 중복 지급을 거절한다', () => {
  const { world } = market;
  const run = applyLifeInput(freshLife(), { kind: 'start', speed: 2, msPerMinute: 1000 }, world, 0);
  const received = ((at.day - run.clock.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) +
    at.minute - run.clock.minute) * 1000 / 2;
  const plain = structuredClone(run.account);
  const to = { ...at, minute: at.minute + 30 };
  sync(plain, world, to);
  checkClock(run, input, received);
  applyLifeInput(run, input, world, received);
  expect(run.clock).toEqual(to);
  expect(run.account.cash).toBe(plain.cash + 20_000);
  const duplicated = { ...input, at: to };
  checkClock(run, duplicated, received);
  expect(() => applyLifeInput(run, duplicated, world, received)).toThrow();
  expect(run.account.ledger.filter(entry => entry.kind === 'designatedDrive')).toEqual([{ ...to, kind: 'designatedDrive', amount: 20_000 }]);
});

it('첫 고정 저녁·호출 마감 시각·장 마지막 거래일·은퇴에는 지급하지 않는다', () => {
  const cases = [
    [1, { ...at, day: market.entryDay }],
    [1, { ...at, minute: 23 * 60 }],
    [1, chapterDeadline(market.world.calendar, market.entryDay)],
    [5, { ...at, day: openChapterMarket(lifeMarkets[4]!, HOLIDAYS).entryDay + 1 }],
  ] as const;
  for (const [chapter, departure] of cases) {
    const { world } = chapter === 1 ? market : openChapterMarket(lifeMarkets[chapter - 1]!, HOLIDAYS);
    const run = freshLife(chapter);
    if (departure.day === chapterDeadline(world.calendar, run.account.startDay).day) run.account.at = departure;
    expect(() => applyLifeInput(run, { ...input, at: departure }, world, 0)).toThrow();
    expect(run.account.ledger.some(entry => entry.kind === 'designatedDrive')).toBe(false);
  }
});
