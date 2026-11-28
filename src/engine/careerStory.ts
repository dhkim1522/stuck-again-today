import { CAREER_SCHEDULE } from '../data/careerSchedule.ts';
import { TIME } from '../data/time.ts';
import type { Calendar } from './calendar.ts';
import { advance, compareTime, playerStart, type GameTime } from './clock.ts';

export const CAREER_STORY_ID = 'career';
export const CAREER_PERSON_ID = 'career-coworker';
export const CAREER_HANDOVER_ACCEPTED = 'career-handover-accepted';
const RESULT_IDS = {
  demonstrate: 'career-handover-demonstrate',
  share: 'career-handover-share',
  missed: 'career-handover-missed',
} as const;
const CONTACT_IDS = {
  reply: 'career-contact-reply',
  read: 'career-contact-read',
} as const;

export type CareerOutcome = keyof typeof RESULT_IDS;
export type CareerContactChoice = keyof typeof CONTACT_IDS;
export type CareerChoice = 'schedule-handover' | Exclude<CareerOutcome, 'missed'> | CareerContactChoice;
export type CareerStep = 'career-offer' | 'career-handover' | 'career-contact';

interface Window {
  from: GameTime;
  until: GameTime;
}
export type CareerWindow = Window & (
  | { step: 'career-offer' | 'career-handover' }
  | { step: 'career-contact'; outcome: CareerOutcome }
);

export function careerOutcome(ids: readonly string[]): CareerOutcome | undefined {
  return (Object.keys(RESULT_IDS) as CareerOutcome[]).find(outcome => ids.includes(RESULT_IDS[outcome]));
}

export function careerContactChoice(id: string): CareerContactChoice | undefined {
  if (id === CONTACT_IDS.reply) return 'reply';
  if (id === CONTACT_IDS.read) return 'read';
}

const contactDates = new WeakMap<Calendar, Map<number, Window>>();

function contactWindow(calendar: Calendar, start: number) {
  let dates = contactDates.get(calendar);
  if (!dates) {
    dates = new Map();
    contactDates.set(calendar, dates);
  }
  const stored = dates.get(start);
  if (stored) return stored;
  const year = calendar.dateOf(start).slice(0, 4);
  const window = {
    from: playerStart(calendar, `${year}-${CAREER_SCHEDULE.contactFrom}`),
    until: playerStart(calendar, `${year}-${CAREER_SCHEDULE.contactUntil}`),
  };
  dates.set(start, window);
  return window;
}

export function careerWindow(
  age: number, start: number, deadline: GameTime, ids: readonly string[], calendar: Calendar,
): CareerWindow | undefined {
  if (age === 55) {
    if (careerOutcome(ids)) return;
    const day = deadline.day;
    if (ids.includes(CAREER_HANDOVER_ACCEPTED)) {
      const from = { day, minute: CAREER_SCHEDULE.handoverMinute };
      const until = advance(from, CAREER_SCHEDULE.handoverMinutes);
      return { step: 'career-handover', from, until };
    }
    const from = { day: Math.max(start, day - CAREER_SCHEDULE.offerDaysBeforeHandover), minute: TIME.preOpen };
    const until = { day, minute: TIME.wakeMinute };
    if (compareTime(from, until) < 0) return { step: 'career-offer', from, until };
    return;
  }

  if (age === 67 && !ids.some(careerContactChoice)) {
    const outcome = careerOutcome(ids);
    if (!outcome) return;
    const window = contactWindow(calendar, start);
    if (window.from.day >= start && compareTime(window.until, deadline) <= 0) {
      return { step: 'career-contact', outcome, ...window };
    }
  }
}

export function isCareerChoice(choice: unknown): choice is CareerChoice {
  return choice === 'schedule-handover' || choice === 'demonstrate' || choice === 'share' ||
    choice === 'reply' || choice === 'read';
}

export function resolveCareerChoice(
  window: CareerWindow, choice: CareerChoice, at: GameTime, deadline: GameTime,
): { id: string; kind: 'choice' | 'activity'; to: GameTime; minutes: number } | undefined {
  if (compareTime(at, window.from) < 0 || compareTime(at, window.until) >= 0 || compareTime(at, deadline) >= 0) return;
  if (window.step === 'career-offer' && choice === 'schedule-handover') {
    return { id: CAREER_HANDOVER_ACCEPTED, kind: 'choice', to: at, minutes: 0 };
  }
  if (window.step === 'career-handover' && (choice === 'demonstrate' || choice === 'share')) {
    const minutes = CAREER_SCHEDULE.handoverMinutes;
    const to = advance(at, minutes);
    if (compareTime(to, deadline) < 0) return { id: RESULT_IDS[choice], kind: 'activity', to, minutes };
  }
  if (window.step === 'career-contact' && (choice === 'reply' || choice === 'read')) {
    return { id: CONTACT_IDS[choice], kind: 'choice', to: at, minutes: 0 };
  }
}

export function missedCareerHandover(window: CareerWindow | undefined, at: GameTime) {
  if (window?.step === 'career-handover' && compareTime(at, window.until) >= 0) {
    return { id: RESULT_IDS.missed, at: window.until };
  }
}
