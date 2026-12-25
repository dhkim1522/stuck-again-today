// 이야기 3 「돌아온 사람」을 실제 게임 세션으로 고르고, 저장된 입력을 서버 재생에 넣어 같은 기록과 계좌가 되는지 본다.
import { afterEach, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { REUNION_DATING, REUNION_STORY, RUNNING_DATING, RUNNING_ENDED, RUNNING_STORY } from '../data/romanceStoryCopy.ts';
import { RETURNED_PARTNER_BLIND, RETURNED_PARTNER_HAEWON, RETURNED_STORY } from '../data/stories/returned.ts';
import { TIME } from '../data/time.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, isChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import { bundleFactIds, bundleWindows, type BundleChoice, type BundleStep } from '../engine/lifeStoryBundle.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { goToSleep, newGame, playState } = await import('./game.ts');
const { bundleCardDetails, bundleWeekendOptions, chooseBundleCard, chooseBundleWeekend, romanceRaceNotices } = await import('./lifeStoryBundle.ts');

// 서버 재생 모듈은 워커 전용 타입(http.ts)을 끌어와 화면 쪽 tsc에 넣을 수 없다. 쓰는 두 함수만 좁은 모양으로 받는다.
interface ServerRun { account: Account; stories: string[] }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous: undefined, market: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());

const SEED = '0123456789abcdef0123456789abcdef';
const markets = seededLifeMarketsV3(SEED);
type Age = (typeof LIFE_AGES)[number];

function fact(id: string, storyId: string, age: Age, date: string): LifeFact {
  return { id, storyId, kind: 'choice', age, date, chapter: LIFE_AGES.indexOf(age) + 1, text: id };
}

function scenario(age: Age, facts: readonly LifeFact[]) {
  vi.spyOn(Date, 'now').mockReturnValue(100_000);
  const index = LIFE_AGES.indexOf(age);
  const market = markets[index]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('검수', market.entryDate, world);
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex]!, target: 0,
    date: markets[previousIndex]!.entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  const initial = { ...createChapterProgress('returned-test', { age, target: 0, market }, game.account),
    chapter: index + 1, revision: 3 * index, history, facts: [...facts] };
  expect(isChapterProgress(initial)).toBe(true);
  const writes: { progress: ChapterProgress; input?: LifeInput }[] = [];
  const write = async (_: unknown, progress: ChapterProgress, _finishing?: boolean, input?: LifeInput) => {
    writes.push({ progress: structuredClone(progress), input: input && structuredClone(input) });
    return { ok: true, progress } as const;
  };
  const problems = vi.fn();
  playingSession(game, initial, problems, write);
  function at(time: GameTime) {
    if (game.account.at.day < time.day) {
      game.account.at = { day: time.day, minute: TIME.wakeMinute - 1 };
      game.account.livingPaidThrough = world.calendar.epochDayOf(time.day) - 1;
    }
    sync(game.account, world, time);
    game.clock = { ...game.clock, real: Date.now(), game: time };
  }
  const ids = () => bundleFactIds(game.life!.facts);
  function window(step: BundleStep) {
    return bundleWindows(age, game.account, game.life!.deadline, ids(), world.calendar, undefined, game.clock.game)
      .find(window => window.step === step);
  }
  async function choose(step: BundleStep, choice: BundleChoice) {
    const open = window(step);
    expect(open, step).toBeDefined();
    at(open!.from);
    const result = await chooseBundleCard(game, step, choice);
    expect(result, step).toBeDefined();
    expect(problems, step).not.toHaveBeenCalled();
  }
  /** 카드가 닫힐 때까지 답하지 않는다. */
  async function miss(step: BundleStep) {
    const open = window(step)!;
    expect(open, step).toBeDefined();
    at(open.until);
    await game.persist!();
    expect(problems, step).not.toHaveBeenCalled();
  }
  function reopen() {
    const saved = writes.at(-1)!.progress as ChapterProgress & { play: ReturnType<typeof playState> };
    return playingSession({ ...structuredClone(saved.play), account: structuredClone(saved.account), world }, saved, vi.fn(), write).game;
  }
  /** 저장된 입력을 순서대로 서버 재생에 넣는다. */
  function replay() {
    const run = freshLife(index + 1, undefined, market);
    run.account.cash = run.account.base = game.account.base;
    run.stories = bundleFactIds(facts);
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const { input } of writes) if (input) applyLifeInput(run, input, world, 0);
    applyLifeInput(run, { kind: 'speed', at: game.clock.game, speed: 2 }, world, 0);
    return run;
  }
  /** 그 카드가 열린 때의 화면 위 장소 */
  function placeOf(step: BundleStep) {
    const open = window(step)!;
    return bundleCardDetails(game, open.from).find(card => card.id === step)?.place;
  }
  return { at, choose, game, ids, miss, placeOf, reopen, replay, window, writes, world };
}

