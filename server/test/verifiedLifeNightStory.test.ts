// 새 판(life-v3)의 잠자기가 그날 밤 이야기 카드 시각에서 멈추는 것을 서버 재생도 같게 본다(클라이언트 ui/game.ts goToNightStory).
import { expect, it } from 'vitest';
import { seededLifeMarketsV3 } from '../../src/data/lifeMarkets.ts';
import { RUNNING_DATING, RUNNING_ENDED } from '../../src/data/romanceStoryCopy.ts';
import { TIME } from '../../src/data/time.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { bundleWindows } from '../../src/engine/lifeStoryBundle.ts';
import { applyLifeInput, freshLife, validInput } from '../src/verifiedLife.ts';

const runSeed = '0123456789abcdef0123456789abcdef';

it('잠자기 입력은 밤 이야기 표시를 하나만 더 받는다', () => {
  const at = { day: 10, minute: TIME.afterClose };
  expect(validInput({ kind: 'sleep', at, nightStory: true })).toBe(true);
  expect(validInput({ kind: 'sleep', at, nightStory: false })).toBe(false);
  expect(validInput({ kind: 'sleep', at, nightStory: true, weekendAlternative: true })).toBe(false);
});

it('35세 「밤 열 시의 메시지」: 밤 이야기 잠자기는 22:10까지, 다시 자면 아침, 카드가 없으면 거절한다', () => {
  const market = seededLifeMarketsV3(runSeed)[1]!;
  const world = openChapterMarket(market).world;
  const facts = [RUNNING_DATING, RUNNING_ENDED, 'returned-board:seen'];
  let run = freshLife(2, undefined, market);
  run.stories.push(...facts);
  run = applyLifeInput(run, { kind: 'start', speed: 1 }, world, 0);
  const deadline = chapterDeadline(world.calendar, run.account.startDay);
  const contact = bundleWindows(35, run.account, deadline, facts, world.calendar)
    .find(window => window.step === 'returned-contact')!;
  expect(world.calendar.dateOf(contact.from.day).slice(5)).toBe('11-08');
  const evening = { day: contact.from.day, minute: TIME.afterClose + 5 };

  // 클라이언트가 같은 엔진 함수(nightStoryStop)로 보는 멈춤은 src/engine/nightStoryStop.test.ts가 같은 22:10으로 확인한다
  run = applyLifeInput(run, { kind: 'sleep', at: evening, nightStory: true }, world, 0);
  expect(run.clock).toEqual(contact.from);
  // 카드 시각에서 다시 밤 이야기 잠자기를 보내면 남은 카드가 없어 거절한다
  expect(() => applyLifeInput(structuredClone(run), { kind: 'sleep', at: contact.from, nightStory: true }, world, 0)).toThrow();
  run = applyLifeInput(run, { kind: 'sleep', at: contact.from }, world, 0);
  expect(run.clock).toEqual({ day: contact.from.day + 1, minute: TIME.wakeMinute });
});
