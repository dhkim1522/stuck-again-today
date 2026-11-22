import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createChapterProgress } from '../engine/chapterProgress.ts';

vi.stubGlobal('location', { hash: '' });
const { backSummary, weekendAwayFor } = await import('./back.ts');
const { blindDateCard, blindDateWeekend, chooseBlindDateCard, chooseBlindDateWeekend } = await import('./blindDate.ts');
const { firstMarket } = await import('./chapterMarketFiles.ts');
const { enterNextAge, playingSession } = await import('./chapterPlay.ts');
const { newGame, now, tick } = await import('./game.ts');

beforeEach(() => { vi.spyOn(Date, 'now').mockReturnValue(1_850_000_000_000); });
afterEach(() => { vi.restoreAllMocks(); });

function start() {
  const game = newGame('봄', firstMarket.entryDate);
  const progress = createChapterProgress('match', { market: firstMarket, age: 29, target: 1_000_000 }, game.account);
  return playingSession(game, { ...progress, facts: [] }, vi.fn(),
    async (_expected, next) => ({ ok: true, progress: next }));
}

function at(game: ReturnType<typeof newGame>, offset: number, minute: number) {
  game.clock = { game: { day: game.account.startDay + offset, minute }, real: Date.now(), speed: 1 };
  return tick(game);
}

it('주말에 실제 만난 판에서만 평일 활동이 열린다', async () => {
  const { game } = start();
  expect(blindDateCard(game, at(game, 1, 12 * 60 + 30))).toBe('offer');
  expect(await chooseBlindDateCard(game, 'offer', true)).toMatchObject({ cash: 0 });
  expect(game.life!.facts.every(f => f.kind !== 'activity')).toBe(true);

  expect(blindDateWeekend(game, at(game, 4, 20 * 60))).toMatchObject({ cost: 18_000, minutes: 120 });
  await Promise.all([chooseBlindDateWeekend(game, 'blind-date'), chooseBlindDateWeekend(game, 'blind-date')]);
  expect(game.life!.facts.filter(f => f.kind === 'activity')).toMatchObject([{ id: 'blind-date-weekend-yes', date: '2026-01-17' }]);
  expect(game.account.ledger.filter(e => e.card === 'blind-date')).toMatchObject([{ amount: -18_000 }]);
  const away = weekendAwayFor(game, now(game))!;
  expect(backSummary(game, away, now(game))).toMatchObject({ weekendPlace: 'blind-date', spent: -68_000 });

  expect(blindDateCard(game, at(game, 5, 8 * 60))).toBe('contact');
  await chooseBlindDateCard(game, 'contact', true);
  expect(blindDateCard(game, at(game, 7, 18 * 60))).toBe('tea');
  await expect(chooseBlindDateCard(game, 'tea', true)).resolves.toMatchObject({ cash: -12_000, minutes: 60 });
  expect(now(game).minute).toBe(19 * 60);
  expect(blindDateCard(game, at(game, 8, 8 * 60))).toBe('continue');
});

it('현금 부족과 지나간 약속은 만남이나 추가 지출로 남지 않는다', async () => {
  const session = start();
  const { game } = session;
  at(game, 1, 12 * 60 + 30);
  await chooseBlindDateCard(game, 'offer', true);
  at(game, 4, 20 * 60);
  game.account.cash = 0;
  expect(await chooseBlindDateWeekend(game, 'blind-date')).toBeUndefined();
  at(game, 5, 8 * 60);
  expect(blindDateCard(game, now(game))).toBeUndefined();
  game.clock.game = game.life!.deadline;
  const result = await session.finishLife();
  if (!result.ok) throw Error(result.reason);
  expect(result.stage.progress.facts?.filter(f => f.storyId === 'blind-date').map(f => f.id)).toEqual([
    'blind-date-offer-yes', 'blind-date-weekend-missed',
  ]);
  expect(result.stage.progress.account.ledger.some(e => e.card === 'blind-date')).toBe(false);
});

it('첫 만남 뒤 이어지지 못한 약속은 35세의 새 연락을 연다', async () => {
  const session = start();
  const { game } = session;
  at(game, 1, 12 * 60 + 30);
  await chooseBlindDateCard(game, 'offer', true);
  at(game, 4, 20 * 60);
  await chooseBlindDateWeekend(game, 'blind-date');
  at(game, 5, 8 * 60);
  await chooseBlindDateCard(game, 'contact', true);
  game.clock.game = game.life!.deadline;
  const settled = await session.finishLife();
  if (!settled.ok) throw Error(settled.reason);
  const arrived = await enterNextAge(settled.stage);
  if (!arrived.ok) throw Error(arrived.reason);
  const resumed = await arrived.stage.start();
  if (!resumed.ok) throw Error(resumed.reason);
  const next = resumed.session.game;
  expect(next.life?.age).toBe(35);
  expect(blindDateCard(next, at(next, 1, 8 * 60))).toBe('reconnect');
  await chooseBlindDateCard(next, 'reconnect', true);
  expect(blindDateCard(next, at(next, 3, 18 * 60))).toBe('reunion');
});
