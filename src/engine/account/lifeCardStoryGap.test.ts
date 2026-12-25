// 새 판(life-v3) 생활 카드가 이야기 카드(연애·점심 내기 포함)가 열리는 시각의 앞뒤 60분을 피하는지 본다.
// 규칙: src/data/money.ts CHAPTER_LIFE_CARD_MINUTES, 구현은 lifeCards.ts scheduledCardSteps. 기존 판은 lifeCardsLegacy.test.ts.
import { describe, expect, it } from 'vitest';
import { COWORKER_DINNER_ID } from '../../data/lifeCards.ts';
import { HOLIDAYS } from '../../data/holidays.ts';
import { seededLifeMarketsV3 } from '../../data/lifeMarkets.ts';
import { CHAPTER_LIFE_CARD_MINUTES as LIFE } from '../../data/money.ts';
import { PROOF_ROOM_QUIET_CARDS } from '../../data/stories/proofRoom.ts';
import { LUNCH_BET_RULES } from '../../data/stories/lunchBet.ts';
import { TIME } from '../../data/time.ts';
import { blindDateWindows } from '../blindDateWindows.ts';
import { CAREER_HANDOVER_ACCEPTED, careerWindow } from '../careerStory.ts';
import { chapterDeadline } from '../chapterLife.ts';
import { chapterLifeMinute } from '../chapterEvents.ts';
import { openChapterMarket } from '../chapterMarket.ts';
import type { GameTime } from '../clock.ts';
import { bundleCardOpenings } from '../lifeStoryBundle.ts';
import { lunchBetOn } from '../lunchBet.ts';
import { newAccount, sync, type Account, type CardShown } from '../player.ts';
import { proofRoomOf } from '../proofRoomStory.ts';
import { runLifeCards, type CardRunAge } from '../../tools/lifeCardRun.ts';
import { isEmployed } from '../employment.ts';
import { isFirstWeekCard } from './lifeCards.ts';
import { lifeCardTimeFits } from './lifeCardTime.ts';
import { newStoryCandidates } from './lifeCardsV3Draw.ts';

const SEEDS = ['0123456789abcdef0123456789abcdef', '7d3a9c1e5b2f48a6907c3e1d5a2b4f68', '0c0041dfaf99b1a5219fcbe0f21a153e',
  'a1b2c3d4e5f60718293a4b5c6d7e8f90', 'ffeeddccbbaa99887766554433221100', '13579bdf02468ace13579bdf02468ace'];

/** 그날 이야기 카드가 열리는(열릴 수 있는) 시각. 엔진과 따로 센다. 점심 내기는 실제로 열린 날만 */
function openings(run: CardRunAge, day: number): number[] {
  const { age, startDay, account, world } = run;
  const deadline: GameTime = { day: startDay + run.days - 1, minute: TIME.afterClose };
  const at: GameTime[] = [
    ...bundleCardOpenings(age, startDay, deadline, world.calendar),
    ...bundleCardOpenings(age, startDay, deadline, world.calendar, account),
    ...blindDateWindows(age, startDay, deadline, [], world.calendar).filter(w => !w.weekendDate).map(w => w.from),
    ...[careerWindow(age, startDay, deadline, [], world.calendar),
      age === 55 ? careerWindow(age, startDay, deadline, [CAREER_HANDOVER_ACCEPTED], world.calendar) : undefined].flatMap(w => w ? [w.from] : []),
  ];
  const minutes = at.filter(t => t.day === day).map(t => t.minute);
  if (lunchBetOn(account, day)) minutes.push(LUNCH_BET_RULES.offerMinute);
  return minutes;
}

const clear = (minute: number, list: readonly number[]) => list.every(o => Math.abs(o - minute) >= LIFE.storyGap);
const fixed = (run: CardRunAge, card: CardShown) =>
  isFirstWeekCard(run.account, card) || (card.card === COWORKER_DINNER_ID && card.day === run.startDay);

const runs = new Map<string, CardRunAge[]>();
const runOf = (seed: string) => runs.get(seed) ?? runs.set(seed, runLifeCards(seededLifeMarketsV3(seed), seed)).get(seed)!;

