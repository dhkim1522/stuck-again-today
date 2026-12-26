import { describe, expect, it } from 'vitest';
import { STOCKS } from '../data/stocks.ts';
import { MONEY } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import { Calendar } from './calendar.ts';
import { advance, compareTime, sleep, type GameTime } from './clock.ts';
import { createEventSource } from './events.ts';
import {
  applyEmploymentAction, carryEmployment, careerWorkplaceMatches, closingEmploymentSalary, employmentMode,
  employmentTenure, employmentView, investmentLivelihood, monthlySalary, paydaySalary,
  recordEmploymentAchievement, rememberCareerWorkplace, retireEmployment, type EmploymentAction,
} from './employment.ts';
import { loadAccount, newAccount, saveAccount, sync } from './player.ts';
import { World } from './world.ts';

function setup(seed = 'employment', age = 29, lifeMarketSeed?: string) {
  const world = new World({ calendar: new Calendar('2026-01-02', [], lifeMarketSeed), seed, stocks: [STOCKS[0]!], events: createEventSource() });
  const account = newAccount(world, '2026-01-02');
  account.lifeEventAge = age;
  account.lifeEventDays = world.calendar.indexOf('2026-12-31') + 1;
  const deadline = { day: account.lifeEventDays - 1, minute: TIME.afterClose };
  const at = (date: string, minute: number = TIME.wakeMinute) => ({ day: world.calendar.indexOf(date), minute });
  const apply = (time: GameTime, pick: EmploymentAction) => {
    sync(account, world, time);
    const resolved = applyEmploymentAction(account, world, time, deadline, pick);
    if (resolved) sync(account, world, resolved.to);
    return resolved;
  };
  return { world, account, deadline, at, apply };
}

describe('employment and payroll', () => {
  it('applies a Friday decision on Monday and pays only the employer days through payday', () => {
    const { world, account, at, apply } = setup();
    const friday = at('2026-01-16', TIME.afterClose);
    expect(apply(friday, { kind: 'resign' })).toBeDefined();
    expect(monthlySalary(account)).toBe(MONEY.salary);
    expect(apply(friday, { kind: 'investor' })).toBeUndefined();
    const restored = loadAccount(saveAccount(account));
    const monday = at('2026-01-19');
    sync(restored, world, monday);
    expect(employmentMode(restored)).toBe('unemployed');
    expect(restored.ledger.at(-1)).toMatchObject({ kind: 'living', amount: -75_000 });

    const payday = at('2026-01-23');
    expect(paydaySalary(restored, world.calendar, payday.day)).toBe(Math.round(MONEY.salary * 16 / 21));
    sync(restored, world, payday);
    sync(restored, world, payday);
    expect(restored.ledger.filter(item => item.kind === 'salary')).toHaveLength(1);
  });

  it('combines old salary days and one new salary day for a payday hire', () => {
    const { world, account, at, apply, deadline } = setup();
    const before = at('2026-01-22');
    sync(account, world, before);
    for (let n = 0; n < 5; n++) {
      recordEmploymentAchievement(account, world, before, deadline, 'audit', `revision-${n}`);
    }
    const scout = employmentView(account, world, before, deadline).events[0]!;
    expect(apply(before, { kind: 'accept', id: scout.id })).toBeDefined();
    const payday = sleep(before);
    const salary = scout.application.offerSalary!;
    expect(paydaySalary(account, world.calendar, payday.day)).toBe(Math.round((MONEY.salary * 20 + salary) / 21));
    sync(account, world, payday);
    expect(account.ledger.at(-1)).toMatchObject({ kind: 'salary', amount: Math.round((MONEY.salary * 20 + salary) / 21) });
    expect(monthlySalary(account)).toBe(salary);
  });

  it('settles only a final interval containing a real change and rejects a last-day transition', () => {
    const { world, account, at, apply, deadline } = setup();
    const early = at('2026-01-16');
    expect(apply(early, { kind: 'resign' })).toBeDefined();
    expect(closingEmploymentSalary(account, world.calendar, deadline.day)).toBe(0);
    const late = setup();
    expect(late.apply(late.at('2026-12-30'), { kind: 'resign' })).toBeDefined();
    const closing = closingEmploymentSalary(late.account, late.world.calendar, deadline.day);
    expect(closing).toBeGreaterThan(0);
    expect(closing).toBeLessThan(MONEY.salary);
    expect(late.apply({ ...deadline, minute: TIME.wakeMinute }, { kind: 'investor' })).toBeUndefined();
    sync(late.account, late.world, deadline);
    expect(late.account.ledger.at(-1)).toMatchObject({ ...deadline, kind: 'salary', amount: closing });
  });

  it('carries only time actually worked and the active investment period across markets', () => {
    const { world, account, at, apply, deadline } = setup();
    expect(apply(at('2026-01-15'), { kind: 'investor' })).toBeUndefined();
    expect(apply(at('2026-01-15'), { kind: 'resign' })).toBeDefined();
    expect(apply(at('2026-01-16'), { kind: 'investor' })).toBeDefined();
    sync(account, world, at('2026-01-19'));
    expect(investmentLivelihood(account)).toMatchObject({ date: '2026-01-19', livingExpenses: 25_000, realized: 0 });
    account.realized = 700;
    sync(account, world, deadline);
    const old = investmentLivelihood(account)!;
    const next = setup('later', 35);
    carryEmployment(account, next.account, next.world.calendar);
    expect(employmentMode(next.account)).toBe('investor');
    expect(employmentTenure(next.account)).toBe(2);
    expect(investmentLivelihood(next.account)).toEqual(old);
    next.account.realized = -100;
    expect(investmentLivelihood(next.account)?.realized).toBe(600);
    expect(paydaySalary(next.account, next.world.calendar, next.at('2026-01-23').day)).toBe(0);
  });

  it('records an actual retirement from a workplace and preserves nonworking status at 67', () => {
    const active = setup('active', 55);
    expect(retireEmployment(active.account, active.world.calendar, active.deadline)).toBe(true);
    expect(retireEmployment(active.account, active.world.calendar, active.deadline)).toBe(false);
    expect(employmentMode(active.account)).toBe('retired');
    const inactive = setup('inactive', 55);
    inactive.apply(inactive.at('2026-01-16'), { kind: 'resign' });
    sync(inactive.account, inactive.world, inactive.at('2026-01-19'));
    expect(retireEmployment(inactive.account, inactive.world.calendar, inactive.deadline)).toBe(false);
    const later = setup('later', 67);
    later.account.retired = true;
    carryEmployment(inactive.account, later.account, later.world.calendar);
    expect(employmentMode(later.account)).toBe('unemployed');
    expect(monthlySalary(later.account)).toBe(0);
  });
});

