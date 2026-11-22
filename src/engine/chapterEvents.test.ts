import { expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { TIME } from '../data/time.ts';
import { chapterLifeBlock, chapterLifeDay } from './chapterEvents.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { chapterMarketVersion } from './checkpoints.ts';
import { loadAccount, newAccount, saveAccount, sync } from './player.ts';

const first = {
  ...FIRST_CHAPTER,
  dataVersion: chapterMarketVersion(FIRST_CHAPTER.seed, FIRST_CHAPTER.startDate, HOLIDAYS),
};

it('5거래일마다 한두 개를 서로 다른 날에 배치하고 이야기 시작일을 피할 수 있으면 피한다', () => {
  for (const age of [29, 35, 45, 55, 67]) {
    const counts = new Set<number>();
    for (let index = 0; index < 30; index++) {
      const reserved = age === 29 ? [1, 4] : age === 35 ? [1, 3] : [];
      const slots = chapterLifeBlock(0)!.map(offset => ({ offset, fixed: false, used: false, special: false }));
      for (const slot of slots) slot.used = chapterLifeDay('판-' + index, age, slot.offset, slots);
      const selected = slots.filter(slot => slot.used);
      counts.add(selected.length);
      expect(selected.every(slot => !reserved.includes(slot.offset))).toBe(true);
    }
    expect([...counts].sort()).toEqual([1, 2]);
  }
  expect(chapterLifeBlock(-1)).toBeUndefined();
  expect(chapterLifeBlock(10)).toBeUndefined();
  expect(chapterLifeBlock(244, 247)).toEqual([240, 241, 242, 243, 244]);
  expect(chapterLifeBlock(246, 247)).toEqual([245, 246]);
  expect(chapterLifeBlock(247, 247)).toBeUndefined();
});

it('정해진 카드와 달력 조건 카드를 빈도에 포함하며 지나간 배치 시각은 블록 안에서 보완한다', () => {
  const slots = chapterLifeBlock(0)!.map(offset => ({ offset, fixed: offset === 0, used: false, special: offset === 2 }));
  // 3거래일까지 쉬었고 카드가 생기지 않은 구 저장에서도 고정 카드가 이미 예정에 포함된다.
  expect(chapterLifeDay('회복', 45, 4, slots)).toBe(true);
  const seed = Array.from({ length: 30 }, (_, i) => '정기-' + i)
    .find(seed => chapterLifeDay(seed, 45, 2, slots))!;
  expect(seed).toBeDefined();
  slots[0]!.used = true;
  expect(chapterLifeDay(seed, 45, 2, slots)).toBe(true);
  slots[2]!.used = true;
  expect(chapterLifeDay(seed, 45, 4, slots)).toBe(false);
});

it('2.0 첫 장은 고정 저녁과 종목 추천을 첫 블록에, 중고 모니터를 두 번째 블록에 넣는다', () => {
  const { world, entryDay } = openChapterMarket(first, HOLIDAYS);
  const a = newAccount(world, first.entryDate);
  a.firstDayDinner = a.firstWeekStories = true;
  a.lifeEventAge = 29;
  sync(a, world, { day: entryDay + 9, minute: TIME.afterClose });
  expect(a.cards.slice(0, 2).map(c => [c.card, c.day - entryDay])).toEqual([
    ['coworker-dinner', 0], ['tip', 1],
  ]);
  expect(a.cards.filter(c => c.day < entryDay + 5)).toHaveLength(2);
  expect(a.cards.find(c => c.card === 'secondhand-monitor')?.day).toBe(entryDay + 6);
  expect(a.cards.filter(c => c.day >= entryDay + 5).length).toBeLessThanOrEqual(2);
  const restored = loadAccount(saveAccount(a));
  sync(restored, world, { day: entryDay + 9, minute: TIME.afterClose });
  expect(restored.cards).toEqual(a.cards);
  expect(restored.ledger).toEqual(a.ledger);
});

it('1.x와 새 규칙 도입 전에 저장한 모니터 카드는 원래 날짜를 보존한다', () => {
  const { world, entryDay } = openChapterMarket(first, HOLIDAYS);
  const a = newAccount(world, first.entryDate);
  a.firstDayDinner = a.firstWeekStories = true;
  sync(a, world, { day: entryDay + 3, minute: TIME.preOpen });
  expect(a.cards.find(c => c.card === 'secondhand-monitor')?.day).toBe(entryDay + 3);
  a.lifeEventAge = 29;
  sync(a, world, { day: entryDay + 9, minute: TIME.afterClose });
  expect(a.cards.filter(c => c.card === 'secondhand-monitor').map(c => c.day)).toEqual([entryDay + 3]);
});
