import { expect, it } from 'vitest';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { lifeMarkets } from '../../src/data/lifeMarkets.ts';
import { TIME } from '../../src/data/time.ts';
import type { RaceChoice } from '../../src/data/weekendRace.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { sync } from '../../src/engine/player.ts';
import { applyLifeInput, checkClock, freshLife, validInput } from '../src/verifiedLife.ts';

const world = openChapterMarket(lifeMarkets[0]!, HOLIDAYS).world;
const input = { kind: 'race', at: { day: 4, minute: TIME.afterClose }, choice: { horse: 2, stake: 5000 } } as const;

it('검증 API는 정해진 말·금액 또는 관전만 받고 클라이언트 순위·환급은 거절한다', () => {
  expect(validInput(input)).toBe(true);
  expect(validInput({ ...input, choice: { horse: null, stake: 0 } })).toBe(true);
  for (const choice of [{ horse: 5, stake: 5000 }, { horse: 2, stake: 100000 }, { horse: 1, stake: 0 },
    { horse: null, stake: 5000 }, { horse: 2, stake: 5000, winner: 2 }]) expect(validInput({ ...input, choice })).toBe(false);
  expect(validInput({ ...input, payout: 32000 })).toBe(false);
});

const cases: [RaceChoice, number][] = [[{ horse: 3, stake: 5000 }, 15500], [{ horse: 1, stake: 10000 }, -10000],
  [{ horse: null, stake: 0 }, 0]];
it.each(cases)('서버가 시드로 같은 실제 정산을 재생하며 동일 주말 두 번째 시도는 거부한다 (%j)', (choice, net) => {
  const run = applyLifeInput(freshLife(), { kind: 'start', speed: 1 }, world, 0);
  run.stories.push('blind-date-offer-yes');
  const at = { day: run.account.startDay + 4, minute: TIME.afterClose };
  const to = { day: at.day + 1, minute: TIME.wakeMinute };
  const received = ((at.day - run.clock.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) +
    at.minute - run.clock.minute) * TIME.realMsPerGameMinuteAt1x;
  const action = { kind: 'race', at, choice } as const;
  const normal = structuredClone(run.account);
  sync(normal, world, to);
  checkClock(run, action, received);
  applyLifeInput(run, action, world, received);
  expect(run.clock).toEqual(to);
  expect(run.account.cash).toEqual(normal.cash + net);
  expect(run.stories).toContain('blind-date-weekend-no');
  expect(run.account.ledger.filter(e => e.kind === 'race')).toEqual([{ ...to, kind: 'race', amount: net }]);
  expect(() => checkClock(run, action, received)).toThrow();
});