const jian = [fact(RUNNING_DATING, RUNNING_STORY, 29, '2026-08-10'), fact(RUNNING_ENDED, RUNNING_STORY, 35, '2032-06-03')];
const haewon = [...jian, fact(REUNION_DATING, REUNION_STORY, 35, '2032-09-30')];
const returned = (ids: readonly string[]) => ids.filter(id => id.startsWith('returned-'));
// 시험 세션의 계좌는 서버의 생활 계좌와 월급·생활비 설정이 달라 총액은 비교하지 않는다. 이 이야기가 움직인 돈만 본다.
const cardFlows = (ledger: readonly { kind: string; card?: string; amount: number }[]) =>
  ledger.filter(entry => entry.kind === 'card' && entry.card?.startsWith('returned-')).map(entry => [entry.card, entry.amount]);

it('「다」 해원과 헤어지고 지안에게 돌아간 판은 서버 재생과 기록이 같고 이어하기에서 지금 사람이 남는다', async () => {
  const run = scenario(35, haewon);
  await run.choose('returned-board', 'seen');
  await run.choose('returned-contact', 'reply');
  // 지금 사람은 첫 메시지를 고를 때 함께 남는다. 고른 뒤에는 그 카드가 닫혀 다시 읽을 수 없다.
  expect(returned(run.ids())).toEqual(['returned-board:seen', RETURNED_PARTNER_HAEWON, 'returned-contact:reply']);
  expect(run.writes.at(-1)!.input).toMatchObject({ kind: 'bundle', step: 'returned-contact', choice: 'reply' });
  const reopened = run.reopen();
  expect(bundleFactIds(reopened.life!.facts)).toContain(RETURNED_PARTNER_HAEWON);
  const tell = run.window('returned-tell')!;
  run.at(tell.from);
  expect(bundleCardDetails(reopened, tell.from).find(card => card.id === 'returned-tell')).toMatchObject({ title: '해원과의 통화' });
  await run.choose('returned-tell', 'tell');
  await run.choose('returned-second', 'go');
  expect(run.placeOf('returned-rain-ex')).toEqual({ label: '공원', street: true });
  await run.choose('returned-rain-ex', 'hold');
  expect(run.placeOf('returned-confess')).toEqual({ label: '식당' });
  await run.choose('returned-confess', 'break');
  expect(run.placeOf('returned-answer')).toEqual({ label: '식당' });
  await run.choose('returned-answer', 'seen');
  expect(run.placeOf('returned-again')).toBeUndefined();
  await run.choose('returned-again', 'go');
  const ids = returned(run.ids());
  expect(ids).toEqual(['returned-board:seen', RETURNED_PARTNER_HAEWON, 'returned-contact:reply', 'returned-tell:tell',
    'returned-second:go', 'returned-rain-ex:hold', 'returned-confess:break', 'returned-answer:seen', 'returned-again:go']);
  expect(run.game.life!.facts.find(item => item.id === 'returned-again:go')).toMatchObject({ storyId: RETURNED_STORY, age: 35 });
  const server = run.replay();
  expect(returned(server.stories)).toEqual(ids);
  expect(cardFlows(server.account.ledger)).toEqual(cardFlows(run.game.account.ledger));
});

