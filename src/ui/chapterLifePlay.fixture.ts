// chapterLifePlay.*.test.ts가 함께 쓰는 판 준비. location을 바꾼 뒤 게임 모듈을 불러온다
import { vi } from 'vitest';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { createChapterProgress, type ChapterProgress } from '../engine/chapterProgress.ts';

vi.stubGlobal('location', { hash: '' });
export const { newGame, now, playState, skipMinutes, tick } = await import('./game.ts');
export const { firstMarket } = await import('./chapterMarketFiles.ts');
export const { playingSession, enterNextAge, endingFor, resumeChapterStage } = await import('./chapterPlay.ts');
export const chapterStore = await import('./chapterStore.ts');

export function start(cash: number, appearance?: ChapterProgress['appearance'], age = 29) {
  const game = newGame('봄', firstMarket.entryDate);
  game.account.cash = game.account.base = cash;
  const initial = createChapterProgress('five-ages', { market: firstMarket, age, target: Math.max(0, Math.ceil(cash / 5)) },
    { ...game.account, cash: Math.max(0, cash) });
  const writes: ChapterProgress[] = [];
  const inputs: (LifeInput | undefined)[] = [];
  const session = playingSession(game, { ...initial, facts: [], startCash: cash, account: game.account, appearance }, vi.fn(),
    async (_expected, next, _restart, input) => {
      writes.push(next);
      inputs.push(input);
      return { ok: true, progress: next };
    });
  return { session, writes, inputs };
}
