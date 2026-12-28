import type { Account } from './account/state.ts';
import { isEmployed, retireOfferRecord } from './employment.ts';
import { EARLY_RETIREMENT_BLIND_DATE as RETIRE_OFFER_DATE } from '../data/stories/earlyRetirement.ts';
import { isNewStoryMarket } from './storyConditions.ts';
import { MONEY } from '../data/money.ts';
import { LIFE_MEETING_TIMING } from '../data/lifeMeetingTiming.ts';
import {
  REUNION_DATING_FACTS, REUNION_FOLLOW_UP_ENDED, RUNNING_DATING_FACTS, RUNNING_ENDED, RUNNING_FOLLOW_UP_ENDED,
} from '../data/romanceStoryCopy.ts';
import { TIME } from '../data/time.ts';
import { epochDayToDate, weekday, type Calendar } from './calendar.ts';
import { BLIND_DATE_DAYS as D, chapterMeetingDays } from './chapterEvents.ts';
import { advance, compareTime, playerStart, sleep, type GameTime } from './clock.ts';
import { specialDaysOf } from './conditions.ts';
import { storyHidesChoice } from './lifeStoryBundle.ts';
import { canStartRelationship } from './romanceRelationships.ts';
import {
  RETURNED_AGAIN, RETURNED_BLIND, RETURNED_BREAK, RETURNED_JIAN, RETURNED_LET_PARTNER, RETURNED_PARTNER_BLIND,
  RETURNED_PARTNER_HAEWON,
} from '../data/stories/returned.ts';

export const FIRST = { cost: 18_000, minutes: 120 };
export const TEA = { cost: 12_000, minutes: 60 };
export const WALK = { cost: 0, minutes: 60 };
const EVENING = 18 * 60;
/** 새 판(life-v3) 55세 「같이 동네 한 바퀴」: 회사에 다니는 판은 저녁을 먹고 걷는다. 60분을 걸어도 결산(20:00) 전에 끝난다(#50) */
export const RETIREMENT_WALK_EVENING = 19 * 60;
/** 회사를 떠난 판(희망퇴직, 그 밖의 퇴사)과 예전 판은 그날 오전 9~12시에 걷는다 */
const RETIREMENT_WALK_MORNING = { from: TIME.regularOpen, until: 12 * 60 } as const;

const STEPS = [
  'offer', 'weekend', 'contact', 'tea', 'continue', 'weekend-walk', 'connection',
  'reconnect', 'reunion', 'reunion-follow-up', 'reunion-weekend', 'relationship',
  'april', 'housing', 'housing-follow-up', 'retirement', 'retirement-walk', 'retirement-reflection', 'closing', 'closing-visit',
] as const;
const OPTIONS = [
  'first', 'tea', 'walk', 'weekend', 'reschedule', 'occasional', 'dating', 'end', 'message',
  'apart', 'view', 'quote', 'defer', 'together', 'alone',
] as const;
export type BlindDateStep = typeof STEPS[number];
export type BlindDateOption = typeof OPTIONS[number];
export type BlindDateChoice = boolean | BlindDateOption;
export type BlindDateRelationship = 'none' | 'met' | 'occasional' | 'dating' | 'ended';
export type BlindDateHousingMemory = 'quote' | 'defer' | 'apart';
type VisitPlan = 'together' | 'alone' | 'walk';

export const isBlindDateStep = (step: unknown): step is BlindDateStep => STEPS.some(id => id === step);
export const isBlindDateOption = (option: unknown): option is BlindDateOption => OPTIONS.some(id => id === option);
export const blindDateFactId = (step: BlindDateStep, result: string) => `blind-date-${step}-${result}`;

const hasFact = (ids: readonly string[], step: BlindDateStep, result: string) => ids.includes(blindDateFactId(step, result));