describe('direct hiring', () => {
  it('keeps parallel applications independent and only reveals the final offer after the interview result', () => {
    const { world, account, deadline, at, apply } = setup();
    const day = at('2026-01-05');
    const [first, second] = employmentView(account, world, day, deadline).openings;
    for (const opening of [first!, second!]) expect(apply(day, { kind: 'apply', id: opening.id })).toBeDefined();
    expect(apply(day, { kind: 'apply', id: first!.id })).toBeUndefined();
    expect(apply(day, { kind: 'interview', id: first!.id })).toBeUndefined();
    const meeting = sleep(day);
    expect(apply(meeting, { kind: 'interview', id: first!.id })?.to).toEqual(advance(meeting, 60));
    expect(apply(meeting, { kind: 'interview', id: second!.id })).toBeUndefined();
    const view = employmentView(account, world, account.at, deadline);
    expect(view.applications.find(item => item.id === first!.id)).toMatchObject({ status: 'waiting' });
    expect(view.applications.find(item => item.id === first!.id)?.offerSalary).toBeUndefined();
    expect(view.events.some(item => item.id === second!.id && item.kind === 'interview')).toBe(true);
    const later = { ...meeting, day: meeting.day + 4 };
    const result = employmentView(account, world, later, deadline).applications.find(item => item.id === first!.id)!;
    expect(['offered', 'rejected']).toContain(result.status);
    if (result.offerSalary !== undefined) {
      expect(result.offerSalary).toBeGreaterThanOrEqual(first!.minSalary);
      expect(result.offerSalary).toBeLessThanOrEqual(first!.maxSalary);
    }
  });

  it('expires a missed interview and refreshes postings with independent IDs', () => {
    const { world, account, deadline, at, apply } = setup();
    const day = at('2026-01-05');
    const opening = employmentView(account, world, day, deadline).openings[0]!;
    apply(day, { kind: 'apply', id: opening.id });
    const application = employmentView(account, world, day, deadline).applications[0]!;
    const evening = { ...application.deadline, minute: TIME.afterClose };
    expect(employmentView(account, world, evening, deadline).events[0]?.canChoose).toBe(true);
    const missed = sleep(evening);
    expect(employmentView(account, world, missed, deadline).applications[0]?.status).toBe('expired');
    expect(apply(missed, { kind: 'interview', id: opening.id })).toBeUndefined();
    const refreshed = { day: day.day + 20, minute: TIME.wakeMinute };
    const openings = employmentView(account, world, refreshed, deadline).openings;
    expect(openings.length).toBeGreaterThan(2);
    expect(openings.some(item => item.id === opening.id)).toBe(false);
  });
});

