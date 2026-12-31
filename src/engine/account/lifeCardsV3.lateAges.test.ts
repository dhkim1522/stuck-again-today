// 새 판(life-v3) 생활 카드의 추첨 조건 가운데 연애·근속·한 나이 한 번과 55·67세 카드.
import { describe, expect, it } from 'vitest';
import { LIFE_CARD_TENURE_DAYS, LIFE_CARDS_V3 } from '../../data/lifeCardsV3.ts';
import { FIRST_EMPLOYER } from '../../data/employment.ts';
import { REUNION_DATING_FACTS, RUNNING_DATING_FACTS, RUNNING_ENDED } from '../../data/romanceStoryCopy.ts';
import { blindDateFactId, blindDateRelationship } from '../blindDateWindows.ts';
import { datingNow, RETURNED_AGAIN, RETURNED_PARTNER_ENDED } from '../datingNow.ts';
import { type Account, type GameWorld } from '../player.ts';
import { canStartRelationship } from '../romanceRelationships.ts';
import { carryLifeCardLog } from './lifeCardLog.ts';
import { drawNewStoryCard, joinedDayThisAge, newStoryCandidates, newStoryPool } from './lifeCardsV3Draw.ts';
import { LIFE_CARD_TIMES } from '../../data/lifeCardTimes.ts';
import { lifeCardTimeFits } from './lifeCardTime.ts';
import { conditionsFor } from './valuation.ts';
import { MORNING, setup, daysOf } from './lifeCardsV3.fixture.ts';

describe('지금 사귀는 중', () => {
  const blind = (...steps: [string, string][]) => steps.map(([s, r]) => blindDateFactId(s as never, r));

  it('연애 기록과 헤어진 기록을 함께 읽는다', () => {
    expect(datingNow([])).toBe(false);
    expect(datingNow([RUNNING_DATING_FACTS[0]])).toBe(true);
    expect(datingNow([RUNNING_DATING_FACTS[0], RUNNING_ENDED])).toBe(false);
    expect(datingNow(blind(['weekend', 'yes'], ['relationship', 'dating']))).toBe(true);
    expect(datingNow(blind(['weekend', 'yes'], ['relationship', 'dating'], ['april', 'end']))).toBe(false);
    for (const end of RETURNED_PARTNER_ENDED) expect(datingNow([RUNNING_DATING_FACTS[0], end])).toBe(false);
    expect(datingNow([RUNNING_DATING_FACTS[0], RETURNED_PARTNER_ENDED[0], RETURNED_AGAIN])).toBe(true);
  });

  it('새 연애를 막는 판정과 어긋나지 않는다', () => {
    const jian = [RUNNING_DATING_FACTS[0], RUNNING_ENDED, 'returned-board:seen'];
    const cases: string[][] = [[], [RUNNING_DATING_FACTS[0]], [RUNNING_DATING_FACTS[1]], [RUNNING_DATING_FACTS[0], RUNNING_ENDED],
      blind(['weekend', 'yes'], ['relationship', 'dating']), blind(['weekend', 'yes'], ['relationship', 'occasional']),
      // 「돌아온 사람」: 지안과 다시 만남, 해원·소개팅 상대와 헤어짐, 45세에 소개팅 상대와 다시 만남
      [...jian, 'returned-partner:none', 'returned-rain-ex:hold', RETURNED_AGAIN],
      [...jian, REUNION_DATING_FACTS[0], 'returned-partner:haewon', 'returned-confess:break'],
      [...jian, REUNION_DATING_FACTS[0], 'returned-partner:haewon', 'returned-rain-partner:let', RETURNED_AGAIN],
      [...jian, ...blind(['weekend', 'yes'], ['relationship', 'dating']), 'returned-partner:blind', 'returned-confess:break'],
      [...jian, REUNION_DATING_FACTS[0], 'returned-partner:haewon', 'returned-confess:stay'],
      [...blind(['weekend', 'yes'], ['relationship', 'dating'], ['april', 'end']), 'returned-cafe:go', 'returned-rain-ex:hold', RETURNED_AGAIN]];
    for (const facts of cases) {
      // lifeStoryBundle.ts가 부르는 그대로: 어떤 이야기에서든 새 연애가 막히면 사귀는 중이다
      const blocked = ['romance-running', 'romance-reunion', 'blind-date'].some(story =>
        !canStartRelationship(story, facts, blindDateRelationship(facts) === 'dating'));
      expect(blocked, facts.join(',')).toBe(datingNow(facts));
    }
  });
});