export function blindDateRelationship(ids: readonly string[]): BlindDateRelationship {
  const has = (step: BlindDateStep, result: string) => hasFact(ids, step, result);
  if (!has('weekend', 'yes')) return 'none';
  // 3편 「돌아온 사람」(life-v3에서만 생기는 기록). 45세에 다시 만났거나, 35세에 지안 때문에 헤어졌다.
  if (ids.some(id => id.startsWith(RETURNED_BLIND)) && ids.includes(RETURNED_AGAIN)) return 'dating';
  if (endedByReturned(ids)) return 'ended';
  if (has('contact', 'no') || has('continue', 'no') || has('connection', 'end') ||
      has('reunion-follow-up', 'end') || has('relationship', 'end') || has('april', 'end')) return 'ended';
  if (has('april', 'occasional')) return 'occasional';
  if (has('relationship', 'dating')) return 'dating';
  if (has('continue', 'occasional') || has('connection', 'occasional') || has('reconnect', 'no') ||
      has('reunion-follow-up', 'occasional') || has('relationship', 'occasional')) return 'occasional';
  return 'met';
}

/** 35세에 소개팅 상대와 사귀던 판이 「돌아온 사람」에서 헤어졌다. 45세 4월 집 이야기를 열지 않는다. */
function endedByReturned(ids: readonly string[]): boolean {
  return ids.includes(RETURNED_PARTNER_BLIND) && (ids.includes(RETURNED_BREAK) || ids.includes(RETURNED_LET_PARTNER));
}

export function blindDateClosingMissedCopy(relationship: BlindDateRelationship): string {
  return relationship === 'ended' ? '카페가 문을 닫기 전에 들를 기회를 놓쳤다.'
    : '카페가 문을 닫기 전에 연락할 기회를 놓쳤다.';
}

interface Dates {
  from: GameTime;
  until: GameTime;
  weekendDate?: string;
}

export interface BlindDateWindow extends Dates {
  step: BlindDateStep;
  missed: string;
  options: readonly BlindDateChoice[];
  promised?: boolean;
  plan?: VisitPlan;
  retry?: Dates;
  bookingUntil?: GameTime;
  housingMemory?: BlindDateHousingMemory;
  personal?: boolean;
  /** 55세 봄에 희망퇴직하고 나간 판. 은퇴 소식 카드가 05-01로 당겨지고 나간 판의 문장을 쓴다(이야기 7). */
  exited?: boolean;
  /** 새 판 55세 「같이 동네 한 바퀴」를 회사에 다니는 판의 저녁(19:00)에 걷는다. 은퇴 소식 카드에도 같은 값을 둔다(#50) */
  evening?: boolean;
}

/**
 * A weekend activity belongs to the trade-day break that contains its Saturday.
 * A holiday on Friday can open the activity at Thursday's close.
 */
export function weekendAfter(calendar: Calendar, first: number): Dates {
  for (let day = first; ; day++) {
    const today = calendar.epochDayOf(day);
    const saturday = today + (6 - weekday(today));
    if (saturday < calendar.epochDayOf(day + 1)) {
      return { from: { day, minute: TIME.afterClose }, until: sleep({ day, minute: TIME.afterClose }),
        weekendDate: epochDayToDate(saturday) };
    }
  }
}

/** 장의 마지막 월급날(55세 은퇴 소식 카드가 열리는 날). 없으면 start보다 작다 */
function lastPayday(calendar: Calendar, start: number, deadline: GameTime): number {
  let payday = deadline.day;
  while (payday >= start && !specialDaysOf(calendar, payday, start).includes('payday')) payday--;
  return payday;
}

/**
 * 새 판(life-v3) 55세 「같이 동네 한 바퀴」가 열릴 수 있는 때(#50). 판의 기록과 상관없이 재직·희망퇴직 두 갈래와 하루 미룬 날을 모두 세고,
 * 날마다 회사에 다니는 판의 저녁(19:00)과 회사를 떠난 판의 오전(09:00)을 함께 센다.
 * 생활 카드가 이 시각의 앞뒤를 피할 때 쓴다(account/lifeCards.ts calendarOpenings).
 */
