// lifeCardsV3.*.test.ts가 함께 쓰는 판 준비. 바뀌는 상태는 두지 않는다
import { HOLIDAYS } from '../../data/holidays.ts';
import { seededLifeMarketsV3 } from '../../data/lifeMarkets.ts';
import { chapterDeadline, LIFE_AGES } from '../chapterLife.ts';
import { openChapterMarket } from '../chapterMarket.ts';
import { newAccount, type Account, type GameWorld } from '../player.ts';
import { type LifeCardLog } from './lifeCardLog.ts';
import { newStoryCandidates } from './lifeCardsV3Draw.ts';

export const SEED = '0123456789abcdef0123456789abcdef';
export const OTHER_SEED = 'fedcba9876543210fedcba9876543210';
export const MORNING = 9 * 60;

export function setup(age: number, log: Partial<LifeCardLog> = {}, seed = SEED) {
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
export function daysOf(a: Account, world: GameWorld, last: number, id: string, from = a.startDay, to = last): number[] {
  const out: number[] = [];
  for (let day = from; day <= to; day++) {
    if (newStoryCandidates(a, world, { day, minute: MORNING }).some(c => c.id === id)) out.push(day);
  }
  return out;
}

export const carBought = (a: Account, day: number) => { a.forks = [{ id: 'buy-car', day, pending: false, choice: 'yes' }]; };
