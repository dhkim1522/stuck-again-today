import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TIME } from '../data/time.ts';
import type { RaceChoice } from '../data/weekendRace.ts';
import { createChapterProgress, isChapterProgress } from '../engine/chapterProgress.ts';
import { sync } from '../engine/player.ts';
import { validRaceResult } from '../engine/weekendRace.ts';
import { monthBudget } from './budget.ts';

vi.stubGlobal('location', { hash: '' });
const { newGame, now } = await import('./game.ts');
const { firstMarket } = await import('./chapterMarketFiles.ts');
const { playingSession } = await import('./chapterPlay.ts');
const { canRaceWeekend, chooseRaceWeekend } = await import('./weekendRace.ts');
const { blindDateAppointments, chooseBlindDateCard } = await import('./blindDate.ts');

beforeEach(() => { vi.spyOn(Date, 'now').mockReturnValue(1_850_000_000_000); });
afterEach(() => vi.restoreAllMocks());

function session(conflict = false) {
  const game = newGame('봄', firstMarket.entryDate);
  const p = createChapterProgress('race', { market: firstMarket, age: 29, target: 1_000_000 }, game.account);
  const write = vi.fn<typeof import('./chapterStore.ts').saveChapter>(async (_expected, next) =>
    conflict ? { ok: false, reason: 'conflict' } : { ok: true, progress: next });
  const onProblem = vi.fn();
  playingSession(game, { ...p, facts: [] }, onProblem, write);
  const from = { day: game.account.startDay + 4, minute: TIME.afterClose };
  const to = { day: from.day + 1, minute: TIME.wakeMinute };
  game.clock.game = from;
  return { game, from, to, write, onProblem };
}

const cases: [RaceChoice, number][] = [[{ horse: 3, stake: 5000 }, 15500], [{ horse: 1, stake: 20000 }, -20000],
  [{ horse: null, stake: 0 }, 0]];

it.each(cases)('한 주말의 실제 순위와 손익을 주말 방문·장부·검증 입력에 한 번 저장한다 (%j)', async (choice, net) => {
  const { game, from, to, write } = session();
  const normal = structuredClone(game.account);
  sync(normal, game.world, to);
  expect(canRaceWeekend(game, from)).toBe(true);
  const [result, duplicate] = await Promise.all([chooseRaceWeekend(game, from.day, choice), chooseRaceWeekend(game, from.day, choice)]);
  expect(result).toEqual({ choice, order: [3, 1, 2, 4], payout: net + choice.stake, net });
  expect(validRaceResult(result)).toBe(true);
  expect(duplicate).toBeUndefined();
  expect(now(game)).toEqual(to);
  expect(game.weekendVisit).toMatchObject({ from, weekendPlace: 'racecourse', race: result });
  expect(game.account.cash).toBe(normal.cash + net);
  expect(game.account.realized).toBe(normal.realized);
  expect(game.account.ledger.filter(e => e.kind === 'race')).toEqual([{ ...to, kind: 'race', amount: net }]);
  expect(monthBudget(game.account, game.world.calendar, to).race).toMatchObject({
    income: Math.max(0, net), expense: Math.min(0, net), watches: Number(!choice.stake),
  });
  expect(write).toHaveBeenCalledTimes(1);
  const [, saved, , input] = write.mock.calls[0]!;
  expect(isChapterProgress(saved)).toBe(true);
  expect(input).toEqual({ kind: 'race', at: from, choice });
  expect(saved).toMatchObject({ play: { weekendVisit: game.weekendVisit, clock: { game: to } } });
  expect(canRaceWeekend(game, to)).toBe(false);
});

it('잔액·날짜·연말 마감 검사는 지출과 저장 전에 끝나고 음수 잔액에서도 관전할 수 있다', async () => {
  const { game, from, write } = session();
  sync(game.account, game.world, from);
  game.account.cash = -1;
  expect(await chooseRaceWeekend(game, from.day, { horse: 2, stake: 5000 })).toBeUndefined();
  expect(await chooseRaceWeekend(game, from.day - 1, { horse: null, stake: 0 })).toBeUndefined();
  expect(canRaceWeekend(game, { ...from, minute: TIME.afterClose - 1 })).toBe(false);
  expect(canRaceWeekend(game, game.life!.deadline)).toBe(false);
  expect(game.account.cash).toBe(-1);
  expect(write).not.toHaveBeenCalled();
  expect(await chooseRaceWeekend(game, from.day, { horse: null, stake: 0 })).toMatchObject({ net: 0 });
});

it('경마 확정은 그 주말의 소개팅을 거절하고 소개팅 비용과 후속 약속을 남기지 않는다', async () => {
  const { game, from } = session();
  game.clock.game = { day: game.account.startDay + 1, minute: 12 * 60 + 30 };
  expect(await chooseBlindDateCard(game, 'offer', true)).toBeDefined();
  game.clock.game = from;
  expect(blindDateAppointments(game, from)).toHaveLength(1);
  await chooseRaceWeekend(game, from.day, { horse: null, stake: 0 });
  expect(game.life!.facts.map(fact => fact.id)).toContain('blind-date-weekend-no');
  expect(game.account.ledger.some(e => e.card === 'blind-date')).toBe(false);
  expect(blindDateAppointments(game, now(game))).toHaveLength(0);
});

it('다른 탭이 먼저 저장했으면 경주 장부와 영수증을 남기지 않는다', async () => {
  const { game, from, onProblem } = session(true);
  expect(await chooseRaceWeekend(game, from.day, { horse: 3, stake: 20000 })).toBeUndefined();
  expect(onProblem).toHaveBeenCalledWith('conflict');
  expect(game.weekendVisit).toBeUndefined();
  expect(game.account.ledger.some(e => e.kind === 'race')).toBe(false);
});

it('검증되지 않은 순위·환급을 주말 방문 기록으로 복원하지 않는다', () => {
  const valid = { choice: { horse: 1, stake: 5000 }, order: [1, 2, 3, 4], payout: 12000, net: 7000 };
  expect(validRaceResult(valid)).toBe(true);
  expect(validRaceResult({ ...valid, order: [1, 1, 1, 1] })).toBe(false);
  expect(validRaceResult({ ...valid, payout: 100000 })).toBe(false);
});
