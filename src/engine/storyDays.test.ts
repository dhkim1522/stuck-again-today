// 대본 0편 5절 「하루 한 편」: 새 이야기(돌아온 사람·아버지의 증권 통장·희망퇴직·한정판·점심 내기) 카드가 같은 날 겹치지 않는지
// 시드 여러 개와 나이마다 달력으로 확인한다. 판의 기록과 상관없이 열릴 수 있는 날을 모두 센다.
// 사흘(이야기 2)은 파산한 날로 열리는 날이 정해져, 파산한 날을 하루씩 옮겨 가며 따로 센다.
import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { RETIRE_OFFER_STORY } from '../data/stories/earlyRetirement.ts';
import { LUNCH_BET_RULES, type LunchBetAge } from '../data/stories/lunchBet.ts';
import { blindDateWindows } from './blindDateWindows.ts';
import { careerWindow } from './careerStory.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { playerStart } from './clock.ts';
import { specialDaysOf } from './conditions.ts';
import { FIRST_EMPLOYER } from '../data/employment.ts';
import { bundleCardOpenings } from './lifeStoryBundle.ts';
import { newAccount } from './player.ts';
import { THREE_DAYS_AGES, THREE_DAYS_SPAN, threeDaysStart } from './threeDays.ts';
import { STORY_DEFERRALS } from '../data/stories/index.ts';
import { isLunchScheduled, lunchSchedule } from './lunchBet.ts';

const SEEDS = ['0123456789abcdef0123456789abcdef', 'ffffffffffffffffffffffffffffffff', '13579bdf02468ace13579bdf02468ace',
  '00000000000000000000000000000007', 'deadbeefdeadbeefdeadbeefdeadbeef', '8badf00d8badf00d8badf00d8badf00d'];
const NEW_STORIES = new Set(['returned', 'passbook', RETIRE_OFFER_STORY, 'limited-draw']);
const RETIRE_DATES = { 55: ['02-26', '03-04', '03-11', '03-19', '04-30', '10-07'], 67: ['04-08'] } as const;

function days(seed: string, age: (typeof LIFE_AGES)[number]) {
  const { world, entryDay } = openChapterMarket(seededLifeMarketsV3(seed)[LIFE_AGES.indexOf(age)]!, HOLIDAYS);
  const { calendar } = world;
  const deadline = chapterDeadline(calendar, entryDay);
  const opens = new Map<number, string[]>();
  const add = (day: number, what: string) => opens.set(day, [...opens.get(day) ?? [], what]);
  // 날을 옮긴 카드(`moved`)는 희망퇴직하고 나간 판에만 열린다. 그 판은 직장이 없어 점심 내기가 없으므로 따로 센다.
  const exitedOnly = new Map<number, string[]>();
  for (const open of bundleCardOpenings(age, entryDay, deadline, calendar)) {
    if (open.moved) exitedOnly.set(open.day, [...exitedOnly.get(open.day) ?? [], `${open.story}:${open.step}`]);
    else add(open.day, `${open.story}:${open.step}`);
  }
  for (const window of blindDateWindows(age, entryDay, deadline, [], calendar)) add(window.from.day, `blind-date:${window.step}`);
  const career = careerWindow(age, entryDay, deadline, [], calendar);
  if (career) add(career.from.day, 'career');
  const lunch = (LUNCH_BET_RULES.ages as readonly number[]).includes(age)
    ? lunchSchedule(seed, FIRST_EMPLOYER.id, age as LunchBetAge,
      playerStart(calendar, `${calendar.dateOf(entryDay).slice(0, 4)}-${LUNCH_BET_RULES.firstDates[age as LunchBetAge]}`).day,
      entryDay, deadline.day, calendar)
    : [];
  const date = (day: number) => calendar.dateOf(day).slice(5);
  const payday = (day: number) => specialDaysOf(calendar, day, entryDay).includes('payday');
  return { opens, exitedOnly, lunch, date, payday };
}

