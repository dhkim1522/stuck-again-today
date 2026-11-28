import { expect, it } from 'vitest';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { lifeMarkets } from '../../src/data/lifeMarkets.ts';
import { FAMILY_VISIT, NEIGHBOR_BOOKED, NEIGHBOR_CONTACT } from '../../src/data/lifeStoryBundle.ts';
import { TIME } from '../../src/data/time.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import type { GameTime } from '../../src/engine/clock.ts';
import { bundleWindows, type BundleStep } from '../../src/engine/lifeStoryBundle.ts';
import type { LifeInput } from '../../src/engine/lifeVerification.ts';
import { sync } from '../../src/engine/player.ts';
import { applyLifeInput, checkClock, freshLife, validInput } from '../src/verifiedLife.ts';

function fixture(chapter: number, ids: string[] = []) {
  const { world } = openChapterMarket(lifeMarkets[chapter - 1]!, HOLIDAYS);
  const run = freshLife(chapter);
  run.stories = [...ids];
  const now = 1_000_000;
  applyLifeInput(run, { kind: 'start', speed: 2 }, world, now);
  const deadline = chapterDeadline(world.calendar, run.account.startDay);

  function window(step: BundleStep) {
    return bundleWindows(run.account.lifeEventAge!, run.account, deadline, run.stories, world.calendar)
      .find(item => item.step === step);
  }

  function accountMorning(at: GameTime) {
    run.account.at = { day: at.day, minute: TIME.wakeMinute };
    run.account.livingPaidThrough = world.calendar.epochDayOf(at.day);
  }

  function replay(input: Exclude<LifeInput, { kind: 'start' }>) {
    const { at } = input;
    const minutes = (at.day - run.clock.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) + at.minute - run.clock.minute;
    const received = run.real + minutes * TIME.realMsPerGameMinuteAt1x / run.speed;
    checkClock(run, input, received);
    return applyLifeInput(run, input, world, received);
  }

  return { run, world, window, accountMorning, replay };
}

it('서버는 생활 이야기 단계와 선택만 받고 성립한 실제 병원 방문을 전후 기록으로 남긴다', () => {
  const { run, world, window, accountMorning, replay } = fixture(3);
  const { step, from } = window('family-hospital-visit')!;
  const input = { kind: 'bundle', step, choice: 'accompany', at: from } as const;
  expect(validInput(input)).toBe(true);
  expect(validInput({ ...input, choice: 'meet' })).toBe(false);
  expect(validInput({ ...input, cash: 0 })).toBe(false);
  expect(validInput({ ...input, minutes: 120 })).toBe(false);
  expect(validInput({ ...input, step: 'family-check-in' })).toBe(false);
  accountMorning(from);
  expect(() => replay({ ...input, at: { ...from, minute: from.minute - 1 } })).toThrow();
  const expected = structuredClone(run.account);
  const to = { ...from, minute: from.minute + 120 };
  sync(expected, world, to);
  replay(input);
  expect(run.account).toEqual(expected);
  expect(run.clock).toEqual(to);
  expect(run.stories).toEqual(['family-hospital-visit-selection:accompany', FAMILY_VISIT]);
  expect(() => replay({ ...input, at: to })).toThrow();
});

it.each(['meet', 'miss'] as const)('서버 이웃 %s 재생은 예약부터 보관하고 도착 또는 시간 만료는 한 번만 기록한다', outcome => {
  const { run, world, window, accountMorning, replay } = fixture(5, [NEIGHBOR_CONTACT]);
  const offer = window('neighbor-contact')!;
  expect(window('neighbor-meeting')).toBeUndefined();
  accountMorning(offer.from);
  replay({ kind: 'bundle', step: offer.step, choice: 'schedule', at: offer.from });
  expect(run.stories).toEqual([NEIGHBOR_CONTACT, NEIGHBOR_BOOKED]);
  const meeting = window('neighbor-meeting')!;
  accountMorning(meeting.from);
  const expected = structuredClone(run.account);
  if (outcome === 'meet') {
    const to = { ...meeting.from, minute: meeting.from.minute + 60 };
    sync(expected, world, to);
    replay({ kind: 'bundle', step: meeting.step, choice: 'meet', at: meeting.from });
    expect(run.account).toEqual(expected);
    expect(run.clock).toEqual(to);
    expect(run.stories).toEqual([NEIGHBOR_CONTACT, NEIGHBOR_BOOKED, 'neighbor-meeting:meet']);
    expect(() => replay({ kind: 'bundle', step: meeting.step, choice: 'meet', at: to })).toThrow();
  } else {
    replay({ kind: 'skip', at: { ...meeting.from, minute: TIME.wakeMinute } });
    replay({ kind: 'speed', at: run.clock, speed: 3 });
    expect(run.stories).toEqual([NEIGHBOR_CONTACT, NEIGHBOR_BOOKED, 'neighbor-meeting:missed']);
  }
});
