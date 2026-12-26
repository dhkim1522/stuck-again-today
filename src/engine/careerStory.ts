import { CAREER_SCHEDULE } from '../data/careerSchedule.ts';
import { TIME } from '../data/time.ts';
import type { Account, GameWorld } from './account/state.ts';
import { careerWorkplaceMatches, isEmployed, recordEmploymentAchievement, rememberCareerWorkplace } from './employment.ts';
import type { Calendar } from './calendar.ts';
import { advance, compareTime, playerStart, type GameTime } from './clock.ts';
import { isNewStoryMarket } from './storyConditions.ts';

export const CAREER_STORY_ID = 'career';
export const CAREER_PERSON_ID = 'career-coworker';
export const CAREER_CURRENT_OWNER_ID = 'career-current-owner';
export const CAREER_HANDOVER_ACCEPTED = 'career-handover-accepted';
export const CAREER_HANDOVER_CANCELLED = 'career-handover-cancelled';
const FIRST_WORK_IDS = {
  'document-checks': 'career-month-end-documented',
  'finish-work': 'career-month-end-finished',
} as const;
const COWORKER_IDS = {
  'check-together': 'career-coworker-checked',
  'work-separately': 'career-coworker-separate',
} as const;
const REVISE_IDS = {
  together: 'career-revise-together',
  alone: 'career-revise-alone',
  kept: 'career-revise-kept',
} as const;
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
export const CAREER_CHOICES = [
  'document-checks', 'finish-work', 'check-together', 'work-separately', 'revise-checks', 'keep-working',
  'schedule-handover', 'demonstrate', 'share', 'reply', 'read',
] as const;
const CAREER_STEPS = [
  'career-month-end', 'career-coworker', 'career-revise', 'career-offer', 'career-handover', 'career-contact',
] as const;
export type CareerChoice = typeof CAREER_CHOICES[number];
export type CareerStep = typeof CAREER_STEPS[number];

export const isCareerChoice = (choice: unknown): choice is CareerChoice => CAREER_CHOICES.some(value => value === choice);
export const isCareerStep = (step: unknown): step is CareerStep => CAREER_STEPS.some(value => value === step);

interface Window {
  from: GameTime;
  until: GameTime;
}
export type CareerWindow = Window & (
  | { step: 'career-month-end' }
  | { step: 'career-coworker'; sharedChecks: boolean }
  | { step: 'career-revise' | 'career-offer' | 'career-handover'; returningCoworker: boolean }
  | { step: 'career-contact'; outcome: CareerOutcome; returningCoworker: boolean }
);

export function careerOutcome(ids: readonly string[]): CareerOutcome | undefined {
  return (Object.keys(RESULT_IDS) as CareerOutcome[]).find(outcome => ids.includes(RESULT_IDS[outcome]));
}

export function careerContactChoice(id: string): CareerContactChoice | undefined {
  if (id === CONTACT_IDS.reply) return 'reply';
  if (id === CONTACT_IDS.read) return 'read';
}

const datesByCalendar = new WeakMap<Calendar, Map<string, Window>>();

function datedWindow(calendar: Calendar, start: number, datesOfYear: { from: string; until: string }, fromMinute: number = TIME.wakeMinute) {
  let dates = datesByCalendar.get(calendar);
  if (!dates) {
    dates = new Map();
    datesByCalendar.set(calendar, dates);
  }
  const year = calendar.dateOf(start).slice(0, 4);
  const first = `${year}-${datesOfYear.from}`;
  const key = `${first}:${fromMinute}`;
  const stored = dates.get(key);
  if (stored) return stored;
  const window = {
    from: { ...playerStart(calendar, first), minute: fromMinute },
    until: playerStart(calendar, `${year}-${datesOfYear.until}`),
  };
  dates.set(key, window);
  return window;
}

