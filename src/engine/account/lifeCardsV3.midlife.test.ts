// 새 판(life-v3) 생활 카드의 추첨 조건 가운데 45세 가을·연말 카드.
import { describe, expect, it } from 'vitest';
import { LIFE_CARDS_V3 } from '../../data/lifeCardsV3.ts';
import { type Account, type GameWorld } from '../player.ts';
import { LIFE_CARD_TIMES } from '../../data/lifeCardTimes.ts';
import { lifeCardTimeFits } from './lifeCardTime.ts';
import { conditionsFor } from './valuation.ts';
import { MORNING, setup, daysOf } from './lifeCardsV3.fixture.ts';

describe('45세 가을·연말 카드(#50, 13-midlife-cards)', () => {
  const monthOf = (world: GameWorld, day: number) => Number(world.calendar.dateOf(day).slice(5, 7));
  const leave = (a: Account, world: GameWorld, mode: 'employed' | 'unemployed', day = a.startDay) => {
    const t = { day, minute: MORNING };
    a.employment = { version: 1, applications: [], completedTradingDays: 0,
      history: [{ mode, age: a.lifeEventAge, at: t, date: world.calendar.dateOf(t.day) } as never] };
  };
  const CARDS = [
    ['leaf-robot', [10, 11], 'out'],
    // 세탁소에 코트를 맡기는 글이라 문 연 때에만 뜬다(#320)
    ['laundry-coat', [10, 11], 'shopHours'],
    ['fish-bread', [11, 12], 'out'],
    ['self-review', [11, 12], 'office'],
    ['wish-tree', [12], 'office'],
    // 그림이 부엌 식탁·거실이라 집에 있는 때에만 뜬다 (예전에는 17:00 「회사」에서도 떴다)
    ['year-spending', [12], 'home'],
    ['old-me-mail', [7, 8, 9, 10, 11, 12], 'home'],
    ['fire-alarm', [7, 8, 9, 10, 11, 12], 'home'],
  ] as const;

  it.each(CARDS)('%s: 45세의 정한 달에만 후보에 들고, 뜨는 때가 정해져 있다', (id, months, time) => {
    const card = LIFE_CARDS_V3.find(c => c.id === id)!;
    expect(card.ages).toEqual([45]);
    expect(card.once).toBe('chapter');
    expect(LIFE_CARD_TIMES[id]?.time).toBe(time);
    const { a, world, last } = setup(45);
    const days = daysOf(a, world, last, id);
    expect(days.length).toBeGreaterThan(0);
    for (const day of days) expect(months as readonly number[], world.calendar.dateOf(day)).toContain(monthOf(world, day));
    for (const age of [35, 55]) {
      const other = setup(age);
      expect(daysOf(other.a, other.world, other.last, id), String(age)).toEqual([]);
    }
  });

  it('낙엽 카드는 비·눈이 오는 날에는 뜨지 않는다', () => {
    const { a, world, last } = setup(45);
    const shown = daysOf(a, world, last, 'leaf-robot');
    for (const day of shown) expect(['clear', 'cloudy']).toContain(conditionsFor(a, world, { day, minute: MORNING }).weather);
  });

  it('직장 카드 2장은 그만둔 판에 뜨지 않고, 나머지 6장은 그만둔 판에도 뜬다', () => {
    const off = setup(45);
    leave(off.a, off.world, 'unemployed');
    for (const [id] of CARDS) {
      const days = daysOf(off.a, off.world, off.last, id);
      if (id === 'self-review' || id === 'wish-tree') expect(days, id).toEqual([]);
      else expect(days.length, id).toBeGreaterThan(0);
    }
  });

  it('「올해 한 일」은 그해에 직장을 옮긴 판에 뜨지 않고, 소원 트리는 뜬다', () => {
    const moved = setup(45);
    leave(moved.a, moved.world, 'employed', moved.a.startDay + 20);
    expect(daysOf(moved.a, moved.world, moved.last, 'self-review')).toEqual([]);
    expect(daysOf(moved.a, moved.world, moved.last, 'wish-tree').length).toBeGreaterThan(0);
  });

  it('밖(out)·영업시간(shopHours)의 카드는 재직 판에서 근무 시간에 맞지 않고, 그만둔 판에서는 낮에도 맞는다', () => {
    for (const id of ['leaf-robot', 'laundry-coat', 'fish-bread']) {
      // 세탁소는 출근길 07:40에 문을 열지 않았다(#320)
      expect(lifeCardTimeFits(id, 7 * 60 + 40, true), id).toBe(id !== 'laundry-coat');
      expect(lifeCardTimeFits(id, 12 * 60 + 30, true), id).toBe(false);
      expect(lifeCardTimeFits(id, 18 * 60 + 20, true), id).toBe(true);
      expect(lifeCardTimeFits(id, 12 * 60 + 30, false), id).toBe(true);
    }
    expect(lifeCardTimeFits('fire-alarm', 12 * 60 + 30, true)).toBe(false);
    expect(lifeCardTimeFits('fire-alarm', 19 * 60 + 30, true)).toBe(true);
    expect(lifeCardTimeFits('self-review', 12 * 60 + 30, true)).toBe(true);
    expect(lifeCardTimeFits('self-review', 19 * 60 + 30, true)).toBe(false);
  });
});