describe('근속 한 달 카드(1회차 재주행 가5)', () => {
  const MONTH_CARDS = ['overtime-pay', 'tip', 'bonus', 'tax-refund'];
  it('명세서·성과급·「지난번에도」 카드는 근속 한 달 조건이 있다', () => {
    const pool = new Map(newStoryPool().map(e => [e.card.id, e]));
    for (const id of MONTH_CARDS) expect(pool.get(id)?.tenure, id).toBe('month');
  });

  /** 그 카드가 후보에 드는 첫날과 입사한 날 사이의 달력 날 */
  const firstGap = (a: Account, world: GameWorld, last: number, id: string, joined: number) => {
    const days = daysOf(a, world, last, id, joined);
    return days.length ? world.calendar.epochDayOf(days[0]!) - world.calendar.epochDayOf(joined) : undefined;
  };

  it('29세 첫 직장은 장의 첫날이 입사한 날이고, 야근 수당은 30일 뒤부터 뜬다', () => {
    const { a, world, last } = setup(29);
    expect(joinedDayThisAge(a)).toBe(a.startDay);
    const gap = firstGap(a, world, last, 'overtime-pay', a.startDay)!;
    expect(gap).toBeGreaterThanOrEqual(LIFE_CARD_TENURE_DAYS);
    expect(gap).toBeLessThan(LIFE_CARD_TENURE_DAYS + 5);
  });

  it('나이 중간에 옮긴 직장은 옮긴 날부터 30일을 센다. 앞 나이부터 다닌 직장은 바로 뜬다', () => {
    const before = setup(35);
    expect(joinedDayThisAge(before.a)).toBeUndefined();
    expect(daysOf(before.a, before.world, before.last, 'overtime-pay', before.a.startDay, before.a.startDay + 2).length).toBeGreaterThan(0);
    const { a, world, last } = setup(35);
    const joined = a.startDay + 40;
    a.employment = { version: 1, applications: [], completedTradingDays: 0, history: [
      { mode: 'unemployed', age: 35, at: { day: a.startDay + 20, minute: 600 }, date: world.calendar.dateOf(a.startDay + 20) },
      { mode: 'employed', employer: { ...FIRST_EMPLOYER, id: 'next-office' }, age: 35, at: { day: joined, minute: 600 },
        date: world.calendar.dateOf(joined) },
    ] } as unknown as Account['employment'];
    expect(joinedDayThisAge(a)).toBe(joined);
    expect(firstGap(a, world, last, 'overtime-pay', joined)).toBeGreaterThanOrEqual(LIFE_CARD_TENURE_DAYS);
    // 근속 조건이 없는 재직 카드는 옮긴 날부터 뜬다
    expect(daysOf(a, world, last, 'wrong-chat', joined, joined + 2).length).toBeGreaterThan(0);
  });
});

describe('안 나온 카드부터, 한 나이에 한 번(1회차 재주행 가4)', () => {
  it('앞선 나이에 본 카드는 오늘 뽑을 수 있는 안 본 카드가 있으면 뽑히지 않는다', () => {
    const { a, world, last } = setup(45);
    let checked = 0;
    for (let day = a.startDay + 3; day <= last && checked < 20; day += 7) {
      const t = { day, minute: MORNING };
      a.lifeCardLog = { seen: [], picked: [], here: [] };
      const all = newStoryCandidates(a, world, t);
      // 그날만의 카드가 있는 날은 그 카드가 먼저다
      if (all.length < 2 || all.some(c => c.always)) continue;
      // 하나만 빼고 모두 본 카드로 둔다: 남은 한 장이 뽑힌다
      const keep = all[checked % all.length]!;
      a.lifeCardLog = { seen: all.filter(c => c !== keep).map(c => c.id), picked: [], here: [] };
      expect(drawNewStoryCard(a, world, t)?.id, world.calendar.dateOf(day)).toBe(keep.id);
      // 모두 봤으면 본 카드에서 다시 뽑는다
      a.lifeCardLog = { seen: all.map(c => c.id), picked: [], here: [] };
      expect(all.map(c => c.id)).toContain(drawNewStoryCard(a, world, t)?.id);
      checked++;
    }
    expect(checked).toBeGreaterThan(10);
  });

  it('그날만의 카드(명절·연말·환급)가 아니면 한 나이에 한 번이다', () => {
    const { a, world, last } = setup(45);
    a.lifeCardLog!.here.push({ card: 'chicken', day: a.startDay });
    expect(daysOf(a, world, last, 'chicken')).toEqual([]);
    const festival = setup(29);
    const days = daysOf(festival.a, festival.world, festival.last, 'festival');
    expect(days.length).toBeGreaterThan(0);
    festival.a.lifeCardLog!.here.push({ card: 'festival', day: days[0]! });
    expect(daysOf(festival.a, festival.world, festival.last, 'festival', days[0]! + 100).length).toBeGreaterThan(0);
  });
});