describe.each(SEEDS)('시드 %s', seed => {
  it.each(LIFE_AGES)('%i세: 새 이야기 카드는 하루 한 편이고 점심 내기는 카드가 열리는 날과 월급날에 쉰다', age => {
    const { opens, exitedOnly, lunch, date, payday } = days(seed, age);
    const merged = new Map(opens);
    for (const [day, list] of exitedOnly) merged.set(day, [...merged.get(day) ?? [], ...list]);
    for (const [day, list] of merged) {
      const stories = new Set(list.map(item => item.split(':')[0]).filter(story => NEW_STORIES.has(story!)));
      expect(stories.size, `${date(day)} ${list.join(', ')}`).toBeLessThanOrEqual(1);
      // 새 이야기 카드는 날짜가 고정된 다른 카드·월급날과 같은 날 열리지 않는다
      if (list.some(item => item.startsWith(`${RETIRE_OFFER_STORY}:`))) {
        expect(list, date(day)).toHaveLength(1);
        expect(payday(day), date(day)).toBe(false);
      }
    }
    for (const day of lunch) {
      expect(opens.get(day) ?? [], date(day)).toEqual([]);
      expect(payday(day), date(day)).toBe(false);
    }
  });

  it('희망퇴직 카드는 대본의 날짜에 열린다', () => {
    for (const age of [55, 67] as const) {
      const { opens, date } = days(seed, age);
      const retire = [...opens].filter(([, list]) => list.some(item => item.startsWith(`${RETIRE_OFFER_STORY}:`)))
        .map(([day]) => date(day)).sort();
      expect(retire, String(age)).toEqual(RETIRE_DATES[age]);
    }
  });
});

/** 사흘 동안 새로 열리지 않는 카드: 다른 이야기의 첫 카드와 희망퇴직의 공고(0편 5절 「사흘」 줄) */
const HELD = new Set(STORY_DEFERRALS.flatMap(rule => [rule.trigger, ...rule.then ?? []]));

describe('사흘이 열린 판', () => {
  it.each(THREE_DAYS_AGES)('%i세: 어느 날 파산해도 사흘 동안 다른 이야기의 첫 카드와 점심 내기가 열리지 않는다', age => {
    const { world, entryDay } = openChapterMarket(seededLifeMarketsV3(SEEDS[0]!)[LIFE_AGES.indexOf(age)]!, HOLIDAYS);
    const { calendar } = world;
    const deadline = chapterDeadline(calendar, entryDay);
    const base = { ...newAccount(world, calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: age,
      lifeEventDays: deadline.day - entryDay + 1 };
    // 점심 내기가 있는 나이라면 사흘이 없는 판에는 내기가 잡힌다
    const lunchDays = Array.from({ length: deadline.day - entryDay }, (_, i) => entryDay + i)
      .filter(day => isLunchScheduled(base, world, day));
    expect(lunchDays.length > 0).toBe((LUNCH_BET_RULES.ages as readonly number[]).includes(age));
    let opened = 0;
    for (let bankrupt = entryDay + 5; bankrupt < deadline.day; bankrupt++) {
      const account = { ...base, recovery: { phase: 'recovered' as const, remaining: null, adjusted: 0, saved: 0, shifts: 0,
        firstRebuy: false, events: [
          { kind: 'grace' as const, age, date: calendar.dateOf(bankrupt - 5), minute: 1200, amount: 0 },
          { kind: 'bankrupt' as const, age, date: calendar.dateOf(bankrupt), minute: 1200, amount: 1, before: 2, adjusted: 1,
            liquidated: 0 },
        ] } };
      const first = threeDaysStart(account, calendar);
      if (first === undefined) continue;
      opened++;
      const last = first + THREE_DAYS_SPAN - 1;
      const openings = bundleCardOpenings(age, entryDay, deadline, calendar, account);
      const during = openings.filter(open => open.day >= first && open.day <= last);
      const where = `${calendar.dateOf(bankrupt)} 파산`;
      expect(during.filter(open => open.story === 'three-days').length, where).toBeGreaterThan(0);
      expect(during.filter(open => HELD.has(open.step)).map(open => open.step), where).toEqual([]);
      for (let day = first; day <= last; day++) expect(isLunchScheduled(account, world, day), where).toBe(false);
    }
    expect(opened).toBeGreaterThan(0);
  });
});
