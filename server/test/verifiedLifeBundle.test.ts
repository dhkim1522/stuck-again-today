import { expect, it } from 'vitest';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { lifeMarkets } from '../../src/data/lifeMarkets.ts';
import { FAMILY_VISIT, NEIGHBOR_BOOKED, NEIGHBOR_CONTACT } from '../../src/data/lifeStoryBundle.ts';
import { REUNION_DATING, RUNNING_DATING, RUNNING_ENDED } from '../../src/data/romanceStoryCopy.ts';
import { SHAREHOLDER_BOOKED, SHAREHOLDER_ATTENDED, SHAREHOLDER_READ, SHAREHOLDER_STOCK } from '../../src/data/shareholderStory.ts';
import { TIME } from '../../src/data/time.ts';
import { blindDateWindows } from '../../src/engine/blindDateWindows.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import type { GameTime } from '../../src/engine/clock.ts';
import { bundleWindows, type BundleStep } from '../../src/engine/lifeStoryBundle.ts';
import type { LifeInput } from '../../src/engine/lifeVerification.ts';
import { sync } from '../../src/engine/player.ts';
import { applyLifeInput, checkClock, freshLife, validInput } from '../src/verifiedLife.ts';

const markets = lifeMarkets.map(market => openChapterMarket(market, HOLIDAYS));

