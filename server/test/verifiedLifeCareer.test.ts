import { expect, it } from 'vitest';
import { CAREER_SCHEDULE } from '../../src/data/careerSchedule.ts';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { lifeMarkets } from '../../src/data/lifeMarkets.ts';
import { TIME } from '../../src/data/time.ts';
import { CAREER_HANDOVER_ACCEPTED, careerWindow } from '../../src/engine/careerStory.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { prepareChapterSettlement } from '../../src/engine/chapterSettlement.ts';
import type { GameTime } from '../../src/engine/clock.ts';
import type { LifeInput } from '../../src/engine/lifeVerification.ts';
import { sellForChapterTransition, sync } from '../../src/engine/player.ts';
import { applyLifeInput, checkClock, freshLife, validInput, type VerifiedLife } from '../src/verifiedLife.ts';

const working = openChapterMarket(lifeMarkets[3]!, HOLIDAYS).world;
const retired = openChapterMarket(lifeMarkets[4]!, HOLIDAYS).world;
const now = 1_000_000;

function world(run: VerifiedLife) { return run.chapter === 4 ? working : retired; }

function accountMorning(run: VerifiedLife, at: GameTime) {
  if (run.account.at.day < at.day) {
    run.account.at = { day: at.day, minute: TIME.wakeMinute - 1 };
    run.account.livingPaidThrough = world(run).calendar.epochDayOf(at.day) - 1;
  }
}

function replay(run: VerifiedLife, input: Exclude<LifeInput, { kind: 'start' }>) {
  const { at } = input;
  const minutes = (at.day - run.clock.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) + at.minute - run.clock.minute;
  const received = run.real + minutes * TIME.realMsPerGameMinuteAt1x / run.speed;
  checkClock(run, input, received);
  return applyLifeInput(run, input, world(run), received);
}

function settle(run: VerifiedLife, at: GameTime) {
  const estimate = prepareChapterSettlement(run.account, world(run), at, 0, sellForChapterTransition, true);
  if (!estimate.ok) throw new Error('Could not prepare settlement');
  return replay(run, { kind: 'settle', at, expectedCash: estimate.account.cash });
}

it('서버는 직장 선택 명령의 시각과 허용한 선택값만 받는다', () => {
  const at = { day: 240, minute: 17 * 60 };
  expect(validInput({ kind: 'career', at, choice: 'share' })).toBe(true);
  expect(validInput({ kind: 'career', at, choice: 'missed' })).toBe(false);
  expect(validInput({ kind: 'career', at, choice: 'share', cash: 0 })).toBe(false);
  expect(validInput({ kind: 'career', at, choice: 'share', minutes: 60 })).toBe(false);
  expect(validInput({ kind: 'career', at, choice: 'share', step: 'career-handover' })).toBe(false);
});

it.each(['demonstrate', 'share', 'missed-after-18', 'missed-by-skip', 'missed-by-settlement', 'no-booking'] as const)(
  '%s 경로가 서버에서 55세 20시 결산과 67세 생활비·연락 사실로 이어진다', path => {
    const run = applyLifeInput(freshLife(4), { kind: 'start', speed: 2 }, working, now);
    const deadline = chapterDeadline(working.calendar, run.account.startDay);
    const booking = { day: deadline.day - CAREER_SCHEDULE.offerDaysBeforeHandover, minute: TIME.preOpen };
    if (path !== 'no-booking') {
      accountMorning(run, booking);
      expect(() => replay(run, { kind: 'career', at: { ...booking, minute: booking.minute - 1 },
        choice: 'schedule-handover' })).toThrow();
      replay(run, { kind: 'career', at: booking, choice: 'schedule-handover' });
      expect(run.stories).toEqual([CAREER_HANDOVER_ACCEPTED]);
      expect(() => replay(run, { kind: 'career', at: booking, choice: 'schedule-handover' })).toThrow();
    }

    const morning = { ...deadline, minute: TIME.wakeMinute };
    accountMorning(run, morning);
    const choicesOpen = { ...deadline, minute: 17 * 60 };
    const choicesClose = { ...deadline, minute: 18 * 60 };
    const beforeHandover = { ...choicesOpen, minute: choicesOpen.minute - 0.1 };
    if (path === 'missed-by-skip') {
      replay(run, { kind: 'skip', at: morning });
      expect(run.account.at).toEqual(deadline);
    } else {
      replay(run, { kind: 'work', at: morning });
      expect(() => replay(run, { kind: 'career', at: beforeHandover, choice: 'share' })).toThrow();
      if (path === 'demonstrate' || path === 'share') {
        const at = path === 'share' ? { ...choicesClose, minute: choicesClose.minute - 0.5 } : choicesOpen;
        const to = { ...at, minute: at.minute + 60 };
        const expectedAccount = structuredClone(run.account);
        sync(expectedAccount, working, to);
        replay(run, { kind: 'career', at, choice: path });
        expect(run.clock).toEqual(to);
        expect(run.account).toEqual(expectedAccount);
        expect(() => replay(run, { kind: 'career', at: to, choice: path })).toThrow();
      } else if (path === 'missed-after-18') {
        expect(() => replay(run, { kind: 'career', at: choicesClose, choice: 'share' })).toThrow();
        replay(run, { kind: 'speed', at: choicesClose, speed: 3 });
        expect(run.stories).toContain('career-handover-missed');
      } else if (path === 'no-booking') {
        expect(() => replay(run, { kind: 'career', at: choicesOpen, choice: 'share' })).toThrow();
      }
    }
    expect(run.account.ledger.every(entry => entry.card !== 'career')).toBe(true);
    const next = settle(run, deadline);
    expect(next).toMatchObject({ chapter: 5, phase: 'ready', account: { retired: true } });
    const newDeadline = chapterDeadline(retired.calendar, next.account.startDay);
    applyLifeInput(next, { kind: 'start', speed: 2 }, retired, run.real + 1);

    const outcome = path.startsWith('missed') ? 'missed' : path;
    if (outcome === 'no-booking') {
      expect(next.stories).toEqual([]);
      const june = { day: retired.calendar.indexOf('2064-06-09'), minute: TIME.wakeMinute };
      accountMorning(next, june);
      expect(() => replay(next, { kind: 'career', at: june, choice: 'reply' })).toThrow();
      return;
    }
    expect(next.stories).toEqual([CAREER_HANDOVER_ACCEPTED, 'career-handover-' + outcome]);
    const window = careerWindow(67, next.account.startDay, newDeadline, next.stories, retired.calendar)!;
    expect(window).toMatchObject({ step: 'career-contact', outcome });
    accountMorning(next, window.from);
    const response = path === 'share' ? 'read' : 'reply';
    replay(next, { kind: 'career', at: window.from, choice: response });
    expect(next.account.at).toEqual(window.from);
    expect(next.stories.at(-1)).toBe('career-contact-' + response);
    expect(() => replay(next, { kind: 'career', at: window.from, choice: 'reply' })).toThrow();
    const payday = { day: retired.calendar.indexOf('2064-06-25'), minute: TIME.wakeMinute };
    expect(payday.day).toBeGreaterThan(window.from.day);
    accountMorning(next, payday);
    replay(next, { kind: 'work', at: payday });
    expect(next.account.ledger.some(entry => entry.kind === 'salary')).toBe(false);
  },
  20_000,
);
