import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { Calendar } from './calendar.ts';
import {
  blindDateMissedWindows, blindDateRelationship, blindDateWindows, resolveBlindDateChoice,
  type BlindDateChoice, type BlindDateStep,
} from './blindDateWindows.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import type { GameTime } from './clock.ts';
import { specialDaysOf } from './conditions.ts';

function play() {
  const ids: string[] = [];
  let chapter = 0;
  function dates() {
    const market = lifeMarkets[chapter]!;
    const calendar = new Calendar(market.startDate, HOLIDAYS);
    const start = calendar.indexOf(market.entryDate);
    return { calendar, start, deadline: chapterDeadline(calendar, start) };
  }
  function windows() {
    const { calendar, start, deadline } = dates();
    return blindDateWindows(LIFE_AGES[chapter]!, start, deadline, ids, calendar);
  }
  const window = (step: BlindDateStep) => windows().find(w => w.step === step);
  function decide(step: BlindDateStep, choice: BlindDateChoice, cash = Infinity, at?: GameTime) {
    const found = window(step);
    if (!found) return;
    return resolveBlindDateChoice(found, choice, at ?? found.from, dates().deadline, cash);
  }
  return {
    ids, dates, window, decide,
    choose(step: BlindDateStep, choice: BlindDateChoice, cash = Infinity, at?: GameTime) {
      const decision = decide(step, choice, cash, at);
      if (!decision) throw new Error(`Expected ${step} to accept ${choice}`);
      ids.push(decision.id);
      return decision;
    },
    next() {
      ids.push(...blindDateMissedWindows(windows(), dates().deadline).map(w => `blind-date-${w.step}-missed`));
      chapter++;
    },
  };
}

function firstMeeting(s: ReturnType<typeof play>) {
  expect(s.decide('offer', 'first', 17_999)).toBeUndefined();
  expect(s.choose('offer', 'first', 18_000)).toMatchObject({ cost: 0, requiredCash: 18_000 });
  const meeting = s.choose('weekend', true, 18_000);
  expect(meeting).toMatchObject({ date: '2026-01-17', cost: 18_000, minutes: 120, weekend: true, kind: 'activity' });
  return meeting.cost;
}