function fixture(chapter: number, ids: string[] = []) {
  const { world } = markets[chapter - 1]!;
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

it.each(['meet', 'miss'] as const)('서버 이웃 %s 재생은 예약부터 보관하고 도착 또는 시간 만료는 한 번만 기록한다', { timeout: 20_000 }, outcome => {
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

it.each([599, 600])('주주총회 예약을 검증할 때 기준 시각 %s 체결을 구분한다', boughtAt => {
  const { run, world, window, accountMorning, replay } = fixture(2);
  const offer = window('shareholder-reservation')!;
  accountMorning(offer.from);
  replay({ kind: 'buy', at: { ...offer.from, minute: boughtAt }, stock: SHAREHOLDER_STOCK, qty: 1 });
  const reserve = { kind: 'bundle', step: 'shareholder-reservation', choice: 'reserve', at: offer.from } as const;
  expect(validInput(reserve)).toBe(true);
  expect(validInput({ ...reserve, eligible: true })).toBe(false);
  if (boughtAt === 600) {
    expect(() => replay(reserve)).toThrow();
    const read = { ...reserve, choice: 'read' as const };
    const expected = structuredClone(run.account);
    const to = { ...offer.from, minute: offer.from.minute + 15 };
    sync(expected, world, to);
    replay(read);
    expect(run.account).toEqual(expected);
    expect(run.clock).toEqual(to);
    expect(run.stories).toEqual([SHAREHOLDER_READ[0]]);
    return;
  }

  replay({ kind: 'sell', at: offer.from, stock: SHAREHOLDER_STOCK, qty: 1 });
  replay(reserve);
  expect(run.stories).toEqual([SHAREHOLDER_BOOKED]);
  const meeting = window('shareholder-meeting')!;
  accountMorning(meeting.from);
  expect(() => replay({ kind: 'bundle', step: meeting.step, at: { ...meeting.from, minute: 599 }, choice: 'attend' })).toThrow();
  const expected = structuredClone(run.account);
  const to = { ...meeting.from, minute: 690 };
  sync(expected, world, to);
  replay({ kind: 'bundle', step: meeting.step, at: meeting.from, choice: 'attend' });
  expect(run.account).toEqual(expected);
  expect(run.clock).toEqual(to);
  expect(run.stories).toEqual([SHAREHOLDER_BOOKED, SHAREHOLDER_ATTENDED]);
  expect(() => replay({ kind: 'bundle', step: meeting.step, at: to, choice: 'attend' })).toThrow();
});

it('살펴보지 않거나 약속만 잡은 45세는 비교할 수 없으며 실제 연구 이력만 검증한다', () => {
  for (const research of [undefined, SHAREHOLDER_ATTENDED, SHAREHOLDER_READ[1]]) {
    const { run, world, window, accountMorning, replay } = fixture(3, [SHAREHOLDER_BOOKED, ...(research ? [research] : [])]);
    const comparison = window('shareholder-comparison');
    expect(!!comparison).toBe(!!research);
    const at = { day: world.calendar.indexOf('2042-04-07'), minute: 600 };
    accountMorning(at);
    const input = { kind: 'bundle', step: 'shareholder-comparison', at, choice: 'compare' } as const;
    if (research) {
      replay(input);
      expect(run.stories).toContain('shareholder-comparison:compare');
    } else {
      expect(() => replay(input)).toThrow();
    }
  }
});

it('다음 할 일의 구버전 입력은 원래 시각을, 3·4번 입력은 보유가 없어도 주총 공시 시각을 쓴다', { timeout: 20_000 }, () => {
  for (const storySet of [undefined, 2, 3, 4] as const) {
    const { run, window, accountMorning, replay } = fixture(2);
    const { from } = window('shareholder-reservation')!;
    const at = { ...from, minute: from.minute - 1 };
    accountMorning(at);
    const input = { kind: 'dailyStop', at, watch: [], ...(storySet && { storySet }) } as const;
    expect(validInput(input)).toBe(true);
    expect(validInput({ ...input, storySet: 4 })).toBe(true);
    expect(validInput({ ...input, storySet: 5 })).toBe(false);
    replay(input);
    expect(run.clock.minute === from.minute).toBe(storySet === 3 || storySet === 4);
  }
});

it('러닝 제안은 4번 다음 할 일 입력에서만 도착점이 된다', { timeout: 30_000 }, () => {
  for (const storySet of [undefined, 2, 3, 4] as const) {
    const { run, window, accountMorning, replay } = fixture(1);
    const { from } = window('running-offer')!;
    const at = { ...from, minute: from.minute - 1 };
    accountMorning(at);
    const input = { kind: 'dailyStop', at, watch: [], ...(storySet && { storySet }) } as const;
    expect(validInput(input)).toBe(true);
    replay(input);
    expect(run.clock.minute === from.minute).toBe(storySet === 4);
  }
});

it.each(['act', 'alternative', 'skip'] as const)('러닝 예약 이후 %s가 계좌와 사실에 정확히 한 번 재생된다',
  { timeout: 30_000 }, outcome => {
    const { run, world, window, accountMorning, replay } = fixture(1);
    const { from: offered } = window('running-offer')!;
    accountMorning(offered);
    replay({ kind: 'bundle', step: 'running-offer', choice: 'yes', at: offered });
    const { step, from, until } = window('running-first-run')!;
    expect(window('running-second-offer')).toBeUndefined();
    accountMorning(from);
    run.account.cash = -12;
    const expected = structuredClone(run.account);
    sync(expected, world, until);
    const selected = { kind: 'bundle', step, choice: 'yes', at: from } as const;
    const sleeping = { kind: 'sleep', at: from, ...(outcome === 'alternative' && { weekendAlternative: true as const }) } as const;
    if (outcome === 'act') {
      expect(() => replay({ ...selected, choice: 'no' })).toThrow();
      replay(selected);
      expect(window('running-second-offer')).toBeTruthy();
      expect(run.stories).toContain('running-first-run:yes');
      expect(() => replay({ ...selected, at: until })).toThrow();
    } else {
      expect(validInput(sleeping)).toBe(true);
      replay(sleeping);
      expect(window('running-second-offer')).toBeUndefined();
      expect(run.stories).toContain(outcome === 'alternative' ? 'running-first-run:no' : 'running-first-run:missed');
    }
    expect(run.stories.filter(id => id.startsWith(`${step}:`))).toHaveLength(1);
    expect(run.account).toEqual(expected);
    expect(run.clock).toEqual(until);
  });

it.each([
  [1, 'running-offer', 'running-first-run', 'running-second-offer'],
  [2, 'reunion-offer', 'reunion-wedding', 'reunion-contact'],
] as const)('%s장의 경마 재생은 같은 주말 인연 예약을 다른 활동 선택으로 한 번 기록한다',
  { timeout: 30_000 }, (chapter, offered, appointment, followUp) => {
    const { run, world, window, accountMorning, replay } = fixture(chapter);
    const start = window(offered)!.from;
    accountMorning(start);
    replay({ kind: 'bundle', step: offered, choice: 'yes', at: start });
    const { from, until } = window(appointment)!;
    accountMorning(from);
    run.account.cash = 3_000;
    const before = structuredClone(run.account);
    sync(before, world, from);
    expect(() => replay({ kind: 'race', at: from, choice: { horse: 3, stake: 5_000 } })).toThrow();
    expect(run.account).toEqual(before);
    expect(window(appointment)).toBeTruthy();
    const action = { kind: 'race', at: from, choice: { horse: null, stake: 0 } } as const;
    expect(validInput(action)).toBe(true);
    replay(action);
    expect(run.stories.filter(id => id.startsWith(`${appointment}:`))).toEqual([`${appointment}:no`]);
    expect(window(followUp)).toBeUndefined();
    expect(run.clock).toEqual(until);
    expect(run.account.ledger.filter(entry => entry.kind === 'race')).toEqual([{ ...until, kind: 'race', amount: 0 }]);
    expect(() => replay(action)).toThrow();
  });

it('지안과 교제 중인 서버 저장에서는 소개팅과 해원의 교제 입력을 차단하고 정리 이후 해원 교제를 검증한다',
  { timeout: 30_000 }, () => {
    const blindDate = ['blind-date-weekend-yes', 'blind-date-reconnect-walk', 'blind-date-reunion-walk',
      'blind-date-reunion-follow-up-weekend', 'blind-date-reunion-weekend-walk'];
    const { run, world, window, accountMorning, replay } = fixture(2, [
      ...blindDate, 'running-second-run:yes', RUNNING_DATING, 'reunion-distance:yes',
    ]);
    const deadline = chapterDeadline(world.calendar, run.account.startDay);
    const blindRelationship = blindDateWindows(35, run.account.startDay, deadline, run.stories, world.calendar)
      .find(item => item.step === 'relationship')!;
    expect(blindRelationship.options).toEqual(['occasional', 'end']);
    const early = blindRelationship.from;
    accountMorning(early);
    expect(() => replay({ kind: 'story', step: 'relationship', option: 'dating', at: early })).toThrow();
    const reconnect = window('running-reconnect')!;
    accountMorning(reconnect.from);
    expect(window('reunion-relationship')?.choices).not.toContain('dating');
    replay({ kind: 'bundle', step: reconnect.step, choice: 'end', at: reconnect.from });
    expect(run.stories).toContain(RUNNING_ENDED);
    const relationship = window('reunion-relationship')!;
    accountMorning(relationship.from);
    replay({ kind: 'bundle', step: relationship.step, choice: 'dating', at: relationship.from });
    expect(run.stories).toContain(REUNION_DATING);
    expect(run.stories).not.toContain('blind-date-relationship-dating');
  });
