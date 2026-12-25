import { LIFE_MEETING_TIMING } from '../data/lifeMeetingTiming.ts';
import { CHAPTER_LIFE_CARD_MINUTES as LIFE } from '../data/money.ts';
import { weekday, type Calendar } from './calendar.ts';
import { Rng } from './rng.ts';

const BLOCK_DAYS = 5;
const CHAPTER_DAYS = 10;

export const BLIND_DATE_DAYS = {
  offer: 1, weekend: 4, contact: 5, tea: 7, followUp: 8,
  reconnect: 1, reunion: 3,
} as const;

export function chapterLifeBlock(offset: number, days = CHAPTER_DAYS) {
  if (offset < 0 || offset >= days) return undefined;
  const first = offset - offset % BLOCK_DAYS;
  return Array.from({ length: Math.min(BLOCK_DAYS, days - first) }, (_, i) => first + i);
}

type MeetingDays = { age: 29; offer: number; weekend: number; contact: number; tea: number } |
  { age: 35; reconnect: number; reunion: number };
const meetingPlans = new WeakMap<Calendar, Map<string, Readonly<MeetingDays> | undefined>>();

export function chapterMeetingDays(age: number, start: number, calendar: Calendar): Readonly<MeetingDays> | undefined {
  const seed = calendar.lifeMarketSeed;
  if (!seed || (age !== 29 && age !== 35)) return;
  let plans = meetingPlans.get(calendar);
  if (!plans) {
    plans = new Map();
    meetingPlans.set(calendar, plans);
  }
  const key = `${age}:${start}`;
  if (!plans.has(key)) plans.set(key, planMeetingDays(age, start, calendar, seed));
  return plans.get(key);
}

/** 메시지의 '이번 주말'은 약속이 실제로 걸린 달력 주를 가리킨다. */
function planMeetingDays(age: 29 | 35, start: number, calendar: Calendar, seed: string): MeetingDays | undefined {
  const config = age === 29 ? LIFE_MEETING_TIMING.introduction : LIFE_MEETING_TIMING.reunion;
  const rng = Rng.of(seed, 'life-meetings-v1', age);
  if (rng.chance(config.omitChance)) return;

  const startEpoch = calendar.epochDayOf(start);
  const monday = startEpoch - (weekday(startEpoch) + 6) % 7;
  const weeks: number[][] = Array.from({ length: config.weeks }, () => []);
  for (let day = start; ; day++) {
    const week = Math.floor((calendar.epochDayOf(day) - monday) / 7);
    if (week >= weeks.length) break;
    weeks[week]!.push(day);
  }

  const plans: MeetingDays[] = [];
  for (const days of weeks) {
    if (age === 29) {
      // 첫날 인사와 그 주의 주말 약속 마감 사이에 제안이 도착한다.
      const offerDays = days.slice(0, -1).filter(day => day > start);
      if (!offerDays.length) continue;
      const weekend = days.at(-1)!;
      const contact = weekend + 1;
      const contactDay = calendar.epochDayOf(contact);
      const friday = contactDay + 5 - weekday(contactDay);
      const { teaTradingDaysAfterContact } = LIFE_MEETING_TIMING.introduction;
      let tea = contact;
      while (tea < contact + teaTradingDaysAfterContact && calendar.epochDayOf(tea + 1) <= friday) tea++;
      if (tea > contact) plans.push({ age, offer: rng.pick(offerDays), weekend, contact, tea });
    } else if (days.length >= 4) {
      // 재예약을 해도 그 주말 전에 다시 만난 뒤의 연락이 도착해야 한다.
      plans.push({ age, reconnect: days[0]!, reunion: rng.pick(days.slice(1, -2)) });
    }
  }
  if (plans.length) return rng.pick(plans);
}

function storyDays(age: number, context?: { calendar: Calendar; start: number }): readonly number[] {
  if (context?.calendar.lifeMarketSeed) {
    const { calendar, start } = context;
    const days = chapterMeetingDays(age, start, calendar);
    if (!days) return [];
    const absolute = days.age === 29 ? [days.offer, days.weekend, days.contact, days.tea, days.tea + 1, days.tea + 2]
      : [days.reconnect, days.reunion, days.reunion + 1, days.reunion + 2];
    return absolute.map(day => day - start);
  }
  const d = BLIND_DATE_DAYS;
  if (age === 29) return [d.offer, d.weekend, d.contact, d.tea, d.followUp];
  if (age === 35) return [d.reconnect, d.reunion];
  return [];
}