export function retirementWalkOpenings(age: number, start: number, deadline: GameTime, calendar: Calendar): GameTime[] {
  if (age !== 55 || !isNewStoryMarket(calendar)) return [];
  const payday = lastPayday(calendar, start, deadline);
  if (payday < start) return [];
  const exitedDay = playerStart(calendar, `${calendar.dateOf(start).slice(0, 4)}-${RETIRE_OFFER_DATE.walkDate}`).day;
  return [...new Set([payday + 2, payday + 3, exitedDay, exitedDay + 1])].filter(day => day <= deadline.day)
    .flatMap(day => [{ day, minute: RETIREMENT_WALK_MORNING.from }, { day, minute: RETIREMENT_WALK_EVENING }])
    .filter(time => compareTime(time, deadline) < 0);
}

/**
 * 그 시각 전에 회사에 다니고 있었나. 이 장에서 그 시각과 그 뒤의 전이는 세지 않아, 산책 카드가 열린 뒤 그만두거나 들어가도 시각이 그대로다.
 * 월급 기록과는 상관없다(월급 기록이 없는 재직 판도 personal로 묶이지만 회사에 다닌다).
 */
function employedBefore(account: Pick<Account, 'employment' | 'retired' | 'lifeEventAge'>, at: GameTime): boolean {
  if (account.retired) return false;
  let employed = true;
  for (const transition of account.employment?.history ?? []) {
    if (transition.age === account.lifeEventAge && compareTime(transition.at, at) >= 0) break;
    employed = transition.mode === 'employed';
  }
  return employed;
}

function nextTradingWindow(window: Dates): Dates {
  return { from: { ...window.from, day: window.from.day + 1 }, until: { ...window.until, day: window.until.day + 1 } };
}

const MISSED: Record<Exclude<BlindDateStep, 'closing'>, string> = {
  offer: '소개팅 제안은 확인하지 못한 채 지나갔다.',
  weekend: '주말에 만나기로 했지만 약속한 날 만나지 못했다.',
  contact: '첫 만남 뒤에 온 연락은 확인하지 못한 채 지나갔다.',
  tea: '다시 만나기로 했지만 약속한 날 만나지 못했다.',
  continue: '두 번째 만남 뒤에 온 연락은 확인하지 못한 채 지나갔다.',
  'weekend-walk': '다시 걷기로 한 주말에 함께 걷지 못했다.',
  connection: '다음에 어떻게 지낼지 답하지 못했다.',
  reconnect: '오랜만에 온 연락은 확인하지 못한 채 지나갔다.',
  reunion: '오랜만에 다시 만나기로 했지만 약속한 날 만나지 못했다.',
  'reunion-follow-up': '다시 만난 뒤 온 연락은 확인하지 못한 채 지나갔다.',
  'reunion-weekend': '다시 만난 뒤 주말에 산책을 약속했지만 그날 함께 걷지 못했다.',
  relationship: '앞으로 어떤 사이로 지낼지 정하지 못했다.',
  april: '4월에는 앞으로 어떻게 지낼지 이야기를 나누지 못했다.',
  housing: '4월에는 집에 관한 결정을 내리지 않았다.',
  'housing-follow-up': '함께 살 집에 대한 결정을 내리지 못했다.',
  retirement: '마지막 월급을 받은 뒤 새로운 일정을 잡지 않았다.',
  'retirement-walk': '은퇴를 앞두고 산책을 약속했지만 그날 함께 걷지 못했다.',
  'retirement-reflection': '예전 이야기를 돌아볼 기회가 지나갔다.',
  'closing-visit': '폐점 전에 가기로 한 약속을 지키지 못했다.',
};

/**
 * life-v3 판에서만 바꾼 놓침 글(대본 9 나1). 각자 집을 갱신하는 판이라 놓친 판도 계약이 각자 집으로 이어진다.
 * 나이 전환 컷은 이 문장을 `src/data/stories/copyFixes.ts` `COPY_FIX_CLIP_TEXTS`로 고른다. 예전 판은 위의 글 그대로다.
 */
