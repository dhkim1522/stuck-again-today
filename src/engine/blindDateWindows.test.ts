import { describe, expect, it } from 'vitest';
import { RecordedWorld } from '../../server/src/lifeMarket.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { REUNION_DATING_FACTS, RUNNING_DATING_FACTS, RUNNING_ENDED } from '../data/romanceStoryCopy.ts';
import { RETURNED_AGAIN, RETURNED_JIAN } from '../data/stories/returned.ts';
import { lifeMarkets, seededLifeMarkets, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { shareholderDates } from '../data/shareholderStory.ts';
import { TIME } from '../data/time.ts';
import { Calendar, dateToEpochDay, weekday } from './calendar.ts';
import {
  blindDateMissedWindows, blindDateRelationship, blindDateWindows, resolveBlindDateChoice, retirementWalkOpenings,
  type BlindDateChoice, type BlindDateStep,
} from './blindDateWindows.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { chapterMarketCalendar, openChapterMarket } from './chapterMarket.ts';
import type { GameTime } from './clock.ts';
import { specialDaysOf } from './conditions.ts';
import type { EmploymentState, EmploymentTransition } from './employment.ts';
import { createEventSource } from './events.ts';
import { newAccount } from './player.ts';
import { raceWeekendWindow } from './weekendRace.ts';
import { World } from './world.ts';

function play(markets = lifeMarkets) {
  const ids: string[] = [];
  let chapter = 0;
  function dates() {
    const market = markets[chapter]!;
    const calendar = chapterMarketCalendar(market);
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
      expect(s.window('retirement-reflection')).toBeUndefined();
    }
    s.next();
    expect(s.dates().calendar.dateOf(s.window('closing')!.from.day)).toMatch(/^2064-11-/);
    if (route === 'ended') {
      expect(s.window('closing')!.options).toEqual(['alone', false]);
    }
    expect(s.window('closing')!.missed).toBe(route === 'ended' ? '카페가 문을 닫기 전에 들를 기회를 놓쳤다.'
      : '카페가 문을 닫기 전에 연락할 기회를 놓쳤다.');
    const closingCash = route === 'free' ? 9_000 : cash;
    if (route === 'free') {
      expect(s.decide('closing', 'together', closingCash)).toBeUndefined();
      expect(s.decide('closing', 'alone', closingCash)).toBeUndefined();
    }
    expect(s.choose('closing', ending as BlindDateChoice, closingCash)).toMatchObject({
      kind: 'choice', cost: 0, minutes: 0,
    });
    if (route === 'missed') {
      expect(s.window('closing-visit')).toBeUndefined();
      expect(s.ids).toContain('blind-date-tea-missed');
      expect(blindDateRelationship(s.ids)).toBe('occasional');
    } else {
      const visit = s.window('closing-visit')!;
      expect(s.dates().calendar.dateOf(visit.from.day)).toBe('2064-11-17');
      expect(s.decide('closing-visit', true, closingCash, { ...visit.from, minute: visit.from.minute - 1 })).toBeUndefined();
      expect(s.decide('closing-visit', true, closingCash, visit.until)).toBeUndefined();
      expect(blindDateMissedWindows([visit], visit.until)).toEqual([visit]);
      const activity = s.choose('closing-visit', true, closingCash);
      expect(activity).toMatchObject({ result: ending, kind: 'activity', minutes: 60 });
      expect(s.window('closing-visit')).toBeUndefined();
      spent += activity.cost;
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

  it('keeps dating invitations after a skipped April and still accepts a legacy solo visit', () => {
    const s = play();
    s.ids.push('blind-date-weekend-yes', 'blind-date-connection-occasional', 'blind-date-relationship-dating');
    s.next();
    s.next();
    expect(s.window('april')).toBeDefined();
    s.next();
    expect(s.ids).toContain('blind-date-april-missed');
    expect(s.window('retirement')?.options).toContain('walk');
    s.next();
    expect(s.window('closing')?.options).toEqual(['together', 'alone', 'walk', 'message', false]);
    s.choose('closing', 'alone', 12_000);
    expect(s.window('closing')).toBeUndefined();
    expect(s.choose('closing-visit', true, 12_000)).toMatchObject({ result: 'alone', kind: 'activity', cost: 12_000 });
    expect(blindDateRelationship(s.ids)).toBe('dating');
  });

  it.each([
    { decision: 'occasional', later: 'occasional', retirement: ['message', false], closing: ['alone', 'message', false] },
    { decision: 'end', later: 'ended', retirement: undefined, closing: ['alone', false] },
  ] as const)('honors the explicit April decision $decision over an earlier relationship', ({ decision, later, retirement, closing }) => {
    const s = play();
    s.ids.push('blind-date-weekend-yes', 'blind-date-relationship-dating');
    s.next();
    s.next();
    s.choose('april', decision);
    expect(s.window('housing')?.options).toEqual(['apart']);
    s.choose('housing', 'apart');
    s.next();
    expect(s.window('retirement')?.options).toEqual(retirement);
    if (decision === 'end') {
      expect(s.window('retirement-reflection')).toMatchObject({ options: [true], housingMemory: undefined });
      expect(s.decide('retirement-reflection', 'message')).toBeUndefined();
      expect(s.decide('retirement-reflection', 'walk')).toBeUndefined();
      expect(s.choose('retirement-reflection', true, -1)).toMatchObject({ cost: 0, minutes: 0, kind: 'choice' });
      expect(s.window('retirement-reflection')).toBeUndefined();
      expect(s.window('retirement-walk')).toBeUndefined();
    } else {
      expect(s.window('retirement')?.housingMemory).toBeUndefined();
    }
    s.next();
    expect(s.window('closing')?.options).toEqual(closing);
    expect(blindDateRelationship(s.ids)).toBe(later);
  });

  it.each(['quote', 'defer'] as const)('records a %s after looking at homes with no expense or housing commitment', choice => {
    const s = play();
    s.ids.push('blind-date-weekend-yes', 'blind-date-relationship-dating');
    s.next();
    s.next();
    s.choose('april', true);
    expect(s.window('housing-follow-up')).toBeUndefined();
    s.choose('housing', 'view', -1);
    const follow = s.window('housing-follow-up')!;
    expect(follow.options).toEqual(['quote', 'defer']);
    expect(s.decide('housing-follow-up', choice, -1, follow.until)).toBeUndefined();
    const decision = s.choose('housing-follow-up', choice, -1);
    expect(decision).toMatchObject({
      id: 'blind-date-housing-follow-up-' + choice, cost: 0, requiredCash: 0,
      minutes: 0, kind: 'choice', to: follow.from,
    });
    expect(s.window('housing-follow-up')).toBeUndefined();
    expect(s.ids).not.toContain('blind-date-housing-apart');
    s.next();
    expect(s.window('housing-follow-up')).toBeUndefined();
    expect(s.window('retirement')?.options).toContain('walk');
    expect(s.window('retirement')?.housingMemory).toBe(choice);
    expect(blindDateRelationship(s.ids)).toBe('dating');
  });

  it('life-v3 판만 「집을 알아본 뒤」 놓침 글이 각자 집 계약으로 이어진다(대본 9 나1)', () => {
    const s = play();
    s.ids.push('blind-date-weekend-yes', 'blind-date-relationship-dating');
    s.next();
    s.next();
    s.choose('april', true);
    s.choose('housing', 'view');
    expect(s.window('housing-follow-up')?.missed).toBe('함께 살 집에 대한 결정을 내리지 못했다.');
    const v3 = seededLifeMarketsV3('0123456789abcdef0123456789abcdef')[LIFE_AGES.indexOf(45)]!;
    const calendar = chapterMarketCalendar(v3);
    const start = calendar.indexOf(v3.entryDate);
    const follow = blindDateWindows(45, start, chapterDeadline(calendar, start), s.ids, calendar)
      .find(w => w.step === 'housing-follow-up');
    expect(follow?.missed).toBe('함께 살 집은 정하지 못했다. 계약은 각자 집으로 이어졌다.');
    expect(blindDateWindows(45, start, chapterDeadline(calendar, start), s.ids, calendar)
      .find(w => w.step === 'housing')).toBeUndefined();
  });

  it('does not recall a quote that the player only planned to look at', () => {
    const s = play();
    s.ids.push('blind-date-weekend-yes', 'blind-date-relationship-dating');
    s.next();
    s.next();
    s.choose('april', true);
    s.choose('housing', 'view');
    s.next();
    expect(s.ids).toContain('blind-date-housing-follow-up-missed');
    expect(s.window('retirement')?.housingMemory).toBeUndefined();
  });
});

const runSeed = (n: number) => n.toString(16).padStart(32, '0');

describe('blind date schedules in seeded games', () => {
  it('varies the weeks, skips some offers, and uses identical dates in the game and server worlds', () => {
    const offerDates = new Set<string | undefined>();
    const firstSaturdays = new Set<string>();
    const reunionDates = new Set<string | undefined>();
    const ids = ['blind-date-weekend-yes', 'blind-date-reconnect-walk', 'blind-date-reunion-walk'];
    for (let i = 0; i < 32; i++) {
      const [young, adult] = seededLifeMarkets(runSeed(i));
      for (const [market, age] of [[young!, 29], [adult!, 35]] as const) {
        const { world, entryDay } = openChapterMarket(market);
        const calendar = world.calendar;
        const serverCalendar = new RecordedWorld(market).calendar;
        const deadline = chapterDeadline(calendar, entryDay);
        const get = (calendar: Calendar, ids: string[]) => blindDateWindows(age, calendar.indexOf(market.entryDate),
          chapterDeadline(calendar, calendar.indexOf(market.entryDate)), ids, calendar);
        const facts = age === 29 ? [] : ['blind-date-weekend-yes'];
        const windows = get(calendar, facts);
        expect(get(serverCalendar, facts)).toEqual(windows);
        const offer = windows[0];
        (age === 29 ? offerDates : reunionDates).add(offer && calendar.dateOf(offer.from.day));
        if (!offer) {
          expect(blindDateMissedWindows(windows, deadline)).toEqual([]);
          continue;
        }
        const booked = age === 29 ? ['blind-date-offer-yes'] : ids;
        const following = get(calendar, booked);
        expect(get(serverCalendar, booked)).toEqual(following);
        if (age === 29) {
          const meeting = following.find(w => w.step === 'weekend')!;
          const saturday = dateToEpochDay(meeting.weekendDate!);
          const offerDay = calendar.epochDayOf(offer.from.day);
          expect(weekday(saturday)).toBe(6);
          expect(saturday - offerDay).toBe(6 - weekday(offerDay));
          firstSaturdays.add(meeting.weekendDate!);
        } else {
          const follow = following.find(w => w.step === 'reunion-follow-up')!;
          const end = calendar.epochDayOf(follow.until.day);
          const starts = calendar.epochDayOf(follow.from.day);
          expect(end - starts).toBeLessThanOrEqual(5 - weekday(starts));
          expect(calendar.dateOf(follow.until.day) < shareholderDates.announcement.date).toBe(true);
          expect(resolveBlindDateChoice(follow, 'weekend', follow.until, deadline, Infinity)).toBeUndefined();
        }
      }
    }
    expect(offerDates.has(undefined)).toBe(true);
    expect(firstSaturdays.size).toBe(4);
    expect(reunionDates.has(undefined)).toBe(true);
    expect(reunionDates.size).toBeGreaterThan(4);
  });

  it('reopens confirmed appointments on the same dates and carries actual meetings to later ages', () => {
    const s = play(seededLifeMarkets(runSeed(5)));
    s.choose('offer', 'first');
    const booked = s.window('weekend')!;
    expect(s.window('contact')).toBeUndefined();
    expect(s.choose('weekend', true)).toMatchObject({ date: '2026-01-17', cost: 18_000, to: booked.until });
    expect(s.window('contact')!.from.day).toBe(booked.until.day);
    s.choose('contact', 'tea');
    const tea = s.window('tea')!;
    expect(s.decide('tea', 'reschedule', Infinity, tea.until)).toBeUndefined();
    s.choose('tea', 'reschedule');
    const retry = s.window('tea')!;
    expect(retry.from.day).toBe(tea.from.day + 1);
    expect(retry.options).not.toContain('reschedule');
    expect(s.window('continue')).toBeUndefined();
    expect(s.choose('tea', true)).toMatchObject({ cost: 12_000, minutes: 60 });
    expect(s.window('continue')!.from.day).toBe(retry.from.day + 1);
    s.choose('continue', 'occasional');
    s.next();
    s.choose('reconnect', 'walk');
    const originalReunion = s.window('reunion')!;
    const reloaded = s.dates();
    expect(blindDateWindows(35, reloaded.start, reloaded.deadline, [...s.ids], reloaded.calendar)).toContainEqual(originalReunion);
    s.choose('reunion', 'reschedule');
    const newReunion = s.window('reunion')!;
    expect(newReunion.from.day).toBe(originalReunion.from.day + 1);
    expect(s.window('reunion-follow-up')).toBeUndefined();
    s.choose('reunion', 'walk');
    expect(s.window('reunion-follow-up')!.from.day).toBe(newReunion.from.day + 1);
    s.choose('reunion-follow-up', 'weekend');
    s.choose('reunion-weekend', 'reschedule');
    const walk = s.window('reunion-weekend')!;
    expect(s.window('relationship')).toBeUndefined();
    s.choose('reunion-weekend', 'walk');
    expect(s.window('relationship')!.from.day).toBe(walk.until.day);
    s.choose('relationship', 'dating');
    s.next();
    s.choose('april', true);
    s.choose('housing', 'apart');
    s.next();
    s.choose('retirement', 'walk');
    s.choose('retirement-walk', 'walk');
    s.next();
    expect(s.window('closing')?.options).toContain('together');
    expect(s.choose('closing', 'together').cost).toBe(0);
    expect(s.choose('closing-visit', true)).toMatchObject({ result: 'together', cost: 12_000 });
  });

  it.each(['declined', 'missed', 'ended', 'reunion-omitted'])('does not manufacture later meetings when %s', (path) => {
    const s = play(seededLifeMarkets(runSeed(path === 'reunion-omitted' ? 11 : 5)));
    s.choose('offer', path === 'declined' ? false : 'first');
    if (path === 'ended' || path === 'reunion-omitted') s.choose('weekend', true);
    if (path === 'ended') s.choose('contact', false);
    expect(s.window('tea')).toBeUndefined();
    s.next();
    expect(s.window('reconnect')).toBeUndefined();
    if (path === 'missed') expect(s.ids).toContain('blind-date-weekend-missed');
    s.next();
    expect(s.window('april')).toBeUndefined();
    s.next();
    expect(s.window('retirement')).toBeUndefined();
    s.next();
    expect(s.window('closing')?.options).toEqual(path === 'reunion-omitted' ? ['alone', 'message', false]
      : path === 'ended' ? ['alone', false] : undefined);
    expect(s.ids).not.toContain('blind-date-reconnect-missed');
  });

  it('holds the actual Saturday across a long weekend and lets the race use the same appointment', () => {
    const market = seededLifeMarkets(runSeed(5))[0]!;
    const holidays = [...HOLIDAYS, ...['2026-01-16', '2026-01-19', '2026-01-23', '2026-01-30', '2026-02-06']
      .map(date => ({ date, name: '검사용 휴장' }))];
    const calendar = new Calendar(market.startDate, holidays, market.seed);
    const world = new World({ seed: market.seed, calendar, events: createEventSource() });
    const account = newAccount(world, market.entryDate);
    account.lifeEventAge = 29;
    const deadline = chapterDeadline(calendar, account.startDay);
    const facts = ['blind-date-offer-yes'];
    const book = blindDateWindows(29, account.startDay, deadline, facts, calendar).find(w => w.step === 'weekend')!;
    expect(weekday(calendar.epochDayOf(book.from.day))).toBe(4);
    expect(dateToEpochDay(book.weekendDate!)).toBe(calendar.epochDayOf(book.from.day) + 2);
    expect(raceWeekendWindow(account, world, book.from, deadline, facts)).toEqual({ declined: 'blind-date-weekend-no', to: book.until });
    expect(raceWeekendWindow(account, world, book.from, deadline, [])).toBeUndefined();
    const contact = blindDateWindows(29, account.startDay, deadline, [...facts, 'blind-date-weekend-yes'], calendar)
      .find(w => w.step === 'contact')!;
    expect(contact.from).toEqual({ day: book.until.day, minute: TIME.preOpen });
    expect(calendar.epochDayOf(contact.until.day)).toBeGreaterThan(calendar.epochDayOf(contact.from.day));
  });
});

describe('55세 「같이 동네 한 바퀴」의 때(#50)', () => {
  const ids = ['blind-date-weekend-yes', 'blind-date-relationship-dating', 'blind-date-retirement-walk'];
  function chapter55(markets: ReturnType<typeof seededLifeMarkets>) {
    const market = markets[LIFE_AGES.indexOf(55)]!;
    const calendar = chapterMarketCalendar(market);
    const start = calendar.indexOf(market.entryDate);
    return { calendar, start, deadline: chapterDeadline(calendar, start) };
  }
  function walkOf(markets: ReturnType<typeof seededLifeMarkets>, history?: (walkDay: number) => EmploymentTransition[]) {
    const { calendar, start, deadline } = chapter55(markets);
    const plain = blindDateWindows(55, start, deadline, ids, calendar).find(w => w.step === 'retirement-walk')!;
    const account = history && Object.assign(newAccount(new World({ seed: markets[LIFE_AGES.indexOf(55)]!.seed, calendar, events: createEventSource() }), market55(markets)), {
      lifeEventAge: 55, startDay: start, at: { day: start, minute: TIME.wakeMinute },
      employment: { version: 1, history: history(plain.from.day), applications: [], completedTradingDays: 0 } satisfies EmploymentState,
    });
    const walk = blindDateWindows(55, start, deadline, ids, calendar, account).find(w => w.step === 'retirement-walk')!;
    const retirement = blindDateWindows(55, start, deadline, ids.slice(0, -1), calendar, account).find(w => w.step === 'retirement')!;
    return { walk, retirement, deadline, calendar, start };
  }
  const market55 = (markets: ReturnType<typeof seededLifeMarkets>) => markets[LIFE_AGES.indexOf(55)]!.entryDate;
  const left = (day: number, minute: number): EmploymentTransition =>
    ({ mode: 'unemployed', age: 55, at: { day, minute }, date: '' });

  it('새 판에서 회사에 다니는 판은 같은 날 저녁 19시에 열려 60분을 걸어도 결산 전에 끝난다', () => {
    const { walk, retirement, deadline } = walkOf(seededLifeMarketsV3(runSeed(3)), () => []);
    expect(walk.from.minute).toBe(19 * 60);
    expect(walk).toMatchObject({ evening: true });
    expect(retirement).toMatchObject({ evening: true });
    expect(walk.until).toEqual({ day: walk.from.day, minute: TIME.afterClose });
    expect(retirement.until).toEqual({ day: walk.from.day, minute: TIME.regularOpen });
    const decision = resolveBlindDateChoice(walk, 'walk', walk.from, deadline, 0)!;
    expect(decision).toMatchObject({ kind: 'activity', minutes: 60 });
    expect(decision.to).toEqual({ day: walk.from.day, minute: TIME.afterClose });
  });

  it('새 판에서 그날 아침 전에 회사를 떠난 판은 예전처럼 오전에 걷는다', () => {
    const { walk, retirement } = walkOf(seededLifeMarketsV3(runSeed(3)), day => [left(day - 1, TIME.afterClose)]);
    expect(walk.from.minute).toBe(TIME.regularOpen);
    expect(walk.until.minute).toBe(12 * 60);
    expect(walk.evening).toBeUndefined();
    expect(retirement.until).toEqual(walk.from);
  });

  it('산책하는 날 9시 뒤에 회사를 그만둬도 이미 정한 저녁 시각이 그대로다', () => {
    const { walk } = walkOf(seededLifeMarketsV3(runSeed(3)), day => [left(day, 19 * 60 + 10)]);
    expect(walk.from.minute).toBe(19 * 60);
    expect(walk.evening).toBe(true);
    const morning = walkOf(seededLifeMarketsV3(runSeed(3)), day => [left(day, TIME.regularOpen)]).walk;
    expect(morning.from.minute).toBe(19 * 60);
  });

  it('하루 미룬 날도 같은 시각에 걷는다', () => {
    const office = walkOf(seededLifeMarketsV3(runSeed(3)), () => []);
    const { calendar, start, deadline } = office;
    const retried = blindDateWindows(55, start, deadline, [...ids, 'blind-date-retirement-walk-reschedule'], calendar)
      .find(w => w.step === 'retirement-walk')!;
    expect(retried.from).toEqual({ day: office.walk.from.day + 1, minute: 19 * 60 });
  });

  it('생활 카드가 피하는 때에 두 시각을 모두 센다', () => {
    const { calendar, start, deadline } = chapter55(seededLifeMarketsV3(runSeed(3)));
    const walkDay = blindDateWindows(55, start, deadline, ids, calendar).find(w => w.step === 'retirement-walk')!.from.day;
    const openings = retirementWalkOpenings(55, start, deadline, calendar);
    for (const day of [walkDay, walkDay + 1]) {
      expect(openings).toContainEqual({ day, minute: TIME.regularOpen });
      expect(openings).toContainEqual({ day, minute: 19 * 60 });
    }
    expect(retirementWalkOpenings(55, start, deadline, chapter55(seededLifeMarkets(runSeed(3))).calendar)).toEqual([]);
  });

  it('기존 판은 그대로 평일 오전에 걷는다', () => {
    const { walk, retirement } = walkOf(seededLifeMarkets(runSeed(3)));
    expect(walk.from.minute).toBe(TIME.regularOpen);
    expect(walk.until.minute).toBe(12 * 60);
    expect(walk.evening).toBeUndefined();
    expect(retirement.until).toEqual(walk.from);
  });
});

describe('지안·해원과 사귀는 새 판은 옛 소개팅 상대 갈래를 열지 않는다(#321 20번)', () => {
  const v3 = seededLifeMarketsV3(runSeed(5));
  const v2 = seededLifeMarkets(runSeed(5));
  function at(age: 45 | 55 | 67, ids: readonly string[], markets = v3) {
    const market = markets[LIFE_AGES.indexOf(age)]!;
    const calendar = chapterMarketCalendar(market);
    const start = calendar.indexOf(market.entryDate);
    const deadline = chapterDeadline(calendar, start);
    const windows = blindDateWindows(age, start, deadline, ids, calendar);
    return { windows, deadline, step: (step: BlindDateStep) => windows.find(w => w.step === step) };
  }
  const met = ['blind-date-weekend-yes', 'blind-date-relationship-occasional'];
  const partners: [string, string[]][] = [
    ['지안(달리기)', [RUNNING_DATING_FACTS[0]]],
    ['지안(돌아온 사람)', [`${RETURNED_JIAN}jian`, RETURNED_AGAIN]],
    ['해원', [REUNION_DATING_FACTS[0]]],
  ];

  for (const [name, partner] of partners) {
    it(`${name}와 사귀면 45세 4월·55세 퇴직 소식·67세 연락을 열지 않는다`, () => {
      const ids = [...met, ...partner];
      const c45 = at(45, ids);
      expect(c45.step('april')).toBeUndefined();
      expect(c45.step('housing')?.options).toEqual(['apart']);
      const c55 = at(55, ids);
      expect(c55.step('retirement')).toBeUndefined();
      expect(c55.step('retirement-walk')).toBeUndefined();
      expect(at(67, ids).step('closing')?.options).toEqual(['alone', false]);
      for (const age of [45, 55, 67] as const) {
        const { windows, deadline } = at(age, ids);
        expect(blindDateMissedWindows(windows, deadline).map(w => w.step)).not.toContain('april');
        expect(blindDateMissedWindows(windows, deadline).map(w => w.step)).not.toContain('retirement');
      }
    });
  }

  it('이미 답한 기록이 있는 저장은 그 답으로 끝난 것으로 본다', () => {
    const base = [...met, RUNNING_DATING_FACTS[0]];
    // 연락을 보낸 67세 기록은 닫힌 갈래의 답이어도 끝난 것으로 잡혀 카드가 다시 열리지 않는다
    expect(at(67, [...base, 'blind-date-closing-message']).step('closing')).toBeUndefined();
    expect(at(67, [...base, 'blind-date-closing-alone']).step('closing')).toBeUndefined();
    expect(at(67, [...base, 'blind-date-closing-alone']).step('closing-visit')?.options).toEqual([true, 'reschedule', false]);
    // 45세 4월에 답했으면 그 뒤 집 이야기는 예전처럼 이어진다
    const april = [...base, 'blind-date-april-occasional'];
    expect(at(45, april).step('april')).toBeUndefined();
    expect(at(45, april).step('housing')?.options).toEqual(['apart']);
    expect(at(55, [...base, 'blind-date-retirement-message']).step('retirement')).toBeUndefined();
  });

  it('헤어진 뒤나 소개팅 상대와 사귀는 판, 예전 판은 그대로다', () => {
    const ended = [...met, RUNNING_DATING_FACTS[0], RUNNING_ENDED];
    expect(at(45, ended).step('april')?.options).toEqual(['occasional', 'end']);
    expect(at(67, ended).step('closing')?.options).toEqual(['alone', 'message', false]);
    const blind = ['blind-date-weekend-yes', 'blind-date-relationship-dating', RUNNING_DATING_FACTS[0]];
    expect(at(45, blind).step('april')?.options).toEqual([true, 'occasional', 'end']);
    const old = [...met, RUNNING_DATING_FACTS[0]];
    expect(at(45, old, v2).step('april')?.options).toEqual(['occasional', 'end']);
    expect(at(55, old, v2).step('retirement')).toBeDefined();
    expect(at(67, old, v2).step('closing')?.options).toEqual(['alone', 'message', false]);
  });
});