interface LifeSlot {
  offset: number;
  fixed: boolean;
  used: boolean;
  special: boolean;
}

/** 새 판(life-v3)의 카드 날 고르기. limit: 한 묶음의 카드 수. prefer: 뒤 카드 창에 든 날(이야기 예약일이 아니면 먼저 잡는다) */
export interface LifeDayPlan {
  limit: number;
  prefer: (offset: number) => boolean;
}

/** 정해 둔 카드를 먼저 세고, 나머지 자리를 거래일이 다른 생활 카드로 채운다. */
export function chapterLifeDay(seed: string, age: number, offset: number, slots: LifeSlot[],
  context?: { calendar: Calendar; start: number }, plan?: LifeDayPlan): boolean {
  const first = slots[0]!.offset;
  const today = slots.find(slot => slot.offset === offset);
  if (!today || today.used) return false;
  if (today.fixed) return true;
  const fixedCount = slots.filter(slot => slot.fixed).length;
  const limit = Math.max(fixedCount, plan ? plan.limit : Rng.of(seed, 'chapter-life-count', first).next() < 0.5 ? 2 : 1);
  const upcomingFixed = slots.filter(slot => slot.fixed && slot.offset > offset).length;
  const used = slots.filter(slot => slot.used).length;
  if (used + upcomingFixed >= limit) return false;

  const reserved = storyDays(age, context);
  const ordinary = slots.filter(slot => !slot.fixed).map(slot => ({
    ...slot,
    priority: slot.special ? 0 : reserved.includes(slot.offset) ? 2 : plan?.prefer(slot.offset) ? 0.5 : 1,
    rank: Rng.of(seed, 'chapter-life-day', slot.offset).next(),
  })).sort((a, b) => a.priority - b.priority || a.rank - b.rank);
  const planned = ordinary.slice(0, limit - fixedCount);
  if (planned.some(slot => slot.offset === offset)) return true;

  // 구 저장에서 배정 시각이 이미 지났거나 후보가 없었다면 남은 거래일 중 마지막 기회를 쓴다.
  const future = ordinary.filter(slot => slot.offset > offset);
  return future.length < limit - used - upcomingFixed;
}

export function chapterLifeMinute(seed: string, date: string): number {
  return Rng.of(seed, 'chapter-life-minute', date).int(LIFE.from, LIFE.to);
}

/** 이 시각이 이야기 카드가 열리는 시각(openings)과 `storyGap`분 이상 떨어져 있나 */
export function lifeMinuteClear(minute: number, openings: readonly number[]): boolean {
  return openings.every(opening => Math.abs(opening - minute) >= LIFE.storyGap);
}

/**
 * 새 판(life-v3)에서 그날 생활 카드를 띄울 수 있는 시각 후보. 정해 둔 시각(`chapterLifeMinute`)과,
 * 그 뒤에 이야기 카드가 열린 지 `storyGap`분이 되는 시각들이다(범위 끝까지). 앞에서부터 비어 있는 첫 시각에 띄운다.
 */
export function chapterLifeMinutes(seed: string, date: string, openings: readonly number[]): number[] {
  const first = chapterLifeMinute(seed, date);
  const later = openings.map(opening => opening + LIFE.storyGap).filter(minute => minute > first && minute <= LIFE.to);
  return [first, ...new Set(later)].sort((a, b) => a - b);
}

/**
 * 새 판(life-v3)의 후보 시각. `chapterLifeMinutes`에 정해 둔 시각 뒤의 `laterSlots`(점심·퇴근길·집)를 더한다.
 * 그날 뽑힌 카드는 글에 맞는 때(data/lifeCardTimes.ts)의 후보 시각에 뜬다.
 */
export function chapterLifeMinutesV3(seed: string, date: string, openings: readonly number[]): number[] {
  const minutes = chapterLifeMinutes(seed, date, openings);
  const slots = LIFE.laterSlots.filter(minute => minute > minutes[0]!);
  return [...new Set([...minutes, ...slots])].sort((a, b) => a - b);
}