const MISSED_V3: Partial<Record<Exclude<BlindDateStep, 'closing'>, string>> = {
  'housing-follow-up': '함께 살 집은 정하지 못했다. 계약은 각자 집으로 이어졌다.',
};

/**
 * 35세 「앞으로도 만날까요」의 답장 기한 (life-v3 판만). 받은 날을 0일로 세어 14일까지는 처음 문장,
 * 15일부터 42일까지는 답장을 미룬 문장을 보이고, 42일이 지나면 닫힌다. 닫힌 뒤는 장 끝까지 답하지 않은 판과 같다.
 */
export const RELATIONSHIP_REPLY_DAYS = { late: 15, last: 42 } as const;

/** 받은 날로부터 지난 날수 (달력 기준) */
export function daysSinceReceived(calendar: Calendar, received: number, day: number): number {
  return calendar.epochDayOf(day) - calendar.epochDayOf(received);
}

/** 답장 기한이 끝나는 때: 마지막 날(기본 42일째)을 넘긴 첫 거래일 아침 */
function replyClosesAt(calendar: Calendar, received: number, last: number = RELATIONSHIP_REPLY_DAYS.last): GameTime {
  let day = received + 1;
  while (daysSinceReceived(calendar, received, day) <= last) day++;
  return { day, minute: TIME.wakeMinute };
}

const REUNION_STEPS = ['reconnect', 'reunion', 'reunion-follow-up', 'reunion-weekend', 'relationship'] as const;

/**
 * 새 판(life-v3) 35세 소개팅 상대의 재회 일정 (1회차 재주행 가1).
 * - 'hidden': 지안과 사귀는 중이라 이 나이에는 열지 않는다
 * - 'moved': 06-15 「지안의 안부」에서 교제를 정리했다. 7월로 옮긴 날짜를 쓴다
 * - 'planned': 정해 둔 1~6주의 날짜 그대로
 * 이 규칙 전에 재회를 이미 시작한 저장(재회 단계의 기록이 있다)은 하던 일정대로 잇는다.
 */
export function reunionSchedule35(ids: readonly string[]): 'hidden' | 'moved' | 'planned' {
  if (ids.includes(RUNNING_ENDED)) return 'moved';
  const begun = REUNION_STEPS.some(step => ids.some(id => id.startsWith(`blind-date-${step}-`)));
  const runningNow = RUNNING_DATING_FACTS.some(id => ids.includes(id)) && !ids.includes(RUNNING_FOLLOW_UP_ENDED);
  return runningNow && !begun ? 'hidden' : 'planned';
}

/** 지금 연인이 지안이나 해원이다. bridgePartner와 같은 판정이고, 순환 import를 피해 여기에 둔다. */
function otherPartnerNow(ids: readonly string[]): boolean {
  if (ids.some(id => id.startsWith(RETURNED_JIAN)) && ids.includes(RETURNED_AGAIN)) return true;
  const haewonLeft = ids.includes(RETURNED_PARTNER_HAEWON) && (ids.includes(RETURNED_BREAK) || ids.includes(RETURNED_LET_PARTNER));
  if (REUNION_DATING_FACTS.some(id => ids.includes(id)) && !haewonLeft && !ids.includes(REUNION_FOLLOW_UP_ENDED)) return true;
  return RUNNING_DATING_FACTS.some(id => ids.includes(id)) && !ids.includes(RUNNING_ENDED) && !ids.includes(RUNNING_FOLLOW_UP_ENDED);
}

