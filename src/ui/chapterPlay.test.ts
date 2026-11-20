import { expect, it, vi } from 'vitest';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { createChapterProgress, type ChapterProgress } from '../engine/chapterProgress.ts';
import { buy, sell } from '../engine/player.ts';
import type { saveChapter } from './chapterStore.ts';

vi.stubGlobal('location', { hash: '' });
const { newGame, save } = await import('./game.ts');
const { playingSession } = await import('./chapterPlay.ts');

function fixture() {
  const { seed, startDate, entryDate, age, target } = FIRST_CHAPTER;
  const game = newGame('검수', entryDate);
  const initial = createChapterProgress('test-run', { age, target, market: { seed, startDate, entryDate, dataVersion: 'v1' } }, game.account);
  return { game, initial, at: { day: game.account.startDay, minute: 600 } };
}

it('기다리는 동안 계좌가 다시 바뀌어도 주문별 스냅샷과 저장 순번이 일치한다', async () => {
  const { game, initial, at } = fixture();
  const writes: ChapterProgress[] = [];
  const write: typeof saveChapter = async (cursor, next) => {
    expect(cursor?.revision).toBe(writes.length);
    writes.push(next);
    return { ok: true, progress: next };
  };
  const session = playingSession(game, initial, vi.fn(), write);
  const id = 'hanbit-semi';
  expect(buy(game.account, game.world, at, id, 2).ok).toBe(true);
  const first = save(game);
  expect(sell(game.account, game.world, at, id, 1).ok).toBe(true);
  const second = save(game);
  expect(await Promise.all([first, second])).toEqual([true, true]);
  expect(writes.map(p => p.account.holdings[id]?.qty)).toEqual([2, 1]);
  expect(session.cursor().revision).toBe(2);
});

it.each(['conflict', 'storageFailure'] as const)('%s 뒤에는 대기 중이던 변경과 후속 쓰기를 중단한다', async reason => {
  const { game, initial } = fixture();
  const failed = vi.fn();
  const write = vi.fn<typeof saveChapter>().mockResolvedValue({ ok: false, reason });
  const session = playingSession(game, initial, failed, write);
  expect(await Promise.all([save(game), save(game)])).toEqual([false, false]);
  expect(await save(game)).toBe(false);
  expect(write).toHaveBeenCalledTimes(1);
  expect(failed).toHaveBeenCalledExactlyOnceWith(reason);
  expect(session.cursor().revision).toBe(0);
});
