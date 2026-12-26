// 새 판(life-v3) 잠자기: 그날 밤 이야기 카드가 남았으면 그 카드 시각까지만 가고 서버에 같은 입력을 보낸다.
import { afterEach, expect, it, vi } from 'vitest';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress } from '../engine/chapterProgress.ts';
import { chapterDeadline, type LifeFact } from '../engine/chapterLife.ts';
import type { GameTime } from '../engine/clock.ts';
import { weekday } from '../engine/calendar.ts';
import { bundleWindows, type BundleStep } from '../engine/lifeStoryBundle.ts';
import { sync } from '../engine/player.ts';
import type { saveChapter } from './chapterStore.ts';

vi.stubGlobal('location', { hash: '' });
const { canChooseWeekend, goToNightStory, goToSleep, newGame, nightStory } = await import('./game.ts');
const { playingSession } = await import('./chapterPlay.ts');
const { canRaceWeekend } = await import('./weekendRace.ts');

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

it('금요일 밤 이야기 카드: 주말 창의 잠자기·주말 자리·경마장도 그 카드 시각까지만 가고, 카드 뒤에는 주말로 넘어간다', async () => {
  vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
  const market = seededLifeMarketsV3('0123456789abcdef0123456789abcdef')[1]!;
  const { world } = openChapterMarket(market);
  const { calendar } = world;
  const game = newGame('검수', market.entryDate, world);
  const deadline = chapterDeadline(calendar, game.account.startDay);
  Object.assign(game.account, { lifeEventAge: 35, lifeEventDays: deadline.day - game.account.startDay + 1 });
  // 사흘의 「면접 날의 문자」(셋째 날 21:00)가 금요일에 오도록 첫 파산 날을 고른다(nightStoryStop.test.ts와 같은 기록)
  // 옷을 팔기로 하고(start:clothes), 사겠다는 사람과 약속하고(day1:seen), 역 앞에서 판(day2:honest) 기록
  const CHAIN = ['three-days-start:clothes', 'three-days-day1:seen', 'three-days-day2:honest'];
  const recovery = (bankrupt: number) => ({ phase: 'recovered' as const, remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false, events: [
    { kind: 'grace' as const, age: 35, date: calendar.dateOf(bankrupt - 5), minute: 1200, amount: 0 },
    { kind: 'bankrupt' as const, age: 35, date: calendar.dateOf(bankrupt), minute: 1200, amount: 1, before: 2, adjusted: 1, liquidated: 0 },
  ] });
  const text = Array.from({ length: 60 }, (_, i) => game.account.startDay + 20 + i).map(bankrupt => {
    const window = bundleWindows(35, { ...game.account, recovery: recovery(bankrupt) }, deadline, CHAIN, calendar, undefined,
      { day: game.account.startDay, minute: 0 }).find(window => window.step === ('three-days-clothes3-35' as BundleStep));
    return window && { bankrupt, window };
  }).find(found => found && weekday(calendar.epochDayOf(found.window.from.day)) === 5);
  if (!text) return expect.fail('금요일에 셋째 날 문자가 오는 기록이 없다');
  const facts: LifeFact[] = CHAIN.map((id, i) =>
    ({ id, storyId: 'three-days', kind: 'choice', chapter: 2, age: 35, date: calendar.dateOf(text.window.from.day - 2 + i), text: id }));
  const initial = { ...createChapterProgress('friday-night-story-test', { age: 35, target: 0, market }, game.account), facts };
  const write = vi.fn<typeof saveChapter>().mockImplementation(async (_, progress) => ({ ok: true, progress }));
  playingSession(game, initial, vi.fn(), write);
  game.account.recovery = recovery(text.bankrupt);
  const friday = { day: text.window.from.day, minute: TIME.afterClose + 5 };
  sync(game.account, world, friday);
  game.clock = { ...game.clock, game: friday, real: Date.now() };

  expect(text.window.from.minute).toBe(21 * 60);
  expect(canChooseWeekend(game, friday)).toBe(true);
  expect(canRaceWeekend(game, friday)).toBe(true);
  expect(nightStory(game, friday)?.at).toEqual(text.window.from);
  // 주말 창에서 무엇을 골라도(App.tsx openNightStory) 먼저 그 카드 시각으로 간다. 주말 자리를 넣은 잠자기도 자지 않는다
  expect(goToSleep(game, { day: friday.day, weekendPlace: 'park' })).toBeUndefined();
  expect(goToNightStory(game, friday.day)).toEqual(text.window.from);
  // 21:00에도 주말 창과 경마장은 그대로다. 카드를 닫은 뒤에는 주말로 넘어간다
  expect(canChooseWeekend(game, text.window.from)).toBe(true);
  expect(canRaceWeekend(game, text.window.from)).toBe(true);
  expect(goToNightStory(game, friday.day)).toBeUndefined();
  expect(goToSleep(game, { day: friday.day, weekendPlace: 'park' })).toEqual(text.window.from);
  expect(game.weekendVisit?.weekendPlace).toBe('park');
  expect(calendar.dateOf(game.clock.game.day) > calendar.dateOf(friday.day)).toBe(true);
});