export function blindDateWindows(
  age: number, start: number, deadline: GameTime, ids: readonly string[], calendar?: Calendar, account?: Account,
  storyAt: GameTime | undefined = account?.at,
): BlindDateWindow[] {
  const has = (step: BlindDateStep, result: string) => hasFact(ids, step, result);
  const at = (offset: number, minute: number): GameTime => ({ day: start + offset, minute });
  const evening = (day: number): Dates => ({ from: { day, minute: EVENING }, until: { day, minute: TIME.afterClose } });
  const relationship = blindDateRelationship(ids);
  const meeting = calendar && chapterMeetingDays(age, start, calendar);
  const windows: BlindDateWindow[] = [];
  let datingHidden: boolean | undefined;
  // 새 이야기가 진행 중이면 「교제하기」를 잠시 숨긴다. 판정 시각을 따로 주지 않으면 계좌의 시각이다.
  const canDate = () => canStartRelationship('blind-date', ids) &&
    !(datingHidden ??= !!account && !!calendar && storyHidesChoice('dating', age, account, deadline, ids, calendar, storyAt));

  function add(step: BlindDateStep, dates: Dates, options: readonly BlindDateChoice[],
    extra: Pick<BlindDateWindow, 'promised' | 'retry' | 'bookingUntil' | 'plan' | 'housingMemory' | 'personal' | 'exited' | 'evening'> = {}) {
    const resolved = options.some(choice => choice !== 'reschedule' &&
      has(step, blindDateResult(step, choice, extra.plan))) || has(step, 'missed');
    if (resolved) return;
    const retried = has(step, 'reschedule');
    const retry = extra.retry && compareTime(extra.retry.until, deadline) <= 0 ? extra.retry : undefined;
    const windowDates = retried ? retry : dates;
    if (!windowDates || compareTime(windowDates.from, deadline) >= 0) return;
    const until = compareTime(windowDates.until, deadline) > 0 ? deadline : windowDates.until;
    const missed = step === 'closing' ? blindDateClosingMissedCopy(relationship)
      : extra.exited && step === 'retirement' ? RETIRE_OFFER_DATE.retirement.missed
      : extra.exited && step === 'retirement-walk' ? RETIRE_OFFER_DATE.walkMissed
      : extra.personal && step === 'retirement' ? '안부를 전할 기회를 놓쳤다.'
      : extra.personal && step === 'retirement-walk' ? '산책을 약속했지만 그날 함께 걷지 못했다.'
      : (isNewStoryMarket(calendar) && MISSED_V3[step]) || MISSED[step];
    windows.push({ ...extra, ...windowDates, until, step, missed,
      retry: retried ? undefined : retry,
      options: options.filter(choice => (choice !== 'reschedule' || (!retried && retry)) &&
        (choice !== 'dating' || canDate())) });
  }
  function promised(step: BlindDateStep, dates: Dates, options: readonly BlindDateChoice[], plan?: VisitPlan, personal?: boolean,
    exited?: boolean, evening?: boolean) {
    const retry = dates.weekendDate && calendar ? weekendAfter(calendar, dates.until.day) : nextTradingWindow(dates);
    add(step, dates, options, { promised: true, retry, plan, ...(personal && { personal }), ...(exited && { exited }), ...(evening && { evening }) });
  }

  if (age === 29 && (!calendar?.lifeMarketSeed || meeting?.age === 29)) {
    const introduction = meeting?.age === 29 ? meeting : undefined;
    const offerDay = introduction?.offer ?? start + D.offer;
    const firstWeekend = calendar ? weekendAfter(calendar, introduction?.weekend ?? offerDay)
      : { from: at(D.weekend, TIME.afterClose), until: at(D.contact, TIME.wakeMinute) };
    const tea = evening(introduction?.tea ?? start + D.tea);
    const contactDay = introduction?.contact ?? start + D.contact;
    add('offer', { from: { day: offerDay, minute: 12 * 60 + 30 }, until: firstWeekend.from }, [true, 'first', false]);
    if (has('offer', 'yes')) add('weekend', firstWeekend, [true, false], { promised: true });
    if (has('weekend', 'yes')) add('contact', { from: { day: contactDay, minute: TIME.preOpen }, until: tea.from }, [true, 'tea', 'walk', false]);
    if (has('contact', 'yes') || has('contact', 'walk')) {
      const walking = has('contact', 'walk');
      promised('tea', tea, walking ? ['walk', 'reschedule', false] : [true, 'walk', 'reschedule', false], walking ? 'walk' : undefined);
    }
    if (has('tea', 'yes') || has('tea', 'walk')) {
      // The old boolean recorded interest in keeping in touch, with no appointment date.
      const followUpDay = introduction ? tea.from.day + (has('tea', 'reschedule') ? 2 : 1) : start + D.followUp;
      const nextWeekend = calendar && weekendAfter(calendar, followUpDay);
      add('continue', { from: { day: followUpDay, minute: TIME.preOpen }, until: introduction && nextWeekend ? nextWeekend.from : deadline },
        nextWeekend ? ['weekend', 'occasional', false, true] : ['occasional', false, true],
        { bookingUntil: nextWeekend ? nextWeekend.from : undefined });
      if (nextWeekend && has('continue', 'weekend')) {
        promised('weekend-walk', nextWeekend, ['walk', 'reschedule', false]);
        const end = has('weekend-walk', 'reschedule') ? weekendAfter(calendar!, nextWeekend.until.day).until : nextWeekend.until;
        if (has('weekend-walk', 'walk')) add('connection', { from: { day: end.day, minute: TIME.preOpen }, until: deadline }, ['occasional', 'end']);
      }
    }
  }

  const schedule35 = isNewStoryMarket(calendar) ? reunionSchedule35(ids) : 'planned';
  if (age === 35 && relationship !== 'none' && relationship !== 'ended' && schedule35 !== 'hidden' &&
      (!calendar?.lifeMarketSeed || meeting?.age === 35)) {
    const moved = LIFE_MEETING_TIMING.reunionAfterRunningEnd;
    const year = calendar && calendar.dateOf(start).slice(0, 4);
    const movedDay = schedule35 === 'moved' ? playerStart(calendar!, `${year}-${moved.date}`).day : undefined;
    const scheduled = movedDay !== undefined ? { reconnect: movedDay, reunion: movedDay + moved.teaTradingDaysAfterReconnect }
      : meeting?.age === 35 ? meeting : undefined;
    const reunion = evening(scheduled?.reunion ?? start + D.reunion);
    add('reconnect', { from: { day: scheduled?.reconnect ?? start + D.reconnect, minute: TIME.preOpen }, until: reunion.from },
      [true, 'tea', 'walk', false]);
    if (has('reconnect', 'yes') || has('reconnect', 'walk')) {
      const walking = has('reconnect', 'walk');
      promised('reunion', reunion, walking ? ['walk', 'reschedule', false] : [true, 'walk', 'reschedule', false], walking ? 'walk' : undefined);
    }
    if (calendar && (has('reunion', 'yes') || has('reunion', 'walk'))) {
      const nextDay = reunion.from.day + (has('reunion', 'reschedule') ? 2 : 1);
      const nextWeekend = weekendAfter(calendar, nextDay);
      add('reunion-follow-up', { from: { day: nextDay, minute: TIME.preOpen }, until: scheduled ? nextWeekend.from : deadline },
        ['weekend', 'occasional', 'end'], { bookingUntil: nextWeekend.from });
      if (has('reunion-follow-up', 'weekend')) {
        promised('reunion-weekend', nextWeekend, ['walk', 'reschedule', false]);
        const end = has('reunion-weekend', 'reschedule') ? weekendAfter(calendar, nextWeekend.until.day).until : nextWeekend.until;
        if (has('reunion-weekend', 'walk')) add('relationship', { from: { day: end.day, minute: TIME.preOpen },
          until: !isNewStoryMarket(calendar) ? deadline
            : replyClosesAt(calendar, end.day, movedDay !== undefined ? moved.replyDays : undefined) }, ['dating', 'occasional', 'end']);
      }
    }
  }
  if (!calendar || relationship === 'none') return windows;

  const year = calendar.dateOf(start).slice(0, 4);
  // 새 판에서 지금 연인이 지안이나 해원이면 옛 소개팅 상대에게 안부·소식을 전하는 갈래를 열지 않는다(#321 20번).
  // 그 단계에 이미 열렸거나 답한 기록이 있으면 예전 규칙을 그대로 따른다.
  const recorded = (step: BlindDateStep) => ids.some(id => id.startsWith(`blind-date-${step}-`));
  const quietOld = isNewStoryMarket(calendar) && relationship !== 'dating' && relationship !== 'ended' && otherPartnerNow(ids);
  if (age === 45) {
    const from = { day: playerStart(calendar, `${year}-04-01`).day, minute: EVENING };
    const until = playerStart(calendar, `${year}-05-01`);
    const quietApril = quietOld && !recorded('april');
    if (!quietApril && (relationship === 'dating' || relationship === 'occasional')) {
      add('april', { from, until }, relationship === 'dating' ? [true, 'occasional', 'end'] : ['occasional', 'end']);
    }
    if (!endedByReturned(ids) && (quietApril ||
        relationship === 'met' || relationship === 'ended' || has('april', 'yes') || has('april', 'occasional'))) {
      add('housing', { from, until }, relationship === 'dating' ? ['apart', 'view'] : ['apart']);
    }
    if (has('housing', 'view')) add('housing-follow-up', { from, until }, ['quote', 'defer']);
  }
  if (age === 55 && (relationship === 'dating' || relationship === 'occasional' || has('april', 'end'))) {
    const payday = lastPayday(calendar, start, deadline);
    // 희망퇴직하고 나간 판은 마지막 출근 다음 날 아침에 소식을 전하고, 산책은 그 주 금요일 오전이다(이야기 7).
    const exited = !!account && isNewStoryMarket(calendar) && !!retireOfferRecord(account).exit && relationship !== 'ended';
    if (payday >= start) {
      const personal = !exited && !!account && (!isEmployed(account) || (account.at.day >= payday &&
        !account.ledger.some(entry => entry.kind === 'salary' && entry.day === payday)));
      const first = exited ? playerStart(calendar, `${year}-${RETIRE_OFFER_DATE.start}`).day : payday;
      const walkDay = exited ? playerStart(calendar, `${year}-${RETIRE_OFFER_DATE.walkDate}`).day : payday + 2;
      // 새 판에서 그날 오전 9시 전에 회사에 다니는 사람은 같은 날 저녁에 걷는다(#50). 희망퇴직으로 나갔거나 그 밖에 회사를 떠난 판은
      // 예전처럼 오전이다. 은퇴 소식 카드의 마감은 갈래와 상관없이 그날 9시다
      const opens = { day: walkDay, minute: RETIREMENT_WALK_MORNING.from };
      const eveningWalk = isNewStoryMarket(calendar) && !exited && (!account || employedBefore(account, opens));
      const walk = eveningWalk
        ? { from: { day: walkDay, minute: RETIREMENT_WALK_EVENING }, until: { day: walkDay, minute: TIME.afterClose } }
        : { from: opens, until: { day: walkDay, minute: RETIREMENT_WALK_MORNING.until } };
      const dates = { from: { day: first, minute: MONEY.morningMinute }, until: opens };
      const housingMemory = has('housing-follow-up', 'quote') ? 'quote' : has('housing-follow-up', 'defer') ? 'defer'
        : has('april', 'yes') && has('housing', 'apart') ? 'apart' : undefined;
      if (relationship === 'ended') {
        add('retirement-reflection', dates, [true], { housingMemory, ...(personal && { personal }) });
      } else if (!quietOld || recorded('retirement')) {
        add('retirement', dates, relationship === 'dating' ? ['walk', 'message', false] : ['message', false],
          { housingMemory, ...(personal && { personal }), ...(exited && { exited }), ...(eveningWalk && { evening: true }) });
        if (has('retirement', 'walk')) promised('retirement-walk', walk, ['walk', 'reschedule', false], undefined, personal, exited, eveningWalk);
      }
    }
  }
  if (age === 67) {
    const from = playerStart(calendar, `${year}-11-01`);
    const visit = evening(playerStart(calendar, `${year}-11-16`).day);
    const options: readonly BlindDateChoice[] = relationship === 'dating' ? ['together', 'alone', 'walk', 'message', false]
      : relationship === 'ended' || (quietOld && !recorded('closing')) ? ['alone', false] : ['alone', 'message', false];
    add('closing', { from, until: visit.from }, options);
    const plan = (['together', 'alone', 'walk'] as const).find(choice => has('closing', choice));
    if (plan) promised('closing-visit', visit, plan === 'together' ? [true, 'walk', 'reschedule', false] : [true, 'reschedule', false], plan);
  }
  return windows;
}

