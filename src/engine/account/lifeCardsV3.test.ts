// 새 판(life-v3) 생활 카드의 추첨 조건. 기존 판의 고정값은 lifeCardsLegacy.test.ts에 있다.
import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../../data/holidays.ts';
import { seededLifeMarketsV3 } from '../../data/lifeMarkets.ts';
import { LIFE_CARD_TENURE_DAYS, LIFE_CARDS_V3 } from '../../data/lifeCardsV3.ts';
import { FIRST_EMPLOYER } from '../../data/employment.ts';
import { REUNION_DATING_FACTS, RUNNING_DATING_FACTS, RUNNING_ENDED } from '../../data/romanceStoryCopy.ts';
import { blindDateFactId, blindDateRelationship, retirementWalkOpenings } from '../blindDateWindows.ts';
import { chapterDeadline, LIFE_AGES } from '../chapterLife.ts';
import { openChapterMarket } from '../chapterMarket.ts';
import { datingNow, RETURNED_AGAIN, RETURNED_PARTNER_ENDED } from '../datingNow.ts';
import { newAccount, sync, type Account, type GameWorld } from '../player.ts';
import { canStartRelationship } from '../romanceRelationships.ts';
import { carryLifeCardLog, type LifeCardLog } from './lifeCardLog.ts';
import { chooseCard } from './lifeCards.ts';
import {
  drawNewStoryCard, followUpLeadDays, joinedDayThisAge, MAX_SHOWS_PER_AGE, newStoryBlockOpens, newStoryCandidates, newStoryChanceDay,
  newStoryPool,
} from './lifeCardsV3Draw.ts';
import { runLifeCards, type CardRunAge } from '../../tools/lifeCardRun.ts';
import { LIFE_CARD_TIMES } from '../../data/lifeCardTimes.ts';
import { lifeCardTimeFits } from './lifeCardTime.ts';
import { conditionsFor } from './valuation.ts';
import { lifeChoicesShort } from '../../ui/lifeCardShortfall.ts';

const SEED = '0123456789abcdef0123456789abcdef';
const OTHER_SEED = 'fedcba9876543210fedcba9876543210';
const MORNING = 9 * 60;

function setup(age: number, log: Partial<LifeCardLog> = {}, seed = SEED) {
  const i = LIFE_AGES.indexOf(age as never);
  const market = seededLifeMarketsV3(seed)[i]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const a = newAccount(world, market.entryDate);
  a.lifeEventAge = age;
  const last = chapterDeadline(world.calendar, a.startDay).day;
  a.lifeEventDays = last - a.startDay + 1;
  a.retired = age === 67;
  a.lifeCardLog = { seen: [], picked: [], here: [], ...log };
  return { a, world, last };
}

/** 이 나이의 거래일 가운데 그 카드가 후보에 드는 날 */
function daysOf(a: Account, world: GameWorld, last: number, id: string, from = a.startDay, to = last): number[] {
  const out: number[] = [];
  for (let day = from; day <= to; day++) {
    if (newStoryCandidates(a, world, { day, minute: MORNING }).some(c => c.id === id)) out.push(day);
  }
  return out;
}

const carBought = (a: Account, day: number) => { a.forks = [{ id: 'buy-car', day, pending: false, choice: 'yes' }]; };

// 한 인생을 끝까지 돌리는 데 오래 걸려 시드마다 한 번만 계산한다. 함께 쓰는 결과이므로 검사에서 고치지 않는다
const lifeRuns = new Map<string, CardRunAge[]>();
function lifeRun(seed: string): CardRunAge[] {
  let run = lifeRuns.get(seed);
  if (!run) lifeRuns.set(seed, run = runLifeCards(seededLifeMarketsV3(seed), seed, { forkYes: 0.5, dating: () => true }));
  return run;
}

