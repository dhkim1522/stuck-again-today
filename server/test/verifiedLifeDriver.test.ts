import { expect, it } from 'vitest';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { lifeMarkets, recoveryLifeMarkets } from '../../src/data/lifeMarkets.ts';
import { TIME } from '../../src/data/time.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { sync } from '../../src/engine/player.ts';
import { applyLifeInput, checkClock, freshLife, validInput, type VerifiedLife } from '../src/verifiedLife.ts';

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

it.each([
  { kind: 'designatedDrive', chapter: 1, minutes: 30, amount: 20_000 },
  { kind: 'shopShift', chapter: 5, minutes: 120, amount: 80_000 },
] as const)('$kind 연출은 2배속과 22시 59분 출발에도 다음 입력의 시계 기준을 정확히 30초 늦춘다',
  ({ kind, chapter, minutes, amount }) => {
    const definition = recoveryLifeMarkets[chapter - 1]!;
    const { world, entryDay } = openChapterMarket(definition, HOLIDAYS);
    const run = freshLife(chapter, undefined, definition);
    if (kind === 'shopShift') run.account.retired = true;
    const departure = { day: entryDay + 4, minute: 22 * 60 + 59 };
    applyLifeInput(run, { kind: 'start', speed: 2, msPerMinute: 1000 }, world, 0);
    const received = ((departure.day - run.clock.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) +
      departure.minute - run.clock.minute) * 1000 / run.speed;
    const work = { kind, at: departure, animated: true } as const;
    const oldClient = structuredClone(run);
    expect(validInput(work)).toBe(true);
    expect(validInput({ ...work, animated: 20_000 })).toBe(false);
    expect(validInput({ ...work, animated: false })).toBe(false);
    expect(validInput({ ...work, kind: 'budgetWeek' })).toBe(false);
    checkClock(run, work, received);
    applyLifeInput(run, work, world, received);
    applyLifeInput(oldClient, { kind, at: departure }, world, received);
    const to = { ...departure, minute: departure.minute + minutes };
    const sleep = { kind: 'sleep', at: to } as const;
    expect(run.clock).toEqual(to);
    expect(run.real).toBe(received + 30_000);
    expect(run.account).toEqual(oldClient.account);
    expect(run.account.ledger.filter(entry => entry.kind === kind)).toEqual([{ ...to, kind, amount }]);
    expect(() => checkClock(run, sleep, received + 5_000)).toThrow();
    expect(() => checkClock(oldClient, sleep, received)).not.toThrow();
    const reopened = JSON.parse(JSON.stringify(run)) as VerifiedLife;
    checkClock(reopened, sleep, received + 30_000);
    applyLifeInput(reopened, sleep, world, received + 30_000);
    expect(reopened.clock).toEqual({ day: to.day + 1, minute: TIME.wakeMinute });
    expect(reopened.real).toBe(received + 30_000);
  });

it.each([['designatedDrive', 1], ['shopShift', 5]] as const)('%s 출퇴근을 분 단위로 재생하고 일찍 보낸 퇴근·금액·중복을 거절한다', (job, chapter) => {
  const definition = recoveryLifeMarkets[chapter - 1]!;
  const { world, entryDay } = openChapterMarket(definition, HOLIDAYS);
  const run = freshLife(chapter, undefined, definition);
  run.account.retired = chapter === 5;
  applyLifeInput(run, { kind: 'start', speed: 2, msPerMinute: 1000 }, world, 0);
  const at = { day: entryDay + 4, minute: TIME.afterClose + 1.75 };
  const received = ((at.day - run.clock.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) + at.minute - run.clock.minute) * 500;
  const begin = { kind: 'beginSideJob', job, at } as const;
  const finish = { kind: 'finishSideJob', elapsedMs: 239 * 125, at } as const;
  expect(validInput(begin)).toBe(true);
  expect(validInput(finish)).toBe(true);
  expect(validInput({ ...finish, cash: 80_000 })).toBe(false);
  expect(validInput({ ...finish, elapsedMs: finish.elapsedMs + 1 })).toBe(false);
  checkClock(run, begin, received);
  applyLifeInput(run, begin, world, received);
  const cash = run.account.cash;
  expect(() => checkClock(run, { kind: 'sleep', at }, received)).toThrow();
  expect(() => checkClock(run, finish, received + finish.elapsedMs - 5)).toThrow();
  const retiredAt = received + finish.elapsedMs + 5_000;
  checkClock(run, finish, retiredAt);
  applyLifeInput(run, finish, world, retiredAt);
  expect(run.clock).toEqual({ day: at.day, minute: 1440 });
  expect(run.account.cash).toBe(cash + 60_000);
  expect(run.account.recovery?.events.at(-1)).toMatchObject({ kind: job, amount: 60_000, minute: 1440, elapsedMs: finish.elapsedMs });
  expect(() => checkClock(run, finish, retiredAt)).toThrow();
  checkClock(run, { kind: 'sleep', at: run.clock }, retiredAt);
});
