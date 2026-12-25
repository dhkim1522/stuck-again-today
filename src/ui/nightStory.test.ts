// 새 판(life-v3) 잠자기: 그날 밤 이야기 카드가 남았으면 그 카드 시각까지만 가고 서버에 같은 입력을 보낸다.
import { afterEach, expect, it, vi } from 'vitest';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress } from '../engine/chapterProgress.ts';
import { chapterDeadline, type LifeFact } from '../engine/chapterLife.ts';
import type { GameTime } from '../engine/clock.ts';
import { bundleWindows } from '../engine/lifeStoryBundle.ts';
import { sync } from '../engine/player.ts';
import type { saveChapter } from './chapterStore.ts';

vi.stubGlobal('location', { hash: '' });
const { goToNightStory, goToSleep, newGame, nightStory } = await import('./game.ts');
const { playingSession } = await import('./chapterPlay.ts');

afterEach(() => vi.restoreAllMocks());

const JOINED = 'proof-room-invite:join';

it('29세 「새벽종 인증 1관」: 결산 뒤 잠자기는 20:30에 멈춰 카드를 열고, 다시 누르면 아침으로 간다', async () => {
  vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
  const market = seededLifeMarketsV3('0123456789abcdef0123456789abcdef')[0]!;
  const { world } = openChapterMarket(market);
  const game = newGame('검수', market.entryDate, world);
  const facts: LifeFact[] = [{ id: JOINED, storyId: 'proof-room', kind: 'choice', chapter: 1, age: 29, date: market.entryDate, text: '인증방에 들어갔다.' }];
  const initial = { ...createChapterProgress('night-story-test', { age: 29, target: 0, market }, game.account), facts };
  const write = vi.fn<typeof saveChapter>().mockImplementation(async (_, progress) => ({ ok: true, progress }));
  playingSession(game, initial, vi.fn(), write);
  // 저장과 함께 서버로 보낼 입력(chapterPlay.ts recordTime)
  const inputs: unknown[] = [];
  const record = game.recordTime!;
  game.recordTime = input => { inputs.push(input); record(input); };
  const deadline = chapterDeadline(world.calendar, game.account.startDay);
  const look = bundleWindows(29, game.account, deadline, [JOINED], world.calendar)
    .find(window => window.step === 'proof-room-look')!;
  expect(look.from.minute).toBe(20 * 60 + 30);
  const go = (at: GameTime) => {
    sync(game.account, world, at);
    game.clock = { ...game.clock, game: at, real: Date.now() };
  };
  const evening = { day: look.from.day, minute: TIME.afterClose + 5 };
  go(evening);

  expect(nightStory(game, evening)).toEqual({ at: look.from, id: 'proof-room-look' });
  // 카드가 남은 밤에는 아침으로 자지 않는다(주말 고르기·약속 잠자기도 같은 함수를 지난다)
  expect(goToSleep(game, { day: evening.day })).toBeUndefined();
  expect(goToNightStory(game, evening.day - 1)).toBeUndefined();
  expect(goToNightStory(game, evening.day)).toEqual(look.from);
  expect(game.clock.game).toEqual(look.from);
  expect(inputs).toEqual([{ kind: 'sleep', at: evening, nightStory: true }]);

  // 카드를 닫은 뒤(고르지 않아도) 다시 누르면 아침으로
  expect(goToNightStory(game, look.from.day)).toBeUndefined();
  expect(goToSleep(game, { day: look.from.day })).toEqual(look.from);
  expect(game.clock.game).toEqual({ day: look.from.day + 1, minute: TIME.wakeMinute });
  expect(inputs.at(-1)).toEqual({ kind: 'sleep', at: look.from });
});