describe('new story runs (life-v3)', () => {
  const V3 = 'life-v3:employment-test';

  it.each([['예전 판', undefined, [1, 1, 1]], ['새 판', V3, [1, 2, 3]]] as const)(
    '%s: 같은 날 여러 곳에 지원하면 면접 연락 날짜는 %j거래일 뒤', (_, market, gaps) => {
      const { world, account, deadline, at, apply } = setup('employment', 29, market);
      const day = at('2026-01-05');
      const openings = employmentView(account, world, day, deadline).openings.slice(0, 3);
      expect(openings).toHaveLength(3);
      for (const opening of openings) expect(apply(day, { kind: 'apply', id: opening.id })).toBeDefined();
      const ready = employmentView(account, world, day, deadline).applications.map(item => item.readyAt);
      expect(ready.map(time => time.day - day.day)).toEqual(gaps);
      expect(ready.every(time => time.minute === TIME.wakeMinute)).toBe(true);
      // 연락이 오는 날마다 면접 연락 카드는 한 장씩이다
      if (market) {
        for (const [index, time] of ready.entries()) {
          const events = employmentView(account, world, time, deadline).events.filter(item => item.kind === 'interview' && compareTime(item.from, time) === 0);
          expect(events.map(item => item.id)).toEqual([openings[index]!.id]);
        }
      }
    });

  it('새 판: 다음 날 연락이 이미 잡혀 있으면 다음 날 지원한 곳도 그다음 거래일로 민다', () => {
    const { world, account, deadline, at, apply } = setup('employment', 29, V3);
    const day = at('2026-01-05');
    const [first, second] = employmentView(account, world, day, deadline).openings;
    apply(day, { kind: 'apply', id: first!.id });
    apply(day, { kind: 'apply', id: second!.id });
    const next = { day: day.day + 1, minute: TIME.afterClose };
    const third = employmentView(account, world, next, deadline).openings[0]!;
    expect(apply(next, { kind: 'apply', id: third.id })).toBeDefined();
    const ready = employmentView(account, world, next, deadline).applications.map(item => item.readyAt.day - day.day);
    expect(ready).toEqual([1, 2, 3]);
  });

  it('새 판: 면접 연락을 더 잡을 날이 장 안에 남지 않으면 공고를 보이지 않는다', () => {
    const { world, account, deadline, apply } = setup('employment', 29, V3);
    // 공고는 장 마감 6거래일 전까지 보이고, 면접 연락은 마감 5거래일 전까지만 잡는다. 이날은 연락할 날이 둘뿐이다
    const day = { day: deadline.day - 7, minute: TIME.afterClose };
    let openings = employmentView(account, world, day, deadline).openings;
    let applied = 0;
    while (openings.length) {
      expect(apply(day, { kind: 'apply', id: openings[0]!.id })).toBeDefined();
      applied++;
      openings = employmentView(account, world, day, deadline).openings;
    }
    const ready = employmentView(account, world, day, deadline).applications.map(item => item.readyAt.day);
    expect(applied).toBe(2);
    expect(ready).toEqual([deadline.day - 6, deadline.day - 5]);
    for (const application of employmentView(account, world, day, deadline).applications) {
      expect(compareTime(application.readyAt, application.deadline)).toBeLessThan(0);
    }
  });

  it.each([['예전 판', undefined], ['새 판', V3]] as const)('%s: 한 제안을 수락하면 남은 지원은 새 판에서만 거둔다', (_, market) => {
    const { world, account, deadline, at, apply } = setup('employment', 29, market);
    const day = at('2026-01-20');
    const [first, second] = employmentView(account, world, day, deadline).openings;
    apply(day, { kind: 'apply', id: first!.id });
    apply(day, { kind: 'apply', id: second!.id });
    for (let n = 0; n < 5; n++) recordEmploymentAchievement(account, world, day, deadline, 'audit', `audit-${n}`);
    const scout = employmentView(account, world, day, deadline).events.find(item => item.kind === 'scout')!;
    expect(apply(day, { kind: 'accept', id: scout.id })).toBeDefined();
    const statuses = employmentView(account, world, day, deadline).applications
      .filter(item => item.id !== scout.id).map(item => item.status);
    expect(statuses).toEqual(market ? ['withdrawn', 'withdrawn'] : ['applied', 'applied']);
    if (market) {
      expect(employmentView(account, world, at('2026-01-23'), deadline).events).toEqual([]);
      expect(account.employment!.applications.find(item => item.id === first!.id)?.decidedDate).toBe('2026-01-20');
    }
  });
});

