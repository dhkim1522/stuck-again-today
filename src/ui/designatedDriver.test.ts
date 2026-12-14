import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import { TIME } from '../data/time.ts';
import { createChapterProgress, isChapterProgress } from '../engine/chapterProgress.ts';
import { sync } from '../engine/player.ts';
import { monthBudget } from './budget.ts';

vi.stubGlobal('location', { hash: '' });
const { goToSleep, newGame, now, pendingSideJobScene } = await import('./game.ts');
const { firstMarket } = await import('./chapterMarketFiles.ts');
const { playingSession } = await import('./chapterPlay.ts');
const { canDriveTonight } = await import('./designatedDriver.ts');

const real = 1_850_000_000_000;
beforeEach(() => { vi.spyOn(Date, 'now').mockReturnValue(real); });
afterEach(() => vi.restoreAllMocks());

function session(conflictAt = 0, age = 29) {
  const game = newGame('봄', firstMarket.entryDate);
  const progress = createChapterProgress('drive', { market: firstMarket, age, target: 0 }, game.account);
  const onProblem = vi.fn();
  let calls = 0;
  const write = vi.fn<typeof import('./chapterStore.ts').saveChapter>(async (_expected, next) =>
    ++calls === conflictAt ? { ok: false, reason: 'conflict' } : { ok: true, progress: next });
  const playing = playingSession(game, { ...progress, facts: [] }, onProblem, write);
  const from = { day: game.account.startDay + 4, minute: TIME.afterClose };
  game.clock.game = from;
  sync(game.account, game.world, from);
  const to = { ...from, minute: from.minute + DESIGNATED_DRIVER.minutes };
  return { game, playing, from, to, write, onProblem };
}

it('결산을 닫은 뒤 한 번만 출발하고 장부·시계·미확인 영수증·검증 입력을 함께 기록한다', async () => {
  const { game, playing, from, to, write } = session();
  const cashBefore = game.account.cash;
  const closing = structuredClone(game.account.days.at(-1));
  expect(canDriveTonight(game, from)).toBe(false);
  expect(await game.commands!.drive(from.day)).toBeUndefined();
  game.seen.push(`settle:${from.day}`);
  expect(canDriveTonight(game, from)).toBe(true);
  expect(await game.commands!.drive(from.day - 1)).toBeUndefined();
  const [drive, duplicate] = await Promise.all([game.commands!.drive(from.day), game.commands!.drive(from.day)]);
  expect(drive).toEqual({ from, to, minutes: 30, cash: 20_000 });
  expect(duplicate).toBeUndefined();
  expect(now(game)).toEqual(to);
  expect(game.account.cash).toBe(cashBefore + 20_000);
  expect(game.account.days.at(-1)).toEqual(closing);
  expect(game.account.ledger.filter(entry => entry.kind === 'designatedDrive')).toEqual([{ ...to, kind: 'designatedDrive', amount: 20_000 }]);
  expect(monthBudget(game.account, game.world.calendar, to).designatedDrive).toEqual({ count: 1, amount: 20_000 });
  expect((await playing.finishLife())).toMatchObject({ ok: false, reason: 'wrongPhase' });
  expect(write).toHaveBeenCalledTimes(1);
  const [, saved, , input] = write.mock.calls[0]!;
  expect(isChapterProgress(saved)).toBe(true);
  expect(input).toEqual({ kind: 'designatedDrive', at: from });
  expect(saved).toMatchObject({ play: { designatedDrive: from, clock: { game: to } } });
  expect(await game.commands!.confirmDrive()).toBe(true);
  expect(game.designatedDrive).toBeUndefined();
  expect(write.mock.calls[1]?.[3]).toBeUndefined();
  expect(canDriveTonight(game, to)).toBe(false);
  expect(await game.commands!.drive(from.day)).toBeUndefined();
});

it('첫 금지 저녁·은퇴·장 마감 거래일·23:00에는 열리지 않으며 22:59에는 잡을 수 있다', () => {
  const { game, from } = session();
  const first = { ...from, day: game.account.startDay };
  const late = { ...from, minute: 23 * 60 };
  const cutoff = game.life!.deadline;
  game.seen.push(`settle:${first.day}`, `settle:${from.day}`, `settle:${cutoff.day}`);
  expect(canDriveTonight(game, first)).toBe(false);
  expect(canDriveTonight(game, { ...from, minute: TIME.afterClose - 1 })).toBe(false);
  expect(canDriveTonight(game, { ...late, minute: late.minute - 1 })).toBe(true);
  expect(canDriveTonight(game, late)).toBe(false);
  expect(canDriveTonight(game, cutoff)).toBe(false);
  const retired = session(0, 67);
  retired.game.seen.push(`settle:${retired.from.day}`);
  expect(canDriveTonight(retired.game, retired.from)).toBe(false);
});

it.each([1, 2])('다른 탭과 %d번째 저장이 충돌하면 마지막 저장의 영수증과 장부를 복원한다', async conflictAt => {
  const { game, from, onProblem } = session(conflictAt);
  game.seen.push(`settle:${from.day}`);
  const receipt = await game.commands!.drive(from.day);
  if (conflictAt === 1) expect(receipt).toBeUndefined();
  else expect(await game.commands!.confirmDrive()).toBe(false);
  expect(onProblem).toHaveBeenCalledWith('conflict');
  expect(game.designatedDrive).toEqual(conflictAt === 1 ? undefined : from);
  expect(game.account.ledger.filter(entry => entry.kind === 'designatedDrive')).toHaveLength(conflictAt - 1);
});

it('22시 59분 출발 저장은 재접속 때 남은 장면만 찾고 2배속에서도 도착 시각에 30초를 더하지 않는다', async () => {
  const { game, from, write } = session();
  from.minute = 22 * 60 + 59;
  game.clock.speed = 2;
  game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
  game.seen.push(`settle:${from.day}`);
  const receipt = await game.commands!.drive(from.day, true);
  expect(receipt).toBeDefined();
  const [, saved, , input] = write.mock.calls[0]!;
  expect(input).toEqual({ kind: 'designatedDrive', at: from, animated: true });
  const play = (saved as typeof saved & { play: ReturnType<typeof import('./game.ts').playState> }).play;
  const reopened = { ...game, ...structuredClone(play), account: structuredClone(saved.account) };
  expect(reopened.clock.real).toBe(real + 30_000);
  expect(pendingSideJobScene(reopened, real + 12_000)).toEqual({ kind: 'designatedDrive', receipt, elapsedMs: 12_000 });
  expect(goToSleep(reopened)).toBeUndefined();
  expect(now(reopened, real + 29_999)).toEqual(receipt!.to);
  expect(pendingSideJobScene(reopened, real + 30_000)).toBeUndefined();
  expect(now(reopened, real + 30_000)).toEqual(receipt!.to);
  expect(now(reopened, real + 31_000)).toEqual({ ...receipt!.to, minute: receipt!.to.minute + 2 });
  expect(reopened.account.ledger.filter(entry => entry.kind === 'designatedDrive')).toHaveLength(1);
});
