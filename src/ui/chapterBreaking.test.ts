import { expect, it, vi } from 'vitest';
import { TIME } from '../data/time.ts';
import type { NewsEntry } from './news.ts';
import { canOpenChapterBreaking, inChapterBreakingQueue, nextChapterBreakingAt,
  recordChapterBreaking, validChapterBreaking } from './chapterBreaking.ts';

vi.stubGlobal('location', { hash: '' });
const { nextStop } = await import('./fastForward.ts');
const { newGame, playState } = await import('./game.ts');

const at = (day: number, minute: number) => ({ day, minute });
const news = (id: string, day: number, minute: number): NewsEntry => ({
  day,
  item: { id, story: id, template: 'earnings', layer: 'company', stage: 'rumor', tag: '소문',
    title: '시험 기사', body: '', date: '2026-01-12', minute, stock: 'mirae-chips', sectors: [], direction: 1 },
});

function setup() {
  const game = newGame('검수', '2026-01-12');
  game.life = { age: 29, chapter: 1, startCash: 5_000_000,
    deadline: at(game.account.startDay + 9, TIME.afterClose), facts: [], commit: async () => false };
  return game;
}

it('자동 속보는 실제 표시부터 15분 간격으로 두 개까지이고, 저장해서 이어도 유지한다', () => {
  const game = setup();
  const d = game.account.startDay;
  const first = news('첫 번째', d, 540);
  const next = news('두 번째', d, 542);
  expect(recordChapterBreaking(game, first, at(d, 552))).toBe(true);
  expect(recordChapterBreaking(game, next, at(d, 566.99))).toBe(false);
  const restored = { ...game, ...structuredClone(playState(game)) };
  expect(validChapterBreaking(restored.breaking!, d)).toBe(true);
  expect(recordChapterBreaking(restored, first, at(d, 567))).toBe(false);
  expect(recordChapterBreaking(restored, next, at(d, 567))).toBe(true);
  expect(canOpenChapterBreaking(restored, at(d, 1000))).toBe(false);
  expect(inChapterBreakingQueue(restored, next, at(d + 1, 800))).toBe(false);
  expect(recordChapterBreaking(restored, news('새 아침', d + 1, 425), at(d + 1, 425))).toBe(true);
  expect(restored.breaking?.ids).toEqual(['새 아침']);
});

it('눈을 뜨기 전과 강제 취침·장 종료 뒤에는 자동 속보를 열지 않는다', () => {
  const game = setup();
  const d = game.account.startDay;
  expect(canOpenChapterBreaking(game, at(d, TIME.wakeMinute - 1))).toBe(false);
  expect(canOpenChapterBreaking(game, at(d, TIME.forcedSleepMinute))).toBe(false);
  expect(canOpenChapterBreaking(game, game.life!.deadline)).toBe(false);
});

it('뉴스 감기는 대기 중인 다음 속보가 열리는 시각에서 멈추고 한도 소진 뒤에는 결산까지 간다', () => {
  const game = setup();
  const d = game.account.startDay;
  const first = news('첫', d, 720);
  const waiting = news('기다림', d, 721);
  recordChapterBreaking(game, first, at(d, 720));
  expect(nextChapterBreakingAt(game, d)).toBe(735);
  expect(nextStop(game, at(d, 730), [waiting])).toEqual({ at: at(d, 735), why: 'news' });
  expect(nextStop(game, at(d, 735), [waiting])).toEqual({ at: at(d, 736), why: 'news' });
  recordChapterBreaking(game, waiting, at(d, 735));
  expect(nextStop(game, at(d, 736), [waiting])).toEqual({ at: at(d, TIME.afterClose), why: 'settle' });
});
