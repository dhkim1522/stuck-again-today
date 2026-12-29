import { describe, expect, it } from 'vitest';
import { TIME } from '../../src/data/time.ts';
import { Calendar } from '../../src/engine/calendar.ts';
import { advance, sleep, type GameTime } from '../../src/engine/clock.ts';
import { employmentMode, employmentView, monthlySalary } from '../../src/engine/employment.ts';
import { createEventSource } from '../../src/engine/events.ts';
import type { LifeInput } from '../../src/engine/lifeVerification.ts';
import { newAccount, sync } from '../../src/engine/player.ts';
import { World } from '../../src/engine/world.ts';
import { applyLifeInput, checkClock, validInput, verifiedLifeDeadline, type VerifiedLife } from '../src/verifiedLife.ts';

function setup() {
  const calendar = new Calendar('2026-01-02', []);
  const world = new World({ calendar, seed: 'verified-employment', stocks: [], events: createEventSource() });
  const account = newAccount(world, '2026-01-02');
  account.lifeEventAge = 29;
  account.lifeEventDays = 120;
  const start = { day: account.startDay, minute: TIME.wakeMinute };
  const run: VerifiedLife = { chapter: 1, phase: 'ready', account, stories: [], clock: start, real: 1_000, speed: 1 };
  const deadline = verifiedLifeDeadline(run);
  const now = 1_000;
  applyLifeInput(run, { kind: 'start', speed: 1 }, world, now);
  function replay(input: Exclude<LifeInput, { kind: 'start' }>, target = run) {
    const elapsed = (input.at.day - target.clock.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) +
      input.at.minute - target.clock.minute;
    const arrived = target.real + elapsed * TIME.realMsPerGameMinuteAt1x;
    checkClock(target, input, arrived);
    return applyLifeInput(target, input, world, arrived);
  }
  const at = (date: string, minute: number = TIME.wakeMinute): GameTime => ({ day: calendar.indexOf(date), minute });
  return { run, world, deadline, at, replay };
}

