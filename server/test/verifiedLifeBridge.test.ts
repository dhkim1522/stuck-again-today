// 큰일 뒤의 빈자리를 잇는 장면(다1~다8, life-v3 판)을 서버 재생도 클라이언트와 같은 창·숨은 기록으로 받는다.
// 장면별 조건은 src/engine/bridgeStory.test.ts가 확인한다.
import { expect, it } from 'vitest';
import { seededLifeMarketsV3 } from '../../src/data/lifeMarkets.ts';
import { RUNNING_DATING } from '../../src/data/romanceStoryCopy.ts';
import { bridgeTellWith } from '../../src/data/stories/bridge.ts';
import { TIME } from '../../src/data/time.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { bundleWindows, type BundleStep } from '../../src/engine/lifeStoryBundle.ts';
import { applyLifeInput, freshLife } from '../src/verifiedLife.ts';

const runSeed = '0123456789abcdef0123456789abcdef';

function fixture(chapter: number, facts: readonly string[]) {
  const market = seededLifeMarketsV3(runSeed)[chapter - 1]!;
  const world = openChapterMarket(market).world;
  let run = freshLife(chapter, undefined, market);
  run.stories.push(...facts);
  run = applyLifeInput(run, { kind: 'start', speed: 1 }, world, 0);
  const deadline = chapterDeadline(world.calendar, run.account.startDay);
  const window = (step: BundleStep) => bundleWindows(run.account.lifeEventAge!, run.account, deadline, run.stories, world.calendar)
    .find(item => item.step === step);
  return { world, deadline, get run() { return run; }, set run(next) { run = next; }, window };
}

it('29세 「두 번 쓴 이름」: 서버는 09-15 19:10 창에서 고른 기록을 받는다', { timeout: 20_000 }, () => {
  const f = fixture(1, [RUNNING_DATING]);
  const card = f.window('bridge-jian-autumn-1')!;
  expect(f.world.calendar.dateOf(card.from.day).slice(5)).toBe('09-15');
  expect(card.from.minute).toBe(19 * 60 + 10);
  expect(() => applyLifeInput(structuredClone(f.run), { kind: 'bundle', step: 'bridge-jian-autumn-1', choice: 'first',
    at: { ...card.from, minute: card.from.minute - 1 } }, f.world, 0)).toThrow();
  f.run = applyLifeInput(f.run, { kind: 'bundle', step: 'bridge-jian-autumn-1', choice: 'first', at: card.from }, f.world, 0);
  expect(f.run.stories).toContain('bridge-jian-autumn-1:first');
});

it('35세 반대매매 날 밤: 밤 이야기 잠자기는 21:30에 멈추고, 전화를 걸면 10분 뒤로 간다', () => {
  const f = fixture(2, []);
  const start = f.run.account.startDay;
  // 장 초반의 조용한 날에 반대매매가 난 계좌(엔진 시험과 같은 장부 모양)
  let day = start + 5;
  for (; day < start + 60; day++) {
    f.run.account.ledger = [{ day, minute: 540, kind: 'sell', stock: 'x', qty: 1, price: 1, amount: 1, forced: true }];
    if (f.window('bridge-margin-night-35')?.from.day === day) break;
  }
  const card = f.window('bridge-margin-night-35')!;
  expect(card.from).toEqual({ day, minute: 21 * 60 + 30 });
  f.run = applyLifeInput(f.run, { kind: 'sleep', at: { day, minute: TIME.afterClose + 5 }, nightStory: true }, f.world, 0);
  expect(f.run.clock).toEqual(card.from);
  // 클라이언트(chapterPlay.ts persist)와 같이 입력 뒤에 다 카드 때를 적는다. 점심 내기와 생활 카드 시각이 읽는다
  expect(f.run.account.lifeCardLog?.bridge).toContainEqual(card.from);
  f.run = applyLifeInput(f.run, { kind: 'bundle', step: 'bridge-margin-night-35', choice: 'more', at: card.from }, f.world, 0);
  expect(f.run.clock).toEqual({ day, minute: 21 * 60 + 40 });
  expect(f.run.stories).toContain('bridge-margin-night-35:more');
  // 고른 뒤 계획에서 빠져도 그날 기록은 남는다
  expect(f.run.account.lifeCardLog?.bridge).toContainEqual(card.from);
});

it('35세 파산 며칠 뒤: 누구에게 열었는지(숨은 기록)를 고른 기록보다 먼저 남긴다', () => {
  const f = fixture(2, [RUNNING_DATING]);
  const date = f.world.calendar.dateOf(f.world.calendar.indexOf(`${f.world.calendar.dateOf(f.run.account.startDay).slice(0, 4)}-06-02`));
  f.run.account.recovery = { phase: 'normal', remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false,
    events: [{ kind: 'bankrupt', age: 35, date, minute: 1200, amount: 1, before: 2, adjusted: 1, liquidated: 0 }] };
  const card = f.window('bridge-tell-35')!;
  f.run = applyLifeInput(f.run, { kind: 'bundle', step: 'bridge-tell-35', choice: 'tell', at: card.from }, f.world, 0);
  const stories = f.run.stories;
  expect(stories.indexOf(bridgeTellWith('jian', 35))).toBeGreaterThanOrEqual(0);
  expect(stories.indexOf(bridgeTellWith('jian', 35))).toBeLessThan(stories.indexOf('bridge-tell-35:tell'));
  expect(stories).toContain(`bridge-tell-at-35:${card.from.day}`);
});