export function careerWindow(
  age: number, start: number, deadline: GameTime, ids: readonly string[], calendar: Calendar, account?: Account,
): CareerWindow | undefined {
  if (age < 67 && account && !isEmployed(account)) return;
  const hasLocalFact = (id: string, within?: string) =>
    ids.includes(id) && (!account || careerWorkplaceMatches(account, id, within));
  const encounteredCoworker = Object.values(COWORKER_IDS).some(id => ids.includes(id));
  const workedWithCoworker = (within?: string) => Object.values(COWORKER_IDS).some(id => hasLocalFact(id, within));
  if (age === 29 || age === 35 || age === 45) {
    // 새 판에서는 월말 일이 첫날 아침 집이 아니라 장이 끝난 뒤 회사에서 열린다
    const window = datedWindow(calendar, start, CAREER_SCHEDULE.work[age],
      isNewStoryMarket(calendar) ? CAREER_SCHEDULE.workMinute : TIME.wakeMinute);
    if (window.from.day < start || compareTime(window.until, deadline) > 0) return;
    if (age === 29 && !Object.values(FIRST_WORK_IDS).some(id => ids.includes(id))) {
      return { step: 'career-month-end', ...window };
    }
    if (age === 35 && !encounteredCoworker) {
      return { step: 'career-coworker', sharedChecks: hasLocalFact(FIRST_WORK_IDS['document-checks']), ...window };
    }
    if (age === 45 && !Object.values(REVISE_IDS).some(id => ids.includes(id))) {
      return { step: 'career-revise', returningCoworker: workedWithCoworker(), ...window };
    }
    return;
  }

  if (age === 55) {
    if (careerOutcome(ids) || ids.includes(CAREER_HANDOVER_CANCELLED)) return;
    const returningCoworker = workedWithCoworker() || hasLocalFact(REVISE_IDS.together);
    const day = deadline.day;
    if (ids.includes(CAREER_HANDOVER_ACCEPTED)) {
      if (!hasLocalFact(CAREER_HANDOVER_ACCEPTED)) return;
      const from = { day, minute: CAREER_SCHEDULE.handoverMinute };
      const until = advance(from, CAREER_SCHEDULE.handoverMinutes);
      return { step: 'career-handover', returningCoworker, from, until };
    }
    const from = { day: Math.max(start, day - CAREER_SCHEDULE.offerDaysBeforeHandover), minute: TIME.preOpen };
    const until = { day, minute: TIME.wakeMinute };
    if (compareTime(from, until) < 0) return { step: 'career-offer', returningCoworker, from, until };
    return;
  }

  if (age === 67 && !ids.some(careerContactChoice)) {
    const outcome = careerOutcome(ids);
    if (!outcome) return;
    const window = datedWindow(calendar, start, CAREER_SCHEDULE.contact);
    if (window.from.day >= start && compareTime(window.until, deadline) <= 0) {
      const returningCoworker = workedWithCoworker(CAREER_HANDOVER_ACCEPTED) ||
        hasLocalFact(REVISE_IDS.together, CAREER_HANDOVER_ACCEPTED);
      return { step: 'career-contact', outcome, returningCoworker, ...window };
    }
  }
}

export function resolveCareerChoice(
  window: CareerWindow, choice: CareerChoice, at: GameTime, deadline: GameTime,
): { id: string; kind: 'choice' | 'activity'; to: GameTime; minutes: number } | undefined {
  if (compareTime(at, window.from) < 0 || compareTime(at, window.until) >= 0 || compareTime(at, deadline) >= 0) return;
  if (window.step === 'career-month-end' && (choice === 'document-checks' || choice === 'finish-work')) {
    return { id: FIRST_WORK_IDS[choice], kind: 'choice', to: at, minutes: 0 };
  }
  if (window.step === 'career-coworker' && (choice === 'check-together' || choice === 'work-separately')) {
    return { id: COWORKER_IDS[choice], kind: 'choice', to: at, minutes: 0 };
  }
  if (window.step === 'career-revise' && (choice === 'revise-checks' || choice === 'keep-working')) {
    const id = choice === 'keep-working' ? REVISE_IDS.kept : window.returningCoworker ? REVISE_IDS.together : REVISE_IDS.alone;
    return { id, kind: 'choice', to: at, minutes: 0 };
  }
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

const STORY_ACHIEVEMENTS = {
  [FIRST_WORK_IDS['document-checks']]: 'audit',
  [COWORKER_IDS['check-together']]: 'collaboration',
  [REVISE_IDS.together]: 'improvement',
  [REVISE_IDS.alone]: 'improvement',
} as const;

export function recordCareerDecision(account: Account, world: GameWorld, at: GameTime, deadline: GameTime,
  { id }: NonNullable<ReturnType<typeof resolveCareerChoice>>) {
  if (careerContactChoice(id)) return;
  rememberCareerWorkplace(account, id);
  const achievement = STORY_ACHIEVEMENTS[id as keyof typeof STORY_ACHIEVEMENTS];
  if (achievement) recordEmploymentAchievement(account, world, at, deadline, achievement, id);
}