describe('server-owned hiring and employment', () => {
  it('accepts action data only and computes destinations and results from verified state', () => {
    const { run, deadline, at, world, replay } = setup();
    const from = at('2026-01-05');
    const view = employmentView(run.account, world, from, deadline);
    const opening = view.openings[0]!;
    const input = { kind: 'employment', at: from, action: { kind: 'apply', id: opening.id } } as const;
    expect(validInput(input)).toBe(true);
    expect(validInput({ ...input, to: sleep(from) })).toBe(false);
    for (const extra of [{ points: 100 }, { offerSalary: 999_999 }, { admitted: true }, { minutes: 0 }]) {
      expect(validInput({ ...input, action: { ...input.action, ...extra } })).toBe(false);
    }
    expect(() => replay({ ...input, action: { kind: 'accept', id: 'scout:invented' } })).toThrow();
    replay(input);
    expect(() => replay(input)).toThrow();
    const appointment = sleep(from);
    const interview = { ...input, at: appointment, action: { kind: 'interview', id: opening.id } } as const;
    const restored = JSON.parse(JSON.stringify(run)) as VerifiedLife;
    replay(interview, restored);
    expect(restored.clock).toEqual(advance(appointment, 60));
    expect(() => replay(interview, restored)).toThrow();
    expect(monthlySalary(restored.account)).toBe(monthlySalary(run.account));
    const future = { day: appointment.day + 4, minute: TIME.wakeMinute };
    const result = employmentView(restored.account, world, future, deadline).applications[0]!;
    if (result.status === 'offered') {
      replay({ ...input, at: future, action: { kind: 'accept', id: opening.id } }, restored);
      expect(restored.account.employment?.pending).toMatchObject({ mode: 'employed', at: sleep(future) });
      expect(monthlySalary(restored.account)).toBe(monthlySalary(run.account));
      replay({ kind: 'speed', at: sleep(future), speed: 1 }, restored);
      expect(monthlySalary(restored.account)).toBe(result.offerSalary);
    } else {
      expect(result.status).toBe('rejected');
      expect(() => replay({ ...input, at: future, action: { kind: 'accept', id: opening.id } }, restored)).toThrow();
      expect(restored.account.employment?.pending).toBeUndefined();
    }
  });

  it('does not pay fabricated overtime or permit a second weekend choice', () => {
    const { run, at, replay } = setup();
    const firstDay = at('2026-01-02', TIME.afterClose);
    expect(() => replay({ kind: 'employment', at: firstDay, action: { kind: 'overtime' } })).toThrow();
    const friday = at('2026-01-09', TIME.afterClose);
    expect(() => replay({ kind: 'employment', at: friday, action: { kind: 'investor' } })).toThrow();
    replay({ kind: 'employment', at: friday, action: { kind: 'overtime' } });
    const after = advance(friday, 60);
    expect(run.clock).toEqual(after);
    expect(() => replay({ kind: 'employment', at: after, action: { kind: 'overtime' } })).toThrow();
    replay({ kind: 'employment', at: after, action: { kind: 'weekendWork' } });
    expect(run.clock).toEqual(sleep(friday));
    expect(() => replay({ kind: 'race', at: after, choice: { horse: null, stake: 0 } })).toThrow();
    expect(Object.values(run.account.achievements!)[0]?.points).toBe(15);
    expect(run.account.employment?.applications).toEqual([]);
  });

  it('settles the day at 20:00 before overtime can start, so the line fact overtimeToday is false at settlement (#50)', () => {
    const { run, at, replay } = setup();
    const friday = at('2026-01-09', TIME.afterClose);
    replay({ kind: 'employment', at: friday, action: { kind: 'overtime' } });
    const settled = run.account.days.at(-1)!;
    expect(settled.day).toBe(friday.day);
    expect(run.account.employment?.overtimeDay).toBe(friday.day);
    // 결산(closeDay)은 야근을 고르기 전 20:00에 이미 끝났다. 야근 뒤에도 그날의 결산과 한 줄은 그대로다
    expect(run.account.days.filter(d => d.day === friday.day)).toEqual([settled]);
  });

  it.each(['unemployed', 'investor'] as const)('starts the day while %s without recording company work', mode => {
    const { run, world, at, replay } = setup();
    replay({ kind: 'employment', at: at('2026-01-08', TIME.afterClose), action: { kind: 'overtime' } });
    replay({ kind: 'employment', at: run.clock, action: { kind: 'resign' } });
    expect(employmentMode(run.account)).toBe('employed');

    const friday = at('2026-01-09');
    if (mode === 'investor') {
      replay({ kind: 'employment', at: friday, action: { kind: 'investor' } });
      expect(employmentMode(run.account)).toBe('unemployed');
    }

    const morning = mode === 'unemployed' ? friday : sleep(friday);
    const opens = { ...morning, minute: TIME.preOpen };
    const input = { kind: 'work', at: morning } as const;
    expect(validInput(input)).toBe(true);
    expect(validInput({ ...input, action: { kind: 'overtime' } })).toBe(false);

    const restored = JSON.parse(JSON.stringify(run)) as VerifiedLife;
    const expected = structuredClone(restored.account);
    const history = [...expected.employment!.history, expected.employment!.pending];
    sync(expected, world, morning);
    sync(expected, world, opens);
    replay(input, restored);
    expect(restored.clock).toEqual(opens);
    expect(restored.account).toEqual(expected);
    expect(employmentMode(restored.account)).toBe(mode);
    expect(restored.account.employment?.history).toEqual(history);
    expect(restored.account.employment?.pending).toBeUndefined();
    expect(monthlySalary(restored.account)).toBe(0);
    expect(restored.account.achievements).toEqual(run.account.achievements);
    expect(restored.stories).toEqual(run.stories);
    expect(() => replay(input, restored)).toThrow();
    expect(() => replay({ ...input, at: opens }, restored)).toThrow();
    expect(restored.account).toEqual(expected);

    const afterClose = at('2026-01-16', TIME.afterClose);
    for (const kind of ['overtime', 'weekendWork'] as const) {
      const attempt = structuredClone(restored);
      expect(() => replay({ kind: 'employment', at: afterClose, action: { kind } }, attempt)).toThrow();
      expect(attempt.account.achievements).toEqual(run.account.achievements);
    }
  });
});
