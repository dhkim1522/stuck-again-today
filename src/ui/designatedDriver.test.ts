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
const { eveningWorkTonight, overtimeOfferOpen } = await import('./recoveryPlay.ts');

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

it('대리운전한 저녁에는 야근을, 야근한 저녁에는 부업을 화면에서 제안하지 않도록 그날 한 일을 알려 준다', async () => {
  const { game, from } = session();
  expect(eveningWorkTonight(game, from.day)).toEqual({ sideJob: false, overtime: false });
  game.seen.push(`settle:${from.day}`);
  expect(await game.commands!.drive(from.day)).toBeTruthy();
  expect(eveningWorkTonight(game, from.day)).toEqual({ sideJob: true, overtime: false });
  expect(eveningWorkTonight(game, from.day + 1)).toEqual({ sideJob: false, overtime: false });
  game.account.employment = { version: 1, history: [], applications: [], completedTradingDays: 0, overtimeDay: from.day + 1 };
  expect(eveningWorkTonight(game, from.day + 1)).toEqual({ sideJob: false, overtime: true });
  game.account.ledger.push({ day: from.day + 1, minute: from.minute, kind: 'budgetWeek', amount: 0 });
  expect(eveningWorkTonight(game, from.day + 1)).toEqual({ sideJob: false, overtime: true });  // 가게 알바는 67세 은퇴 뒤에만 열려 야근과 한 저녁에 만나지 않지만, 장부에 있으면 같은 부업으로 본다.
  game.account.ledger.push({ day: from.day + 2, minute: from.minute, kind: 'shopShift', amount: 0 });
  expect(eveningWorkTonight(game, from.day + 2)).toEqual({ sideJob: true, overtime: false });
});

it('야근 제안도 대리운전과 같은 23:00에 닫혀 22:59에는 열리고 23:00에는 닫힌다', () => {
  const { game, from } = session();
  game.seen.push(`settle:${from.day}`);
  for (const [minute, open] of [[22 * 60 + 59, true], [23 * 60, false]] as const) {
    const at = { day: from.day, minute };
    game.clock.game = at;
    expect(overtimeOfferOpen(at)).toBe(open);
    expect(canDriveTonight(game, at)).toBe(open);
  }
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

it.each([
  [0, 0], [59, 0], [60, 20_000], [119, 20_000], [120, 40_000], [240, 80_000],
])('새 근무는 시작 분부터 %i분을 확정하고 %i원 영수증을 한 번 저장한다', async (minutes, cash) => {
  const { game, from, write } = session();
  from.minute += 0.625;
  game.seen.push(`settle:${from.day}`);
  const initialCash = game.account.cash;
  expect(await game.commands!.beginSideJob('designatedDrive', from.day)).toBe(true);
  expect(game.account.cash).toBe(initialCash);
  expect(game.activeSideJob?.from.minute).toBe(TIME.afterClose);
  expect(await game.commands!.beginSideJob('designatedDrive', from.day)).toBe(false);
  expect(goToSleep(game)).toBeUndefined();
  const elapsedMs = minutes * 125;
  expect(await game.commands!.checkpointSideJob(elapsedMs)).toBe(true);
  expect(await game.commands!.finishSideJob(30_001)).toBeUndefined();
  expect(now(game, real + 3_600_000)).toEqual(from);
  const saved = write.mock.lastCall![1];
  const { play } = saved as typeof saved & { play: ReturnType<typeof import('./game.ts').playState> };
  const reopened = { ...game, ...structuredClone(play), account: structuredClone(saved.account) };
  playingSession(reopened, saved, vi.fn(), write);
  const [receipt, duplicate] = await Promise.all([reopened.commands!.finishSideJob(elapsedMs), reopened.commands!.finishSideJob(elapsedMs)]);
  expect(duplicate).toBeUndefined();
  expect(receipt).toMatchObject({ minutes, cash, to: { day: from.day, minute: minutes ? TIME.afterClose + minutes : from.minute } });
  expect(reopened.account.cash).toBe(initialCash + cash);
  expect(reopened.activeSideJob).toBeUndefined();
  expect(reopened.account.ledger.filter(e => e.kind === 'designatedDrive')).toHaveLength(1);
  const { pendingDriveReceipt } = await import('./game.ts');
  expect(pendingDriveReceipt(reopened)).toEqual(receipt);
  expect(isChapterProgress(write.mock.lastCall![1])).toBe(true);
  expect(await reopened.commands!.confirmDrive()).toBe(true);
  expect(await reopened.commands!.beginSideJob('designatedDrive', from.day)).toBe(false);
});

it('퇴근 저장 충돌로 마지막 체크포인트가 복구되면 다음 접속에서 한 번만 정산한다', async () => {
  const { game, from, write, onProblem } = session(3);
  game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
  game.seen.push(`settle:${from.day}`);
  expect(await game.commands!.beginSideJob('designatedDrive', from.day)).toBe(true);
  expect(await game.commands!.checkpointSideJob(7_500)).toBe(true);
  const committed = write.mock.lastCall![1];
  expect(await game.commands!.finishSideJob(15_000)).toBeUndefined();
  expect(onProblem).toHaveBeenCalledWith('conflict');
  expect(game.activeSideJob?.elapsedMs).toBe(7_500);
  expect(game.account.ledger.some(e => e.kind === 'designatedDrive')).toBe(false);

  const store = await import('./chapterStore.ts');
  const { resumeChapterStage } = await import('./chapterPlay.ts');
  const load = vi.spyOn(store, 'loadChapter').mockResolvedValue({ ok: true, progress: committed });
  const save = vi.spyOn(store, 'saveChapter').mockImplementation(async (_cursor, progress) => ({ ok: true, progress }));
  vi.mocked(Date.now).mockReturnValue(real + 604_800_000);
  const resumed = await resumeChapterStage(vi.fn(), undefined, true);
  if (!resumed.ok || resumed.stage?.phase !== 'playing') throw Error('근무 복구 실패');
  const restored = resumed.stage.game;
  expect(now(restored)).toEqual(from);
  expect(restored.activeSideJob?.elapsedMs).toBe(7_500);
  const receipt = await restored.commands!.finishSideJob(7_500);
  expect(receipt).toMatchObject({ minutes: 60, cash: 20_000 });
  load.mockResolvedValue({ ok: true, progress: save.mock.lastCall![1] });
  const readAgain = await resumeChapterStage(vi.fn(), undefined, true);
  if (!readAgain.ok || readAgain.stage?.phase !== 'playing') throw Error('영수증 복구 실패');
  const { pendingDriveReceipt } = await import('./game.ts');
  expect(pendingDriveReceipt(readAgain.stage.game)).toEqual(receipt);
  expect(readAgain.stage.game.account.ledger.filter(e => e.kind === 'designatedDrive')).toHaveLength(1);
});
