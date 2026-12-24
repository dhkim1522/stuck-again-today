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
  const first = news('첫 번째', d, AFTERNOON_MINUTE);
  const next = news('두 번째', d, AFTERNOON_MINUTE + 2);
  expect(recordChapterBreaking(game, first, at(d, AFTERNOON_MINUTE + 12))).toBe(true);
  expect(recordChapterBreaking(game, next, at(d, AFTERNOON_MINUTE + 26.99))).toBe(false);
  const restored = { ...game, ...structuredClone(playState(game)) };
  expect(validChapterBreaking(restored.breaking!, d)).toBe(true);
  expect(recordChapterBreaking(restored, first, at(d, AFTERNOON_MINUTE + 27))).toBe(false);
  expect(recordChapterBreaking(restored, next, at(d, AFTERNOON_MINUTE + 27))).toBe(true);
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
  const pm = AFTERNOON_MINUTE;
  const first = news('첫', d, pm);
  const waiting = news('기다림', d, pm + 1);
  recordChapterBreaking(game, first, at(d, pm));
  expect(nextChapterBreakingAt(game, d)).toBe(pm + 15);
  expect(nextStop(game, at(d, pm + 10), [waiting])).toEqual({ at: at(d, pm + 15), why: 'news' });
  expect(nextStop(game, at(d, pm + 15), [waiting])).toEqual({ at: at(d, pm + 16), why: 'news' });
  recordChapterBreaking(game, waiting, at(d, pm + 15));
  expect(nextStop(game, at(d, pm + 16), [waiting])).toEqual({ at: at(d, TIME.afterClose), why: 'settle' });
});

it('오전에 한 건을 열면 남은 한 건은 오후 몫 시각(13시) 뒤에 나온 기사에만 쓰고, 저장해서 이어도 같다', () => {
  const game = setup();
  const d = game.account.startDay;
  const morning = news('오전', d, 540);
  const late = news('오전 늦게', d, 700);
  const noon = news('점심 직전', d, AFTERNOON_MINUTE - 1);
  const afternoon = news('오후', d, AFTERNOON_MINUTE + 10);
  expect(recordChapterBreaking(game, morning, at(d, 545))).toBe(true);
  expect(nextChapterBreakingAt(game, d)).toBe(560);
  const restored = { ...game, ...structuredClone(playState(game)) };
  for (const g of [game, restored]) {
    expect(inChapterBreakingQueue(g, late, at(d, 705))).toBe(false);
    expect(inChapterBreakingQueue(g, noon, at(d, 800))).toBe(false);
    expect(recordChapterBreaking(g, late, at(d, 800))).toBe(false);
    expect(inChapterBreakingQueue(g, afternoon, at(d, afternoon.item.minute))).toBe(true);
  }
  expect(recordChapterBreaking(restored, afternoon, at(d, afternoon.item.minute))).toBe(true);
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
  const pm = AFTERNOON_MINUTE;
  expect(recordChapterBreaking(quiet, news('오후 첫', d, pm + 10), at(d, pm + 10))).toBe(true);
  expect(recordChapterBreaking(quiet, news('오후 둘', d, pm + 20), at(d, pm + 25))).toBe(true);
});