it('「파」 소개팅 상대 판에서 답하지 않고 넘긴 카드도 서버 재생이 같은 놓침을 남긴다', async () => {
  const run = scenario(35, [...jian, fact('blind-date-weekend-yes', 'blind-date', 35, '2032-01-24'),
    fact('blind-date-relationship-dating', 'blind-date', 35, '2032-01-31')]);
  await run.choose('returned-board', 'seen');
  await run.choose('returned-contact', 'reply');
  await run.choose('returned-tell', 'hide');
  expect(run.placeOf('returned-seen')).toEqual({ label: '카페' });
  await run.miss('returned-seen');
  expect(run.placeOf('returned-rain-partner')).toEqual({ label: '공원', street: true });
  await run.miss('returned-rain-partner');
  const after = run.window('returned-after')!;
  run.at(after.from);
  expect(bundleCardDetails(run.game, after.from).find(card => card.id === 'returned-after')?.text).toContain('정류장');
  await run.choose('returned-after', 'seen');
  const ids = returned(run.ids());
  expect(ids).toEqual(['returned-board:seen', RETURNED_PARTNER_BLIND, 'returned-contact:reply', 'returned-tell:hide',
    'returned-seen:missed', 'returned-rain-partner:missed', 'returned-after:seen']);
  expect(run.game.life!.facts.find(item => item.id === 'returned-rain-partner:missed')?.text).toBe('정류장으로 건너가지 못했다.');
  expect(returned(run.replay().stories)).toEqual(ids);
});

it('45세 결혼식에 다녀오면 축의금이 빠지고 서버 재생도 같은 금액을 뺀다', async () => {
  const previous = [...haewon, ...['returned-board:seen', RETURNED_PARTNER_HAEWON, 'returned-contact:reply', 'returned-tell:tell',
    'returned-second:go', 'returned-rain-ex:let', 'returned-after:seen'].map(id => fact(id, RETURNED_STORY, 35, '2032-11-15'))];
  const run = scenario(45, previous);
  await run.choose('returned-wedding-invite', 'go');
  const wedding = run.window('returned-wedding')!;
  expect(wedding.weekendDate).toBe('2042-03-08');
  run.at(wedding.from);
  expect(bundleWeekendOptions(run.game, wedding.from)).toMatchObject([{ place: 'returned-wedding', cost: 50_000, minutes: 120 }]);
  const before = run.game.account.cash;
  expect(await chooseBundleWeekend(run.game, 'returned-wedding')).toEqual(wedding.from);
  expect(run.game.life!.facts.find(item => item.id === 'returned-wedding:yes')?.text).toContain('우산은 잘 쓰느냐');
  const server = run.replay();
  expect(returned(server.stories)).toEqual(returned(run.ids()));
  expect(cardFlows(run.game.account.ledger)).toEqual([['returned-wedding', -50_000]]);
  expect(cardFlows(server.account.ledger)).toEqual(cardFlows(run.game.account.ledger));
  expect(before - run.game.account.cash).toBeGreaterThanOrEqual(50_000);
});

it('결혼식 주말에 집에서 쉬면 「가지 않음」이 남고 서버 재생도 같다', async () => {
  const previous = [...haewon, ...['returned-board:seen', RETURNED_PARTNER_HAEWON, 'returned-contact:reply', 'returned-tell:tell',
    'returned-second:go', 'returned-rain-ex:let', 'returned-after:seen'].map(id => fact(id, RETURNED_STORY, 35, '2032-11-15'))];
  const run = scenario(45, previous);
  await run.choose('returned-wedding-invite', 'go');
  const wedding = run.window('returned-wedding')!;
  run.at(wedding.from);
  expect(goToSleep(run.game, { day: wedding.from.day, weekendPlace: 'home', weekendAppointment: true })).toEqual(wedding.from);
  await run.game.persist!();
  expect(run.game.life!.facts.find(item => item.id === 'returned-wedding:no')?.text).toBe('달리기 모임 사람의 결혼식에 가지 않았다.');
  expect(run.ids()).not.toContain('returned-wedding:missed');
  expect(returned(run.replay().stories)).toEqual(returned(run.ids()));
  expect(cardFlows(run.game.account.ledger)).toEqual([]);
});

it('경마 화면은 결혼식 약속에 「결혼식」, 다른 만남에 「만남」이라고 알린다', () => {
  expect(romanceRaceNotices([{ place: 'returned-wedding', romanceAppointment: true }])).toEqual(['베팅하거나 관전하면 이번 주말 결혼식에 가지 않아요.']);
  expect(romanceRaceNotices([{ place: 'returned-wedding-late', romanceAppointment: true }])).toEqual(['베팅하거나 관전하면 이번 주말 결혼식에 가지 않아요.']);
  expect(romanceRaceNotices([{ place: 'running-walk', romanceAppointment: true }])).toEqual(['베팅하거나 관전하면 이번 주말 만남에 가지 않아요.']);
  expect(romanceRaceNotices([{ place: 'lease-visit' }])).toEqual([]);
});