describe('55·67세 늦은 나이 카드(#50)', () => {
  const monthOf = (world: GameWorld, day: number) => Number(world.calendar.dateOf(day).slice(5, 7));
  const firstDayIn = (a: Account, world: GameWorld, last: number, month: number) => {
    for (let day = a.startDay; day <= last; day++) if (monthOf(world, day) === month) return day;
    throw new Error(`${month}월이 없다`);
  };

  it('텃밭의 뒤 카드는 「신청한다」를 고른 판에만 40~65거래일 뒤에 열린다', () => {
    const follow = LIFE_CARDS_V3.find(c => c.id === 'garden-stranger')!.follows!;
    expect(follow).toEqual({ card: 'garden-plot', choice: 0, span: 'chapter', minDays: 40, maxDays: 65 });
    const none = setup(55);
    expect(daysOf(none.a, none.world, none.last, 'garden-stranger')).toEqual([]);
    for (const choice of [0, 1] as const) {
      const { a, world, last } = setup(55);
      const day = firstDayIn(a, world, last, 3) + 5;
      a.lifeCardLog!.here.push({ card: 'garden-plot', day, choice, chosen: day });
      const days = daysOf(a, world, last, 'garden-stranger');
      if (choice === 1) {
        expect(days).toEqual([]);
        continue;
      }
      expect(days.length).toBeGreaterThan(0);
      expect(Math.min(...days)).toBeGreaterThanOrEqual(day + 40);
      expect(Math.max(...days)).toBeLessThanOrEqual(day + 65);
    }
  });

  it('텃밭 카드는 3~4월에만 뜨고 뒤 카드가 뜰 거래일이 남는다', () => {
    const { a, world, last } = setup(55);
    const days = daysOf(a, world, last, 'garden-plot');
    expect(days.length).toBeGreaterThan(0);
    for (const day of days) expect([3, 4]).toContain(monthOf(world, day));
  });

  it('3번 출구 약속은 재직 중에도 점심에 열리고, 비·눈이 오는 날은 쉰다', () => {
    expect(lifeCardTimeFits('exit-three', 11 * 60 + 59, true)).toBe(false);
    expect(lifeCardTimeFits('exit-three', 12 * 60 + 30, true)).toBe(true);
    expect(lifeCardTimeFits('exit-three', 13 * 60, true)).toBe(false);
    expect(lifeCardTimeFits('exit-three', 12 * 60 + 30, false)).toBe(true);
    const { a, world, last } = setup(55);
    for (const day of daysOf(a, world, last, 'exit-three')) {
      expect(['clear', 'cloudy']).toContain(conditionsFor(a, world, { day, minute: MORNING }).weather);
    }
  });

  it.each(['exit-three', 'phone-face-down', 'moving-rice-cake', 'photo-booth'])(
    '%s: 55·67세에 뜨고, 55세에 봤으면 67세에는 다시 뜨지 않는다', id => {
      for (const age of [55, 67]) {
        const fresh = setup(age);
        expect(daysOf(fresh.a, fresh.world, fresh.last, id).length, String(age)).toBeGreaterThan(0);
      }
      const from = setup(55);
      from.a.lifeCardLog!.here.push({ card: id, day: from.a.startDay + 30, choice: 0, chosen: from.a.startDay + 30 });
      const next = setup(67);
      carryLifeCardLog(from.a, next.a, next.world.calendar, false);
      expect(daysOf(next.a, next.world, next.last, id)).toEqual([]);
    });

  it.each([
    ['paper-plane', [3, 4, 5, 6, 7, 8, 9, 10, 11]],
    ['janggi-coffee', [3, 4, 5, 6, 7, 8, 9, 10, 11]],
    ['vending-two', [3, 4, 5, 6, 7, 8, 9, 10, 11]],
    ['crossing-flag', [3, 4, 5, 6, 9, 10, 11, 12]],
  ] as const)('%s: 정한 달의 비·눈이 오지 않는 날에만 뜬다', (id, months) => {
    const { a, world, last } = setup(67);
    const shown = new Set(daysOf(a, world, last, id));
    let wet = 0;
    for (let day = a.startDay; day <= last; day++) {
      const { weather } = conditionsFor(a, world, { day, minute: MORNING });
      const fits = (months as readonly number[]).includes(monthOf(world, day)) && (weather === 'clear' || weather === 'cloudy');
      if (!fits) expect(shown.has(day), `${world.calendar.dateOf(day)} ${weather}`).toBe(false);
      if ((months as readonly number[]).includes(monthOf(world, day)) && !fits) wet++;
    }
    expect(shown.size).toBeGreaterThan(0);
    // 정한 달 안에도 비·눈이 와서 빠지는 날이 있다
    expect(wet).toBeGreaterThan(0);
  });

  it('해 있는 낮(daytime) 카드는 일하지 않는 판의 10:00~16:30에만 맞는다', () => {
    for (const id of ['paper-plane', 'janggi-coffee', 'vending-two']) {
      expect(LIFE_CARD_TIMES[id]?.time, id).toBe('daytime');
      expect(lifeCardTimeFits(id, 9 * 60 + 59, false), id).toBe(false);
      expect(lifeCardTimeFits(id, 10 * 60, false), id).toBe(true);
      expect(lifeCardTimeFits(id, 16 * 60 + 29, false), id).toBe(true);
      expect(lifeCardTimeFits(id, 16 * 60 + 30, false), id).toBe(false);
      expect(lifeCardTimeFits(id, 18 * 60 + 20, false), id).toBe(false);
    }
  });
});