describe('새 판 생활 카드와 이야기 카드의 간격', () => {
  let moved = 0;

  it.each(SEEDS)('%s: 생활 카드는 이야기 카드가 열리는 시각과 60분 이상 떨어지고, 옮길 때는 그 카드가 열린 지 60분 뒤에 뜬다',
    { timeout: 120_000 }, seed => {
      for (const run of runOf(seed)) {
        for (const card of run.cards) {
          if (fixed(run, card)) continue;
          const list = openings(run, card.day);
          const planned = chapterLifeMinute(run.account.seed, run.world.calendar.dateOf(card.day));
          const where = `${run.age}세 ${run.world.calendar.dateOf(card.day)} ${card.card} ${card.minute} [${list}]`;
          const slot = (LIFE.laterSlots as readonly number[]).includes(card.minute);
          if (!slot) {
            expect(card.minute, where).toBeGreaterThanOrEqual(LIFE.from);
            expect(card.minute, where).toBeLessThanOrEqual(LIFE.to);
          }
          expect(clear(card.minute, list), where).toBe(true);
          if (card.minute === planned) continue;
          expect(card.minute, where).toBeGreaterThan(planned);
          // 글에 맞는 때를 기다린 카드는 그 뒤의 후보 시각(점심·퇴근길·집 또는 이야기 카드 60분 뒤)에 뜬다(lifeCardTime.test.ts)
          if (slot || !lifeCardTimeFits(card.card, planned, isEmployed(run.account))) continue;
          // 정해 둔 시각이 이야기 카드와 가까워서 옮겼고, 옮긴 시각은 어떤 이야기 카드가 열린 지 꼭 60분 뒤다
          moved++;
          expect(list.some(o => o + LIFE.storyGap === card.minute), where).toBe(true);
        }
      }
    });

  it('옮긴 카드가 실제로 있다', () => {
    expect(moved).toBeGreaterThan(SEEDS.length);
  });
});

describe('새 판 생활 카드 시각은 동기화를 나눠 불러도 같다', () => {
  it.each(SEEDS.slice(0, 3))('%s: 29세 첫 60거래일을 한 번에 넘긴 계좌와 7분마다 넘긴 계좌의 카드가 같다', { timeout: 120_000 }, seed => {
    const market = seededLifeMarketsV3(seed)[0]!;
    const { world } = openChapterMarket(market, HOLIDAYS);
    const make = () => {
      const a = newAccount(world, market.entryDate);
      a.lifeEventAge = 29;
      a.lifeEventDays = chapterDeadline(world.calendar, a.startDay).day - a.startDay + 1;
      a.firstDayDinner = a.firstWeekStories = true;
      return a;
    };
    const once = make();
    const steps = make();
    const last = once.startDay + 60;
    sync(once, world, { day: last, minute: 18 * 60 });
    for (let day = steps.startDay; day <= last; day++) {
      for (let minute = 7 * 60 + 3; minute < 18 * 60; minute += 7) sync(steps, world, { day, minute });
      sync(steps, world, { day, minute: 18 * 60 });
    }
    const cards = (a: Account) => a.cards.map(c => `${c.key}@${c.minute}`);
    expect(cards(steps)).toEqual(cards(once));
    expect(once.cards.some(c => !isFirstWeekCard(once, c) && c.minute !== chapterLifeMinute(once.seed, world.calendar.dateOf(c.day)))).toBe(true);
  });
});

describe('인증방 초대가 뜬 판의 05-18~05-29', () => {
  it.each(SEEDS.slice(0, 3))('%s: 동료가 종목을 찍어 주는 카드를 뽑지 않는다(앞뒤 날에는 뽑을 수 있다)', seed => {
    const market = seededLifeMarketsV3(seed)[0]!;
    const { world } = openChapterMarket(market, HOLIDAYS);
    expect(proofRoomOf(world.calendar)).toBeDefined();
    const a = newAccount(world, market.entryDate);
    a.lifeEventAge = 29;
    a.lifeEventDays = chapterDeadline(world.calendar, a.startDay).day - a.startDay + 1;
    a.lifeCardLog = { seen: [], picked: [], here: [] };
    const tipOn = (date: string) => newStoryCandidates(a, world, { day: world.calendar.indexOf(date), minute: 13 * 60 })
      .some(card => PROOF_ROOM_QUIET_CARDS.includes(card.id));
    for (const date of ['2026-05-15', '2026-06-01']) expect(tipOn(date), date).toBe(true);
    for (let day = world.calendar.indexOf('2026-05-18'); day <= world.calendar.indexOf('2026-05-29'); day++) {
      expect(tipOn(world.calendar.dateOf(day)), world.calendar.dateOf(day)).toBe(false);
    }
  });
});
