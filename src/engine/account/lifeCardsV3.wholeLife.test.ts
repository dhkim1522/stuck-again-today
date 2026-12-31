// 새 판(life-v3) 생활 카드의 추첨 조건 가운데 한 인생을 끝까지 돌려 보는 검사.
import { describe, expect, it } from 'vitest';
import { seededLifeMarketsV3 } from '../../data/lifeMarkets.ts';
import { LIFE_CARDS_V3 } from '../../data/lifeCardsV3.ts';
import { retirementWalkOpenings } from '../blindDateWindows.ts';
import { chapterDeadline } from '../chapterLife.ts';
import { sync, type Account, type GameWorld } from '../player.ts';
import { type LifeCardLog } from './lifeCardLog.ts';
import { drawNewStoryCard, MAX_SHOWS_PER_AGE, newStoryBlockOpens, newStoryCandidates, newStoryChanceDay, newStoryPool } from './lifeCardsV3Draw.ts';
import { runLifeCards, type CardRunAge } from '../../tools/lifeCardRun.ts';
import { lifeCardTimeFits } from './lifeCardTime.ts';
import { conditionsFor } from './valuation.ts';
import { lifeChoicesShort } from '../../ui/lifeCardShortfall.ts';
import { SEED, OTHER_SEED, MORNING, setup, daysOf } from './lifeCardsV3.fixture.ts';

// 한 인생을 끝까지 돌리는 데 오래 걸려 시드마다 한 번만 계산한다. 함께 쓰는 결과이므로 검사에서 고치지 않는다
const lifeRuns = new Map<string, CardRunAge[]>();
function lifeRun(seed: string): CardRunAge[] {
  let run = lifeRuns.get(seed);
  if (!run) lifeRuns.set(seed, run = runLifeCards(seededLifeMarketsV3(seed), seed, { forkYes: 0.5, dating: () => true }));
  return run;
}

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