describe('blind date over the five chapters', () => {
  it.each([
    { route: 'paid', cost: 54_000, ending: 'together' },
    { route: 'ended', cost: 30_000, ending: 'alone' },
    { route: 'missed', cost: 30_000, ending: 'message' },
    { route: 'free', cost: 18_000, ending: 'walk' },
  ])('plays the $route path from the first meeting to the cafe closing', ({ route, cost, ending }) => {
    const s = play();
    const cash = route === 'free' ? -1 : Infinity;
    const dating = route === 'paid' || route === 'free';
    let spent = firstMeeting(s);
    s.choose('contact', route !== 'ended');
    if (dating) {
      spent += s.choose('tea', route === 'paid' ? true : 'walk', cash).cost;
      if (route === 'paid') {
        s.choose('continue', 'weekend');
        expect(s.choose('weekend-walk', 'walk')).toMatchObject({ date: '2026-01-24', cost: 0, minutes: 60, weekend: true });
        s.choose('connection', 'occasional');
      } else {
        s.choose('continue', 'occasional', cash);
      }
    }
    s.next();
    if (route === 'ended') {
      expect(s.window('reconnect')).toBeUndefined();
    } else {
      s.choose('reconnect', true);
      spent += s.choose('reunion', route === 'free' ? 'walk' : true, cash).cost;
      expect(s.window('relationship')).toBeUndefined();
      s.choose('reunion-follow-up', dating ? 'weekend' : 'occasional');
      if (dating) {
        s.choose('reunion-weekend', 'walk', cash);
        s.choose('relationship', 'dating', cash);
      }
    }
    s.next();
    const { calendar } = s.dates();
    if (route === 'ended') expect(s.window('april')).toBeUndefined();
    else expect(calendar.dateOf(s.window('april')!.from.day)).toMatch(/^2042-04-/);
    if (dating) s.choose('april', true, cash);
    else if (route === 'missed') s.choose('april', 'occasional');
    expect(s.choose('housing', 'apart', cash)).toMatchObject({ kind: 'choice', cost: 0 });
    s.next();
    if (dating) {
      const retirement = s.window('retirement')!;
      const { calendar, start, deadline } = s.dates();
      expect(specialDaysOf(calendar, retirement.from.day, start)).toContain('payday');
      for (let day = retirement.from.day + 1; day <= deadline.day; day++) {
        expect(specialDaysOf(calendar, day, start)).not.toContain('payday');
      }
      expect(s.choose('retirement', 'walk', cash)).toMatchObject({ kind: 'choice', minutes: 0 });
      expect(s.choose('retirement-walk', 'walk', cash)).toMatchObject({ kind: 'activity', minutes: 60, cost: 0 });
    } else if (route === 'missed') {
      s.choose('retirement', 'message');
      expect(s.window('retirement-walk')).toBeUndefined();
    } else {
      expect(s.window('retirement')).toBeUndefined();
    }
    s.next();
    expect(s.dates().calendar.dateOf(s.window('closing')!.from.day)).toMatch(/^2064-11-/);
    if (route === 'ended') {
      expect(s.window('closing')!.options).toEqual(['alone', false]);
    }
    s.choose('closing', ending as BlindDateChoice, cash);
    if (route === 'missed') {
      expect(s.window('closing-visit')).toBeUndefined();
      expect(s.ids).toContain('blind-date-tea-missed');
      expect(blindDateRelationship(s.ids, 67)).toBe('occasional');
    } else {
      const visit = s.choose('closing-visit', true, cash);
      expect(visit).toMatchObject({ result: ending, kind: 'activity', minutes: 60 });
      spent += visit.cost;
    }
    expect(spent).toBe(cost);
  });

  it('keeps legacy agreements and story timing valid without manufacturing a later appointment', () => {
    const s = play();
    firstMeeting(s);
    s.choose('contact', true);
    s.choose('tea', true);
    const late = { day: s.dates().start + 30, minute: TIME.preOpen };
    expect(s.decide('continue', 'weekend', Infinity, late)).toBeUndefined();
    expect(s.choose('continue', true, Infinity, late).id).toBe('blind-date-continue-yes');
    expect(s.window('weekend-walk')).toBeUndefined();
    s.next();
    expect(s.window('reconnect')).toBeDefined();
    expect(s.ids).not.toContain('blind-date-weekend-walk-missed');
  });

  it('rebooks in the active window once, then prices the actual activity again', () => {
    const s = play();
    firstMeeting(s);
    expect(s.decide('contact', 'tea', 11_999)).toBeUndefined();
    expect(s.choose('contact', 'tea', 12_000)).toMatchObject({ cost: 0, requiredCash: 12_000 });
    const original = s.window('tea')!;
    expect(s.decide('tea', 'reschedule', 0, original.until)).toBeUndefined();
    expect(s.choose('tea', 'reschedule', -8_000)).toMatchObject({ cost: 0, minutes: 0 });
    expect(s.window('tea')!.from).toEqual({ ...original.from, day: original.from.day + 1 });
    expect(s.decide('tea', 'reschedule')).toBeUndefined();
    expect(s.decide('tea', true, 11_999)).toBeUndefined();
    expect(s.choose('tea', 'walk', -1)).toMatchObject({ cost: 0, kind: 'activity', minutes: 60 });
    expect(s.decide('tea', 'walk')).toBeUndefined();
  });

  it('uses actual Saturday dates across a Friday holiday', () => {
    const s = play();
    const { start } = s.dates();
    const calendar = new Calendar(lifeMarkets[0]!.startDate, [...HOLIDAYS, { date: '2026-01-23', name: '휴장' }]);
    const deadline = chapterDeadline(calendar, start);
    const window = blindDateWindows(29, start, deadline, ['blind-date-tea-yes', 'blind-date-continue-weekend'], calendar)
      .find(w => w.step === 'weekend-walk');
    expect(window?.weekendDate).toBe('2026-01-24');
    expect(calendar.dateOf(window!.from.day)).toBe('2026-01-22');
    expect(calendar.dateOf(window!.until.day)).toBe('2026-01-26');
  });

  it('keeps a past dating decision without opening a current dating invitation after a skipped April', () => {
    const s = play();
    s.ids.push('blind-date-weekend-yes', 'blind-date-relationship-dating');
    s.next();
    s.next();
    expect(s.window('april')).toBeDefined();
    s.next();
    expect(s.window('retirement')).toBeUndefined();
    s.next();
    expect(s.window('closing')!.options).not.toContain('together');
    expect(s.ids).toContain('blind-date-relationship-dating');
  });
});
