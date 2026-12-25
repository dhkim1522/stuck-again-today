// 대본 0편 5절 「하루 한 편」: 새 이야기(돌아온 사람·아버지의 증권 통장·희망퇴직·점심 내기) 카드가 같은 날 겹치지 않는지
// 시드 여러 개와 나이마다 달력으로 확인한다. 판의 기록과 상관없이 열릴 수 있는 날을 모두 센다.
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
import { lunchSchedule } from './lunchBet.ts';

const SEEDS = ['0123456789abcdef0123456789abcdef', 'ffffffffffffffffffffffffffffffff', '13579bdf02468ace13579bdf02468ace',
  '00000000000000000000000000000007', 'deadbeefdeadbeefdeadbeefdeadbeef', '8badf00d8badf00d8badf00d8badf00d'];
const NEW_STORIES = new Set(['returned', 'passbook', RETIRE_OFFER_STORY]);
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
