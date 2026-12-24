import { expect, it, vi } from 'vitest';
import { TIME } from '../data/time.ts';
import type { NewsEntry } from './news.ts';

vi.stubGlobal('location', { hash: '' });
const { AFTERNOON_MINUTE, canOpenChapterBreaking, inChapterBreakingQueue, nextChapterBreakingAt,
  recordChapterBreaking, validChapterBreaking } = await import('./chapterBreaking.ts');
const { nextStop } = await import('./fastForward.ts');
const { newGame, playState } = await import('./game.ts');
const { newsBetween } = await import('./news.ts');
const { newsPriority } = await import('./breaking.ts');

const at = (day: number, minute: number) => ({ day, minute });
const news = (id: string, day: number, minute: number, headline?: true): NewsEntry => ({
  day,
  item: { id, story: id, template: 'earnings', layer: 'company', stage: 'rumor', tag: '소문',
    title: '시험 기사', body: '', date: '2026-01-12', minute, stock: 'mirae-chips', sectors: [], direction: 1, ...(headline && { headline }) },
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
  const first = news('첫 번째', d, 780);
  const next = news('두 번째', d, 782);
  expect(recordChapterBreaking(game, first, at(d, 792))).toBe(true);
  expect(recordChapterBreaking(game, next, at(d, 806.99))).toBe(false);
  const restored = { ...game, ...structuredClone(playState(game)) };
  expect(validChapterBreaking(restored.breaking!, d)).toBe(true);
  expect(recordChapterBreaking(restored, first, at(d, 807))).toBe(false);
  expect(recordChapterBreaking(restored, next, at(d, 807))).toBe(true);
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

it('오전에 한 건을 열면 남은 한 건은 12시 뒤에 나온 기사에만 쓰고, 저장해서 이어도 같다', () => {
  const game = setup();
  const d = game.account.startDay;
  const morning = news('오전', d, 540);
  const late = news('오전 늦게', d, 700);
  const noon = news('점심 직전', d, AFTERNOON_MINUTE - 1);
  const afternoon = news('오후', d, 790);
  expect(recordChapterBreaking(game, morning, at(d, 545))).toBe(true);
  expect(nextChapterBreakingAt(game, d)).toBe(560);
  const restored = { ...game, ...structuredClone(playState(game)) };
  for (const g of [game, restored]) {
    expect(inChapterBreakingQueue(g, late, at(d, 705))).toBe(false);
    expect(inChapterBreakingQueue(g, noon, at(d, 800))).toBe(false);
    expect(recordChapterBreaking(g, late, at(d, 800))).toBe(false);
    expect(inChapterBreakingQueue(g, afternoon, at(d, 790))).toBe(true);
  }
  expect(recordChapterBreaking(restored, afternoon, at(d, 790))).toBe(true);
  expect(restored.breaking?.ids).toEqual(['오전', '오후']);
  expect(canOpenChapterBreaking(restored, at(d, 900))).toBe(false);
  // 다음 날 아침은 다시 오전 몫부터 센다.
  expect(recordChapterBreaking(restored, news('다음 날', d + 1, 500), at(d + 1, 500))).toBe(true);
});

it('오전에 놓치면 안 되는 큰 사건은 오후 몫을 당겨 쓰고, 오전 속보가 없던 날은 오후에 두 건까지 연다', () => {
  const game = setup();
  const d = game.account.startDay;
  recordChapterBreaking(game, news('오전', d, 540), at(d, 540));
  const big = news('큰 사건', d, 610, true);
  expect(inChapterBreakingQueue(game, big, at(d, 610))).toBe(true);
  expect(recordChapterBreaking(game, big, at(d, 610))).toBe(true);
  expect(nextChapterBreakingAt(game, d)).toBeUndefined();

  const quiet = setup();
  expect(recordChapterBreaking(quiet, news('오후 첫', d, 760), at(d, 760))).toBe(true);
  expect(recordChapterBreaking(quiet, news('오후 둘', d, 770), at(d, 775))).toBe(true);
});

it('오후 몫이 남으면 감기는 대기 중인 오전 기사를 건너뛰고 12시 뒤 기사나 큰 사건에서 멈춘다', () => {
  const fresh = setup();
  const d = fresh.account.startDay;
  const morning = news('대기 중인 오전', d, 600);
  expect(nextStop(fresh, at(d, 650), [morning])).toEqual({ at: at(d, 651), why: 'news' });

  const game = setup();
  recordChapterBreaking(game, news('오전', d, 540), at(d, 540));
  const stop = nextStop(game, at(d, 650), [morning]);
  expect(stop).toEqual(nextStop(game, at(d, 650)));
  const next = newsBetween(at(d, 650), at(d, TIME.afterClose), game.world).find(entry =>
    entry.item.minute >= AFTERNOON_MINUTE || newsPriority(entry, game.account, at(d, entry.item.minute), game.world) === 3);
  expect(next).toBeDefined();
  if (stop?.why === 'news') expect(stop.at.minute).toBe(next!.item.minute);
  else expect(stop!.at.minute).toBeLessThanOrEqual(next!.item.minute);
});