function blindDateResult(step: BlindDateStep, choice: BlindDateChoice, plan?: VisitPlan): string {
  if (choice === false) return 'no';
  if (choice === true && step === 'closing-visit' && plan) return plan;
  return choice === true || choice === 'first' || choice === 'tea' ? 'yes' : choice;
}

export function blindDateMissedWindows(windows: readonly BlindDateWindow[], at: GameTime) {
  return windows.filter(window => compareTime(window.from, at) < 0 && compareTime(window.until, at) <= 0);
}

export interface BlindDateDecision {
  id: string;
  result: string;
  kind: 'choice' | 'activity';
  cost: number;
  requiredCash: number;
  minutes: number;
  weekend: boolean;
  date?: string;
  to: GameTime;
  payAt: GameTime;
}

/** Resolve the same validated choice for the player draft and the server replay. */
export function resolveBlindDateChoice(
  window: BlindDateWindow, choice: BlindDateChoice, at: GameTime, deadline: GameTime, cash: number,
): BlindDateDecision | undefined {
  const { step, from, until, options, weekendDate, plan, bookingUntil } = window;
  if (!options.includes(choice) || compareTime(at, from) < 0 || compareTime(at, until) >= 0 || compareTime(at, deadline) >= 0) return;
  if (choice === 'weekend' && (!bookingUntil || compareTime(at, bookingUntil) >= 0)) return;

  const result = blindDateResult(step, choice, plan);
  const weekend = (step === 'weekend' || !!weekendDate) && choice !== 'reschedule';
  let activity: typeof WALK | undefined;
  if (step === 'weekend' && choice === true) activity = FIRST;
  if ((step === 'tea' || step === 'reunion') && choice === true) activity = TEA;
  if ((step === 'tea' || step === 'reunion' || step === 'weekend-walk' || step === 'reunion-weekend' ||
      step === 'retirement-walk') && choice === 'walk') activity = WALK;
  if (step === 'april' && choice === true) activity = WALK;
  if (step === 'closing-visit' && (choice === true || choice === 'walk')) activity = result === 'walk' ? WALK : TEA;

  const cost = activity?.cost ?? 0;
  const paidPlan = choice === 'tea' || (step === 'closing' && (choice === 'together' || choice === 'alone'));
  const requiredCash = choice === 'first' ? FIRST.cost : paidPlan ? TEA.cost : cost;
  if (requiredCash > 0 && cash < requiredCash) return;
  const minutes = activity?.minutes ?? 0;
  let to = weekend ? sleep(at) : advance(at, minutes);
  if (weekend && compareTime(to, deadline) > 0) to = deadline;
  if (!weekend && activity && compareTime(to, deadline) >= 0) return;
  return { id: blindDateFactId(step, result), result, kind: activity ? 'activity' : 'choice',
    cost, requiredCash, minutes, weekend, date: weekendDate, to, payAt: weekend ? to : at };
}