describe('새 판 생활 카드 조건', () => {
  it('그 나이 범위의 카드만 후보에 든다', () => {
    for (const age of [29, 67]) {
      const { a, world, last } = setup(age);
      const ranges = new Map(newStoryPool().map(e => [e.card.id, e.ages]));
      const seen = new Set<string>();
      for (let day = a.startDay; day <= last; day += 3) {
        for (const c of newStoryCandidates(a, world, { day, minute: MORNING })) seen.add(c.id);
      }
      expect(seen.size).toBeGreaterThan(10);
      for (const id of seen) expect(ranges.get(id)).toContain(age);
    }
  });

  it('명절 카드는 67세에 뜨지 않는다(이야기 5의 서랍 카드가 뜨는 해)', () => {
    // 명절 날짜가 있는 해는 holidays.ts에 든 해뿐이라, 나이 범위에서 먼저 닫는다
    expect(newStoryPool().find(e => e.card.id === 'festival')?.ages).not.toContain(67);
    for (const [age, expected] of [[29, true], [67, false]] as const) {
      const { a, world, last } = setup(age);
      expect(daysOf(a, world, last, 'festival').length > 0, String(age)).toBe(expected);
    }
  });

  it('평생 한 번 카드는 앞선 나이에 봤으면 다시 뜨지 않는다', () => {
    const fresh = setup(35);
    expect(daysOf(fresh.a, fresh.world, fresh.last, 'gray-hair').length).toBeGreaterThan(0);
    const again = setup(35, { seen: ['gray-hair'] });
    expect(daysOf(again.a, again.world, again.last, 'gray-hair')).toEqual([]);
  });

  it('한 나이 한 번 카드는 그 나이에 한 번만, 다음 나이에는 다시 뜬다', () => {
    const { a, world, last } = setup(67);
    expect(daysOf(a, world, last, 'driverless-bus').length).toBeGreaterThan(0);
    a.lifeCardLog!.here.push({ card: 'driverless-bus', day: a.startDay });
    expect(daysOf(a, world, last, 'driverless-bus')).toEqual([]);
  });

  it('차 조건: 있음·없음·앞선 나이에 산 차', () => {
    const none = setup(45);
    expect(daysOf(none.a, none.world, none.last, 'parking-ticket')).toEqual([]);
    expect(daysOf(none.a, none.world, none.last, 'auto-taxi').length).toBeGreaterThan(0);
    expect(daysOf(none.a, none.world, none.last, 'car-inspection')).toEqual([]);

    // 이 나이에 산 차: 주차 딱지는 뜨고 차 없는 카드는 막히지만 정기 검사는 아직이다
    const now = setup(45);
    carBought(now.a, now.a.startDay);
    expect(daysOf(now.a, now.world, now.last, 'parking-ticket').length).toBeGreaterThan(0);
    expect(daysOf(now.a, now.world, now.last, 'auto-taxi')).toEqual([]);
    expect(daysOf(now.a, now.world, now.last, 'car-inspection')).toEqual([]);

    const before = setup(45, { carAge: 35 });
    carBought(before.a, before.a.startDay);
    expect(daysOf(before.a, before.world, before.last, 'car-inspection').length).toBeGreaterThan(0);
  });

  it('묻는 중이거나 미룬 차 갈림길은 차가 없는 판이다', () => {
    const { a, world, last } = setup(45);
    a.forks = [{ id: 'buy-car', day: a.startDay, pending: true }];
    expect(daysOf(a, world, last, 'parking-ticket')).toEqual([]);
    a.forks = [{ id: 'buy-car', day: a.startDay, pending: false, choice: 'no', askAfter: a.startDay + 40 }];
    expect(daysOf(a, world, last, 'parking-ticket')).toEqual([]);
    const to = setup(55).a;
    carryLifeCardLog(a, to, setup(55).world.calendar, false);
    expect(to.lifeCardLog!.carAge).toBeUndefined();
  });

  it('나이를 넘길 때 산 차의 나이를 남긴다', () => {
    const from = setup(35);
    carBought(from.a, from.a.startDay + 3);
    const next = setup(45);
    carryLifeCardLog(from.a, next.a, next.world.calendar, false);
    expect(next.a.lifeCardLog!.carAge).toBe(35);
  });

  it('기념일 카드는 지금 사귀는 중일 때만 뜬다', () => {
    const alone = setup(45);
    expect(daysOf(alone.a, alone.world, alone.last, 'anniversary-alert')).toEqual([]);
    const dating = setup(45, { partner: true });
    expect(daysOf(dating.a, dating.world, dating.last, 'anniversary-alert').length).toBeGreaterThan(0);
  });

  it('이 나이에 새로 들어간 직장이면 근속 카드가 뜨지 않는다', () => {
    const stay = setup(35);
    expect(daysOf(stay.a, stay.world, stay.last, 'annual-leave-pay').length).toBeGreaterThan(0);
    const moved = setup(35);
    const at = { day: moved.a.startDay, minute: MORNING };
    moved.a.employment = { version: 1, applications: [], completedTradingDays: 0,
      history: [{ mode: 'employed', age: 35, at, date: moved.world.calendar.dateOf(at.day) } as never] };
    expect(daysOf(moved.a, moved.world, moved.last, 'annual-leave-pay')).toEqual([]);
  });

  it('앞 카드를 놓쳤으면 같은 나이의 뒤 카드가 열리지 않는다', () => {
    const { a, world, last } = setup(55);
    const day = a.startDay + 10;
    a.lifeCardLog!.here.push({ card: 'house-robot-trial', day });
    expect(daysOf(a, world, last, 'robot-fridge')).toEqual([]);
  });

  it('나이를 넘을 때 직접 고른 선택만 뒤 카드 기록으로 남고, 놓친 카드도 본 것으로 친다', () => {
    const from = setup(29);
    from.a.lifeCardLog!.here.push(
      { card: 'first-checkup', day: from.a.startDay + 5, choice: 0, chosen: from.a.startDay + 5 },
      { card: 'friend-moving', day: from.a.startDay + 9 },
    );
    const next = setup(35);
    carryLifeCardLog(from.a, next.a, next.world.calendar, true);
    expect(next.a.lifeCardLog).toMatchObject({ seen: ['first-checkup', 'friend-moving'], picked: ['first-checkup:0'], partner: true, here: [] });
    const later = LIFE_CARDS_V3.filter(c => c.follows?.span === 'later' && c.follows.card === 'first-checkup');
    const opened = later.filter(c => c.follows!.choice === 0).map(c => c.id);
    const closed = later.filter(c => c.follows!.choice === 1).map(c => c.id);
    expect(opened.length).toBeGreaterThan(0);
    const reachable = new Set<string>();
    for (let day = next.a.startDay; day <= next.last; day += 2) {
      for (const c of newStoryCandidates(next.a, next.world, { day, minute: MORNING })) reachable.add(c.id);
    }
    for (const id of opened.filter(id => LIFE_CARDS_V3.find(c => c.id === id)!.ages.includes(35))) expect(reachable).toContain(id);
    for (const id of closed) expect(reachable).not.toContain(id);
    for (const id of LIFE_CARDS_V3.filter(c => c.follows?.card === 'friend-moving').map(c => c.id)) expect(reachable).not.toContain(id);
  });

  it('고른 선택에 따라 다른 뒤 카드가 열린다', () => {
    for (const [choice, open, shut] of [[1, 'new-hire-thanks', 'new-hire-cat'], [0, 'new-hire-cat', 'new-hire-thanks']] as const) {
      const { a, world, last } = setup(35);
      const day = a.startDay + 30;
      a.lifeCardLog!.here.push({ card: 'new-hire-mistake', day, choice, chosen: day });
      const follow = LIFE_CARDS_V3.find(c => c.id === open)!.follows!;
      const days = daysOf(a, world, last, open);
      expect(days.length).toBeGreaterThan(0);
      expect(Math.min(...days)).toBeGreaterThanOrEqual(day + follow.minDays!);
      expect(Math.max(...days)).toBeLessThanOrEqual(day + follow.maxDays!);
      expect(daysOf(a, world, last, shut)).toEqual([]);
    }
  });

  it('창이 열린 뒤 카드는 다른 카드보다 먼저 뽑힌다', () => {
    const { a, world } = setup(55);
    const day = a.startDay + 10;
    a.lifeCardLog!.here.push({ card: 'house-robot-trial', day, choice: 0, chosen: day });
    let shown = 0;
    for (let d = day + 20; d <= day + 25; d++) {
      const t = { day: d, minute: MORNING };
      // 명절·연말정산처럼 그날만의 카드(always)는 지금처럼 가장 먼저 뜬다
      const always = newStoryCandidates(a, world, t).filter(c => c.always).map(c => c.id);
      const drawn = drawNewStoryCard(a, world, t)!.id;
      if (always.length) expect(always).toContain(drawn);
      else { expect(drawn).toBe('robot-fridge'); shown++; break; }
      a.lifeCardLog!.here.push({ card: drawn, day: d });
    }
    expect(shown).toBe(1);
  });

  it('좁은 창의 뒤 카드도 그 창 안의 카드 날에 실제로 뜬다', () => {
    for (const offset of [10, 37, 101]) {
      const { a, world, last } = setup(55);
      const day = a.startDay + offset;
      a.lifeCardLog!.here.push({ card: 'house-robot-trial', day, choice: 0, chosen: day });
      sync(a, world, { day: last, minute: 18 * 60 });
      const shown = a.lifeCardLog!.here.filter(e => e.card === 'robot-fridge');
      expect(shown).toHaveLength(1);
      expect(shown[0]!.day - day).toBeGreaterThanOrEqual(20);
      expect(shown[0]!.day - day).toBeLessThanOrEqual(25);
    }
  });

  it('현금이 모자라도 임플란트 카드는 기존 확인 카드처럼 돈을 빼고 넘어간다', () => {
    const { a, world, last } = setup(55);
    a.cash = 0;
    const day = a.startDay + 10;
    a.lifeCardLog!.here.push({ card: 'molar-crack', day, choice: 1, chosen: day });
    // 창(30~110거래일) 끝까지만 간다. 오래된 카드는 결산에서 a.cards에서 덜어 낸다
    sync(a, world, { day: Math.min(last, day + 111), minute: 18 * 60 });
    const shown = a.cards.filter(c => c.card === 'molar-again');
    expect(shown).toHaveLength(1);
    expect(shown[0]!.pending).toBeFalsy();
    const paid = a.ledger.filter(e => e.kind === 'card' && e.card === 'molar-again');
    expect(paid).toEqual([expect.objectContaining({ day: shown[0]!.day, amount: -1500000, note: '임플란트' })]);
  });

  describe('중고 모니터를 파는 카드는 29세에 모니터를 직접 골라 산 판에서만 뜬다', () => {
    // 29세 둘째 주 출근길의 모니터 이야기(1주차 이야기 흐름)에서 고른 답이 lifeCardLog를 거쳐 35·45세로 넘어간다
    const play = (pick: 0 | 1 | 'none' | 'auto') => {
      const young = setup(29);
      young.a.firstDayDinner = young.a.firstWeekStories = true;
      const day = young.a.startDay + 6;
      sync(young.a, young.world, { day, minute: 18 * 60 });
      let monitor = young.a.cards.find(c => c.card === 'secondhand-monitor')!;
      expect(monitor).toMatchObject({ day, pending: true });
      if (pick === 'auto') {
        // 저절로 정해지는 일반 선택 카드 자리에 둔다: 다음 날 아침 missCards가 고른다
        young.a.cards = young.a.cards.filter(c => c !== monitor);
        monitor = { ...monitor, day: day + 1, key: `auto:${monitor.key}` };
        young.a.cards.push(monitor);
        young.a.lifeCardLog!.here.push({ card: monitor.card, day: monitor.day });
        sync(young.a, young.world, { day: day + 2, minute: MORNING });
        expect(monitor).toMatchObject({ pending: false, missed: true, choice: expect.any(Number) });
      } else if (pick !== 'none') {
        expect(chooseCard(young.a, monitor.key, pick, { day, minute: 18 * 60 })).toBe(true);
      }
      // 산 판은 나이 끝까지 간다: 결산이 a.cards에서 오래된 카드를 덜어 내도 기록은 남는다
      if (pick === 0) {
        sync(young.a, young.world, { day: young.last, minute: 18 * 60 });
        expect(young.a.cards.some(c => c.card === 'secondhand-monitor')).toBe(false);
      }
      const mid = setup(35);
      carryLifeCardLog(young.a, mid.a, mid.world.calendar, false);
      const late = setup(45);
      carryLifeCardLog(mid.a, late.a, late.world.calendar, false);
      return {
        picked: late.a.lifeCardLog!.picked,
        at35: daysOf(mid.a, mid.world, mid.last, 'secondhand').length,
        at45: daysOf(late.a, late.world, late.last, 'secondhand').length,
      };
    };

    it('산 판에는 35·45세에 뜬다', () => {
      const bought = play(0);
      expect(bought.picked).toContain('secondhand-monitor:0');
      expect(bought.at35).toBeGreaterThan(0);
      expect(bought.at45).toBeGreaterThan(0);
    });

    it.each([1, 'none', 'auto'] as const)('직접 골라 사지 않은 판(%s)에는 뜨지 않는다', pick => {
      const r = play(pick);
      expect(r.picked, String(pick)).not.toContain('secondhand-monitor:0');
      expect([r.at35, r.at45], String(pick)).toEqual([0, 0]);
    });

    it('카드를 못 본 판과 이미 판 판에는 뜨지 않는다', () => {
      // 카드를 못 본 판(29세 기록이 없는 판)
      const unseen = setup(35);
      expect(daysOf(unseen.a, unseen.world, unseen.last, 'secondhand')).toEqual([]);
      // 같은 모니터는 한 번만 판다
      const sold = setup(45, { seen: ['secondhand-monitor', 'secondhand'], picked: ['secondhand-monitor:0'] });
      expect(daysOf(sold.a, sold.world, sold.last, 'secondhand')).toEqual([]);
    });
  });

  it('퇴근길 지하철 카드는 재직 중에만 뜬다', () => {
    const at = (a: Account, world: GameWorld, mode: 'unemployed' | 'investor' | 'retired') => {
      const t = { day: a.startDay, minute: MORNING };
      a.employment = { version: 1, applications: [], completedTradingDays: 0,
        history: [{ mode, age: a.lifeEventAge, at: t, date: world.calendar.dateOf(t.day) } as never] };
    };
    const working = setup(35);
    expect(daysOf(working.a, working.world, working.last, 'phone').length).toBeGreaterThan(0);
    for (const mode of ['unemployed', 'investor', 'retired'] as const) {
      const off = setup(45);
      at(off.a, off.world, mode);
      expect(daysOf(off.a, off.world, off.last, 'phone'), mode).toEqual([]);
    }
    // 55세에 은퇴로 넘어간 판(retired 표시만 있는 판)
    const retired = setup(55);
    retired.a.retired = true;
    expect(daysOf(retired.a, retired.world, retired.last, 'phone')).toEqual([]);
  });

  it('뒤 카드가 있는 앞 카드는 뒤 카드가 뜰 거래일이 남을 때만 뽑힌다', () => {
    const { a, world, last } = setup(55);
    const lead = followUpLeadDays('house-robot-trial')!;
    expect(lead).toBe(20 + 20);
    const days = daysOf(a, world, last, 'house-robot-trial');
    expect(days.length).toBeGreaterThan(0);
    expect(Math.max(...days)).toBeLessThanOrEqual(last - lead);
  });
});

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