describe('career achievements', () => {
  it('issues each threshold once with a qualifying fixed offer across a saved life', () => {
    const first = setup();
    const day = first.at('2026-01-20');
    for (let n = 0; n < 5; n++) {
      recordEmploymentAchievement(first.account, first.world, day, first.deadline, 'audit', `audit-${n}`);
      recordEmploymentAchievement(first.account, first.world, day, first.deadline, 'audit', `audit-${n}`);
    }
    let view = employmentView(first.account, first.world, day, first.deadline);
    expect(view.events.map(event => event.kind)).toEqual(['scout']);
    const initial = view.events[0]!.application;
    expect(initial.offerSalary).toBeGreaterThan(MONEY.salary);
    expect(first.apply(day, { kind: 'decline', id: initial.id })).toBeDefined();
    const second = setup('second', 35);
    carryEmployment(loadAccount(saveAccount(first.account)), second.account, second.world.calendar);
    for (let n = 0; n < 10; n++) {
      recordEmploymentAchievement(second.account, second.world, day, second.deadline, 'collaboration', `team-${n}`);
    }
    view = employmentView(second.account, second.world, day, second.deadline);
    expect(view.applications.map(item => item.status)).toEqual(['declined', 'offered']);
    const offer = view.events[0]!.application;
    rememberCareerWorkplace(second.account, 'before-switch');
    expect(second.apply(day, { kind: 'accept', id: offer.id })).toBeDefined();
    expect(second.apply(day, { kind: 'accept', id: offer.id })).toBeUndefined();
    expect(monthlySalary(second.account)).toBe(MONEY.salary);
    sync(second.account, second.world, sleep(day));
    expect(monthlySalary(second.account)).toBe(offer.offerSalary);
    expect(careerWorkplaceMatches(second.account, 'before-switch')).toBe(false);
    rememberCareerWorkplace(second.account, 'after-switch');
    expect(careerWorkplaceMatches(second.account, 'after-switch')).toBe(true);
    const third = setup('third', 45);
    carryEmployment(second.account, third.account, third.world.calendar);
    for (let n = 0; n < 20; n++) {
      recordEmploymentAchievement(third.account, third.world, day, third.deadline, 'improvement', `review-${n}`);
    }
    const reports = employmentView(third.account, third.world, day, third.deadline);
    expect(reports.applications).toHaveLength(3);
    expect(reports.events[0]?.application).toMatchObject({ source: 'scout', contribution: 'improvement' });
    expect(reports.events[0]?.application.offerSalary).toBeGreaterThan(offer.offerSalary!);
  });

  it('carries a final-day outreach to the next working age and never issues a day-55 closing offer', () => {
    const first = setup();
    const endMorning = { ...first.deadline, minute: TIME.wakeMinute };
    for (let n = 0; n < 5; n++) {
      recordEmploymentAchievement(first.account, first.world, endMorning, first.deadline, 'audit', `audit-${n}`);
    }
    expect(employmentView(first.account, first.world, endMorning, first.deadline).events).toEqual([]);
    const later = setup('later', 35);
    carryEmployment(first.account, later.account, later.world.calendar);
    expect(employmentView(later.account, later.world, later.at('2026-01-02'), later.deadline).events[0])
      .toMatchObject({ kind: 'scout', canChoose: true, application: { contribution: 'audit' } });

    const final = setup('final', 55);
    for (let n = 0; n < 5; n++) {
      recordEmploymentAchievement(final.account, final.world, endMorning, final.deadline, 'audit', `audit-${n}`);
    }
    expect(final.account.employment).toBeUndefined();
  });

  it('counts completed overtime and weekend work once, advancing to the following morning', () => {
    const { world, account, deadline, at, apply } = setup();
    const before = at('2026-01-09', TIME.afterClose);
    const overtime = advance(before, 60);
    expect(apply(before, { kind: 'overtime' })).toEqual({ to: overtime, selectedWeekend: false });
    expect(apply(overtime, { kind: 'overtime' })).toBeUndefined();
    expect(applyEmploymentAction(account, world, overtime, deadline, { kind: 'weekendWork' },
      { weekendSelected: true })).toBeUndefined();
    expect(apply(overtime, { kind: 'weekendWork' })).toEqual({ to: sleep(before), selectedWeekend: true });
    expect(apply(overtime, { kind: 'weekendWork' })).toBeUndefined();
    expect(Object.values(account.achievements!)[0]?.points).toBe(15);
  });
});