it('오후 몫이 남으면 감기는 대기 중인 오전 기사를 건너뛰고 오후 몫 시각 뒤 기사나 큰 사건에서 멈춘다', () => {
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

/** 그날 세상의 기사를 정해 둔 판. 머리기사 예약은 세상의 기사 목록을 본다. */
function withNews(entries: NewsEntry[]) {
  const game = setup();
  const real = game.world;
  game.world = Object.assign(Object.create(real), {
    day: (n: number) => n === game.account.startDay ? { ...real.day(n), news: entries.map(entry => entry.item) } : real.day(n),
  });
  return game;
}

it('눈뜨기 전이나 건너뛴 시간에 나온 머리기사는 두 번째 자리를 잡지 않고, 저장해서 이어도 같다', () => {
  const d = setup().account.startDay;
  const dawn = news('새벽 머리기사', d, TIME.wakeMinute - 30, true);
  const first = news('첫 속보', d, 500);
  const skipped = news('건너뛴 머리기사', d, AFTERNOON_MINUTE + 20, true);
  const afternoon = news('오후', d, AFTERNOON_MINUTE + 90);
  for (const missed of [dawn, skipped]) {
    const game = withNews([missed, first, afternoon]);
    expect(recordChapterBreaking(game, first, at(d, 500))).toBe(true);
    const restored = { ...game, ...structuredClone(playState(game)) };
    for (const g of [game, restored]) {
      expect(canOpenChapterBreaking(g, at(d, afternoon.item.minute))).toBe(true);
      expect(inChapterBreakingQueue(g, afternoon, at(d, afternoon.item.minute))).toBe(true);
    }
    expect(recordChapterBreaking(restored, afternoon, at(d, afternoon.item.minute))).toBe(true);
    expect(restored.breaking?.ids).toEqual(['첫 속보', '오후']);
  }
});

it('첫 속보 뒤에 나올 머리기사는 나올 때까지 두 번째 자리를 지키고, 같은 때 나온 다른 기사보다 먼저다', () => {
  const d = setup().account.startDay;
  const first = news('첫 속보', d, 500);
  const before = news('먼저 나온 오후 기사', d, AFTERNOON_MINUTE + 10);
  const headline = news('머리기사', d, AFTERNOON_MINUTE + 60, true);
  const same = news('같은 때', d, AFTERNOON_MINUTE + 60);
  const game = withNews([first, before, headline, same]);
  recordChapterBreaking(game, first, at(d, 500));
  const restored = { ...game, ...structuredClone(playState(game)) };
  for (const g of [game, restored]) {
    expect(nextChapterBreakingAt(g, d)).toBe(headline.item.minute);
    expect(inChapterBreakingQueue(g, before, at(d, headline.item.minute))).toBe(false);
    expect(inChapterBreakingQueue(g, same, at(d, headline.item.minute))).toBe(false);
    expect(inChapterBreakingQueue(g, headline, at(d, headline.item.minute))).toBe(true);
    expect(nextStop(g, at(d, AFTERNOON_MINUTE), [before])).toEqual({ at: at(d, headline.item.minute), why: 'news' });
  }
});

it('오후에 열 기사가 없는 날은 오후 몫을 남기지 않고 오전 기사를 간격대로 열며, 저장해서 이어도 같다', () => {
  const d = setup().account.startDay;
  const first = news('첫 속보', d, 526);
  const morning = news('오전 기사', d, 655);
  const game = withNews([first, morning]);
  expect(recordChapterBreaking(game, first, at(d, 526))).toBe(true);
  expect(newsBetween(at(d, 650), at(d, 655), game.world).map(entry => entry.item.id)).toEqual(['오전 기사']);
  const restored = { ...game, ...structuredClone(playState(game)) };
  for (const g of [game, restored]) {
    expect(nextChapterBreakingAt(g, d)).toBe(541);
    expect(inChapterBreakingQueue(g, morning, at(d, 655))).toBe(true);
  }
  expect(recordChapterBreaking(restored, morning, at(d, 655))).toBe(true);
  expect(restored.breaking?.ids).toEqual(['첫 속보', '오전 기사']);

  // 20시 결산 뒤 밤 기사는 오후 몫으로 치지 않는다. 그래도 남은 자리가 있으면 그 기사가 쓴다.
  const night = news('밤 기사', d, TIME.afterClose + 60);
  const evening = withNews([first, morning, night]);
  recordChapterBreaking(evening, first, at(d, 526));
  expect(inChapterBreakingQueue(evening, morning, at(d, 655))).toBe(true);
  expect(inChapterBreakingQueue(evening, night, at(d, night.item.minute))).toBe(true);

  // 13시 뒤 기사가 있어도 이번 장 마감 뒤라 열 수 없으면 오후 몫으로 치지 않는다.
  const late = news('마감 뒤', d, AFTERNOON_MINUTE + 30);
  const closing = withNews([first, morning, late]);
  recordChapterBreaking(closing, first, at(d, 526));
  expect(inChapterBreakingQueue(closing, morning, at(d, 655))).toBe(false);
  closing.life!.deadline = at(d, AFTERNOON_MINUTE + 10);
  expect(inChapterBreakingQueue(closing, morning, at(d, 655))).toBe(true);
});

it('오후 몫을 남길지는 대기열과 같은 기사 목록으로 본다: 마감 후속 보도도 오후 기사다', () => {
  const d = setup().account.startDay;
  const first = news('첫 속보', d, 526);
  const signed: NewsEntry = { day: d, item: { ...news('계약 발표', d, 600).item, template: 'memory-supply', stage: 'signed', tag: '공식 발표' } };
  const morning = news('오전 기사', d, 655);
  const game = withNews([first, signed, morning]);
  const report = newsBetween(at(d, TIME.regularClose), at(d, TIME.regularClose + 1), game.world);
  expect(report.map(entry => entry.item.id)).toEqual(['계약 발표:market-close']);
  recordChapterBreaking(game, first, at(d, 526));
  expect(inChapterBreakingQueue(game, morning, at(d, 655))).toBe(false);
  expect(inChapterBreakingQueue(game, report[0]!, at(d, TIME.regularClose + 1))).toBe(true);
});