describe('새 판 한 인생', () => {
  it.each([OTHER_SEED, SEED])('한 인생에서 같은 카드는 그날만의 카드가 아니면 한 나이에 한 번이다(시드 %s)', seed => {
    const pool = new Map(newStoryPool().map(e => [e.card.id, e]));
    const run = lifeRun(seed);
    for (const r of run) {
      const counts = new Map<string, number>();
      for (const e of r.account.lifeCardLog!.here) counts.set(e.card, (counts.get(e.card) ?? 0) + 1);
      for (const [id, n] of counts) if (pool.get(id) && !pool.get(id)!.card.always)
        expect(n, `${seed} ${r.age}세 ${id}`).toBe(1);
    }
  });

  it('한 나이에 같은 카드는 세 번 이하, 한 번 카드는 규칙대로 뜬다', () => {
    const once = new Map(newStoryPool().filter(e => e.once).map(e => [e.card.id, e.once!]));
    const life = new Set<string>();
    const run = lifeRun(OTHER_SEED);
    for (const r of run) {
      const here = r.account.lifeCardLog!.here;
      const counts = new Map<string, number>();
      for (const e of here) counts.set(e.card, (counts.get(e.card) ?? 0) + 1);
      for (const [id, n] of counts) {
        expect(n, `${r.age}세 ${id}`).toBeLessThanOrEqual(MAX_SHOWS_PER_AGE);
        if (once.has(id)) expect(n, `${r.age}세 ${id}`).toBe(1);
        if (once.get(id) === 'life') {
          expect(life.has(id), `${r.age}세 ${id}`).toBe(false);
          life.add(id);
        }
      }
      expect(here.map(e => e.card)).toEqual(r.cards.filter(c => c.day >= r.startDay).map(c => c.card));
    }
  });

  it('같은 시드는 같은 카드, 저장했다 다시 열어도 같은 카드가 뜬다', () => {
    const one = setup(35);
    const two = setup(35);
    const mid = one.a.startDay + 120;
    sync(one.a, one.world, { day: mid, minute: 12 * 60 });
    sync(two.a, two.world, { day: mid, minute: 12 * 60 });
    const reopened = JSON.parse(JSON.stringify(two.a)) as Account;
    sync(one.a, one.world, { day: one.last, minute: 18 * 60 });
    sync(reopened, two.world, { day: two.last, minute: 18 * 60 });
    expect(reopened.lifeCardLog!.here.length).toBeGreaterThan(30);
    expect(reopened.lifeCardLog).toEqual(one.a.lifeCardLog);
    expect(reopened.cash).toBe(one.a.cash);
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

describe('한 해에 고르게 뽑기(#50)', () => {
  const pool = new Map(newStoryPool().map(e => [e.card.id, e]));

  it.each([SEED, OTHER_SEED])('한 인생에서 카드 없는 기간이 길지 않고 빈 달이 없다(시드 %s)', seed => {
    const run = lifeRun(seed);
    for (const r of run) {
      // 55세 산책(회사에 다니는 판 19:00, 떠난 판 09:00)이 열릴 수 있는 날에는 그 앞뒤 60분에 생활 카드를 띄우지 않는다(#50)
      const walks = retirementWalkOpenings(r.age, r.startDay, chapterDeadline(r.world.calendar, r.startDay), r.world.calendar);
      expect(walks.length > 0, `${seed} ${r.age}세 산책`).toBe(r.age === 55);
      for (const walk of walks) {
        for (const c of r.account.cards.filter(c => c.day === walk.day)) {
          expect(Math.abs(c.minute - walk.minute), `${seed} ${c.card} ${r.world.calendar.dateOf(c.day)}`).toBeGreaterThanOrEqual(60);
        }
      }
      const days = r.account.lifeCardLog!.here.filter(e => pool.has(e.card)).map(e => e.day - r.startDay);
      let gap = 0;
      let prev = -1;
      for (const day of [...days, r.days]) {
        gap = Math.max(gap, day - prev - 1);
        prev = day;
      }
      // 45세도 가을·연말 카드(13-midlife-cards)가 들어와 다른 나이와 같은 기준이다(측정: handoff/features/v2-1-playthrough-fixes.md)
      expect(gap, `${seed} ${r.age}세`).toBeLessThanOrEqual(20);
      const months = new Map<string, number>();
      // 장의 마지막 달(다음 해 1월)은 며칠뿐이라 뺀다
      for (let o = 0; o < r.days - 10; o++) months.set(r.world.calendar.dateOf(r.startDay + o).slice(0, 7), 0);
      for (const day of days) {
        const month = r.world.calendar.dateOf(r.startDay + day).slice(0, 7);
        if (months.has(month)) months.set(month, months.get(month)! + 1);
      }
      for (const [month, n] of months) expect(n, `${seed} ${r.age}세 ${month}`).toBeGreaterThan(0);
    }
  });

  it('두 묶음을 내리 쉬면 다음 묶음에는 띄운다', () => {
    const { a, world } = setup(29);
    const blockStart = a.startDay + 10;
    expect(newStoryBlockOpens(a, world, blockStart, 5)).toBe(true);
    // 앞 묶음에 카드가 떴으면 남은 카드와 기간으로 정한다. 같은 상태면 같은 답이다
    a.lifeCardLog!.here.push({ card: 'umbrella', day: blockStart - 2 });
    const first = newStoryBlockOpens(a, world, blockStart, 5);
    expect(newStoryBlockOpens(a, world, blockStart, 5)).toBe(first);
    // 묶음 안에서 뜬 카드는 그 묶음의 답을 바꾸지 않는다
    a.lifeCardLog!.here.push({ card: 'tip', day: blockStart + 1 });
    expect(newStoryBlockOpens(a, world, blockStart, 5)).toBe(first);
  });

  it('뽑을 카드가 없으면 쉬고, 달이 곧 끝나는 카드가 남았으면 띄운다', () => {
    const { a, world, last } = setup(55);
    const monthOf = (day: number) => Number(world.calendar.dateOf(day).slice(5, 7));
    // 4월 끝 무렵의 묶음: 그 뒤 열 거래일 안에 3·4월이 끝난다
    let blockStart = a.startDay;
    while (!(monthOf(blockStart) === 4 && monthOf(blockStart + 10) !== 4)) blockStart += 5;
    expect(blockStart).toBeLessThan(last);
    const everythingElse = newStoryPool().map(e => e.card.id).filter(id => id !== 'garden-plot');
    a.lifeCardLog!.here.push(...everythingElse.map(card => ({ card, day: blockStart - 1 })));
    expect(newStoryBlockOpens(a, world, blockStart, 5)).toBe(true);
    a.lifeCardLog!.here.push({ card: 'garden-plot', day: blockStart - 1 });
    expect(newStoryBlockOpens(a, world, blockStart, 5)).toBe(false);
  });

  it('비 오는 날은 비 카드가 뜰 날로 먼저 잡고, 그날은 비 카드를 먼저 뽑는다', () => {
    const { a, world, last } = setup(29);
    let rainy: number | undefined;
    for (let day = a.startDay; day <= last && rainy === undefined; day++)
      if (conditionsFor(a, world, { day, minute: MORNING }).weather === 'rain' &&
        newStoryCandidates(a, world, { day, minute: MORNING }).some(c => c.id === 'umbrella')) rainy = day;
    expect(rainy).toBeDefined();
    expect(newStoryChanceDay(a, world, rainy!, rainy!)).toBe(true);
    const card = drawNewStoryCard(a, world, { day: rainy!, minute: MORNING })!;
    expect(card.when?.weather, card.id).toContain('rain');
    // 비 카드를 이미 본 나이에는 그날을 따로 잡지 않는다
    a.lifeCardLog!.here.push(...newStoryPool().filter(e => e.card.when?.weather).map(e => ({ card: e.card.id, day: a.startDay })));
    expect(newStoryChanceDay(a, world, rainy!, rainy!)).toBe(false);
  });
});

describe('만나는 사람이 있는 판의 카드(3회차 재주행 15번)', () => {
  const PARTNER_CARDS = ['partner-blue-number', 'partner-toothbrush', 'partner-one-glasses', 'partner-bench'] as const;
  const monthOf = (world: GameWorld, day: number) => Number(world.calendar.dateOf(day).slice(5, 7));
  const cardOf = (id: string) => LIFE_CARDS_V3.find(c => c.id === id)!;

  // 한 장을 한 번만 훑어 네 장이 후보에 든 날을 모은다(카드마다 다시 훑으면 느리다)
  const partnerDays = (age: number, log: Partial<LifeCardLog>) => {
    const { a, world, last } = setup(age, log);
    const out = new Map<string, number[]>(PARTNER_CARDS.map(id => [id, []]));
    for (let day = a.startDay; day <= last; day++) {
      for (const c of newStoryCandidates(a, world, { day, minute: MORNING })) out.get(c.id)?.push(day);
    }
    return out;
  };

  it('교제하지 않는 판에는 뜨지 않고, 교제 중인 판에는 그 나이에 뜬다', () => {
    for (const id of PARTNER_CARDS) {
      expect(cardOf(id).partner, id).toBe('dating');
      expect(cardOf(id).once, id).toBe('chapter');
    }
    for (const age of [35, 45, 55, 67] as const) {
      const alone = partnerDays(age, {});
      const dating = partnerDays(age, { partner: true });
      for (const id of PARTNER_CARDS) {
        expect(alone.get(id), `${id} ${age} 혼자`).toEqual([]);
        if (cardOf(id).ages.includes(age)) expect(dating.get(id)!.length, `${id} ${age} 교제`).toBeGreaterThan(0);
      }
    }
  });

  it('이번 장에 헤어질 수 있는 35·45세의 카드는 헤어짐보다 이른 그 장 첫해의 2~3월에만 뜬다', () => {
    // 장은 다음 해 1월 중순에 끝나므로 1월을 넣으면 45세 4월 헤어짐 뒤에도 뜬다
    for (const id of ['partner-blue-number', 'partner-toothbrush']) {
      expect(cardOf(id).when?.months, id).toEqual([2, 3]);
      for (const age of cardOf(id).ages.filter(age => age === 35 || age === 45)) {
        const { a, world, last } = setup(age, { partner: true });
        const firstYear = world.calendar.dateOf(a.startDay).slice(0, 4);
        const days = daysOf(a, world, last, id);
        expect(days.length, `${id} ${age}`).toBeGreaterThan(0);
        for (const day of days) {
          const date = world.calendar.dateOf(day);
          expect(date.slice(0, 4) === firstYear && [2, 3].includes(monthOf(world, day)), `${id} ${age} ${date}`).toBe(true);
        }
      }
    }
    // 돋보기 카드는 55·67세라 장 안에서 헤어지지 않는다
    expect(cardOf('partner-one-glasses').ages.every(age => age >= 55)).toBe(true);
  });

  it('벤치 카드는 맑거나 흐린 낮에만 맞는다', () => {
    expect(cardOf('partner-bench').when?.weather).toEqual(['clear', 'cloudy']);
    expect(lifeCardTimeFits('partner-bench', 11 * 60, false)).toBe(true);
    expect(lifeCardTimeFits('partner-bench', 19 * 60, false)).toBe(false);
  });

  it('직업이 없거나 현금이 바닥나도 어느 선택지 하나는 열린다', () => {
    for (const id of PARTNER_CARDS) {
      for (const cash of [0, -500000]) {
        const short = lifeChoicesShort(cardOf(id).choices!, cash);
        expect(short.some(s => !s), `${id} ${cash}`).toBe(true);
      }
      // 일하지 않는 판에도 그 카드가 맞는 때가 있다
      const open = Array.from({ length: 48 }, (_, i) => 7 * 60 + i * 20).some(minute => lifeCardTimeFits(id, minute, false));
      expect(open, id).toBe(true);
    }
  });
});
