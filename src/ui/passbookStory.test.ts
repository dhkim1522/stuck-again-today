// 이야기 5 「아버지의 통장」을 실제 게임 세션으로 고르고, 저장된 입력을 서버 재생에 넣어 같은 기록과 계좌가 되는지 본다.
import { afterEach, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { PASSBOOK_STORY } from '../data/stories/passbook.ts';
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
const V3 = seededLifeMarketsV3(SEED);
type Age = (typeof LIFE_AGES)[number];

function fact(id: string, storyId: string, age: Age, date: string): LifeFact {
  return { id, storyId, kind: 'choice', age, date, chapter: LIFE_AGES.indexOf(age) + 1, text: id };
}

function scenario(age: Age, facts: readonly LifeFact[], markets = V3) {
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
  const initial = { ...createChapterProgress('passbook-test', { age, target: 0, market }, game.account),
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

const passbook = (ids: readonly string[]) => ids.filter(id => id.startsWith('passbook-'));
const cardFlows = (ledger: readonly { kind: string; card?: string; amount: number }[]) =>
  ledger.filter(entry => entry.kind === 'card' && entry.card?.startsWith('passbook-')).map(entry => [entry.card, entry.amount]);
const text = (run: ReturnType<typeof scenario>, step: BundleStep) => {
  const open = run.window(step)!;
  return bundleCardDetails(run.game, open.from).find(card => card.id === step)?.text;
};
/** 엄마의 전화에서 간다고 하고 토요일에 본가에 다녀온다. */
async function goHome(run: ReturnType<typeof scenario>) {
  await run.choose('passbook-call', 'go');
  const home = run.window('passbook-home')!;
  expect(home.weekendDate).toBe('2042-10-11');
  run.at(home.from);
  expect(bundleWeekendOptions(run.game, home.from)).toMatchObject([{ place: 'passbook-home', minutes: 180, cost: 0, romanceAppointment: true }]);
  expect(await chooseBundleWeekend(run.game, 'passbook-home')).toEqual(home.from);
  expect(run.game.life!.facts.find(item => item.id === 'passbook-home:yes')?.text).toContain('아버지 이름의 통장');
}
const at45 = (ids: readonly string[]) => ids.map(id => fact(id, PASSBOOK_STORY, 45, '2042-10-13'));

it('판 판은 금요일 문자에 답하면 31,000원이 들어오고 서버 재생도 같은 돈과 기록을 남긴다', async () => {
  const run = scenario(45, []);
  await goHome(run);
  await run.choose('passbook-open', 'ask');
  expect(text(run, 'passbook-story')).toContain('네 돌 반지 판 돈으로 샀다');
  await run.choose('passbook-story', 'sell');
  const sold = run.window('passbook-sold')!;
  expect(run.world.calendar.dateOf(sold.from.day)).toBe('2042-10-17');
  run.at(sold.from);
  const before = run.game.account.cash;
  await run.choose('passbook-sold', 'seen');
  expect(run.game.account.cash - before).toBe(31_000);
  expect(cardFlows(run.game.account.ledger)).toEqual([['passbook-sold', 31_000]]);
  // 서랍 판과 상자 판의 12월 카드는 뜨지 않는다.
  expect(run.window('passbook-parcel')).toBeUndefined();
  expect(run.window('passbook-father-call')).toBeUndefined();
  const server = run.replay();
  expect(passbook(server.stories)).toEqual(passbook(run.ids()));
  expect(passbook(run.ids())).toEqual(['passbook-call:go', 'passbook-home:yes', 'passbook-open:ask', 'passbook-story:sell', 'passbook-sold:seen']);
  expect(cardFlows(server.account.ledger)).toEqual(cardFlows(run.game.account.ledger));
  const reopened = run.reopen();
  expect(passbook(bundleFactIds(reopened.life!.facts))).toEqual(passbook(run.ids()));
});

it('통장 카드를 그날 밤 못 보고 다음 날 아침에 열면 상자 앞이 아닌 떠올리는 글과 휴대폰 그림이고, 기록은 같다', async () => {
  const run = scenario(45, []);
  await goHome(run);
  const open = run.window('passbook-open')!;
  const card = (game: typeof run.game, t: GameTime) => bundleCardDetails(game, t).find(item => item.id === 'passbook-open')!;
  run.at(open.from);
  expect(card(run.game, open.from).text).toMatch(/^본가에서 가져온 상자 맨 위에/);
  expect(card(run.game, open.from).art).toContain('passbookBox');
  const morning = { day: open.from.day + 1, minute: 7 * 60 + 36 };
  run.at(morning);
  await run.game.persist!();
  for (const game of [run.game, run.reopen()]) {
    expect(card(game, morning).title).toBe('아버지 이름의 통장');
    expect(card(game, morning).text).toMatch(/^상자 맨 위에 둔 그 통장이 자꾸 떠오른다\./);
    expect(card(game, morning).art).toContain('lifeMessages');
  }
  await chooseBundleCard(run.game, 'passbook-open', 'ask');
  expect(run.game.life!.facts.find(item => item.id === 'passbook-open:ask')?.text).toBe('아버지에게 전화를 걸어 서랍에서 나온 통장을 물었다.');
  expect(passbook(run.replay().stories)).toEqual(passbook(run.ids()));
});

it('금요일 문자를 놓친 판은 돈이 들어오지 않고 서버도 같은 놓침을 남긴다', async () => {
  const run = scenario(45, []);
  await goHome(run);
  await run.choose('passbook-open', 'ask');
  await run.choose('passbook-story', 'sell');
  await run.miss('passbook-sold');
  expect(run.ids()).toContain('passbook-sold:missed');
  expect(cardFlows(run.game.account.ledger)).toEqual([]);
  const server = run.replay();
  expect(passbook(server.stories)).toEqual(passbook(run.ids()));
  expect(cardFlows(server.account.ledger)).toEqual([]);
});

it('둔 판은 아버지의 대답에서 끝나고 12월 카드가 뜨지 않는다', async () => {
  const run = scenario(45, []);
  await goHome(run);
  await run.choose('passbook-open', 'ask');
  await run.choose('passbook-story', 'hold');
  expect(run.window('passbook-sold')).toBeUndefined();
  expect(run.window('passbook-parcel')).toBeUndefined();
  expect(run.window('passbook-father-call')).toBeUndefined();
  expect(passbook(run.replay().stories)).toEqual(['passbook-call:go', 'passbook-home:yes', 'passbook-open:ask', 'passbook-story:hold']);
});

it('서랍에 넣어 둔 판은 12월에 아버지가 서랍 이야기로 전화한다', async () => {
  const run = scenario(45, []);
  await goHome(run);
  await run.choose('passbook-open', 'keep');
  expect(run.window('passbook-story')).toBeUndefined();
  expect(run.window('passbook-parcel')).toBeUndefined();
  expect(text(run, 'passbook-father-call')).toContain('네 방 서랍이 비었더라');
  await run.choose('passbook-father-call', 'seen');
  expect(passbook(run.replay().stories)).toEqual(passbook(run.ids()));
});

it('본가에 가기 어렵다고 한 판은 12월에 상자로 통장을 받고 아버지가 상자 이야기로 전화한다', async () => {
  const run = scenario(45, []);
  await run.choose('passbook-call', 'later');
  expect(run.window('passbook-home')).toBeUndefined();
  expect(run.window('passbook-open')).toBeUndefined();
  const parcel = run.window('passbook-parcel')!;
  expect(run.world.calendar.dateOf(parcel.from.day)).toBe('2042-12-02');
  await run.choose('passbook-parcel', 'seen');
  expect(text(run, 'passbook-father-call')).toContain('상자에 통장 하나 딸려 갔지');
  await run.choose('passbook-father-call', 'seen');
  expect(passbook(run.replay().stories)).toEqual(['passbook-call:later', 'passbook-parcel:seen', 'passbook-father-call:seen']);
});

it('본가 약속이 있는 주말에 집에서 쉬면 「가지 않음」이 남고 서버도 같고, 상자가 온다', async () => {
  const run = scenario(45, []);
  await run.choose('passbook-call', 'go');
  const home = run.window('passbook-home')!;
  run.at(home.from);
  expect(home.choices).toEqual(['yes']);
  expect(goToSleep(run.game, { day: home.from.day, weekendPlace: 'home', weekendAppointment: true })).toEqual(home.from);
  await run.game.persist!();
  expect(run.ids()).toContain('passbook-home:no');
  expect(run.game.life!.facts.find(item => item.id === 'passbook-home:no')?.text).toBe('이번 주말에는 본가에 가지 않았다.');
  expect(passbook(run.replay().stories)).toEqual(passbook(run.ids()));
  expect(run.window('passbook-open')).toBeUndefined();
  expect(run.window('passbook-parcel')).toBeDefined();
});

it('엄마의 전화를 놓친 판도 상자가 오고, 상자와 아버지의 전화를 모두 놓치면 67세 서랍이 열리지 않는다', async () => {
  const run = scenario(45, []);
  await run.miss('passbook-call');
  expect(run.ids()).toContain('passbook-call:missed');
  await run.miss('passbook-parcel');
  await run.miss('passbook-father-call');
  expect(passbook(run.replay().stories)).toEqual(['passbook-call:missed', 'passbook-parcel:missed', 'passbook-father-call:missed']);
  const later = scenario(67, at45(['passbook-call:missed', 'passbook-parcel:missed', 'passbook-father-call:missed']));
  expect(later.window('passbook-drawer')).toBeUndefined();
});

it('67세 서랍 카드는 45세의 갈래마다 본문과 결과가 다르고 서버 재생과 기록이 같다', async () => {
  const cases: [string[], string, string][] = [
    [['passbook-call:go', 'passbook-home:yes', 'passbook-open:ask', 'passbook-story:sell', 'passbook-sold:seen'],
      '아직도 두 주라고 적혀 있다', '이미 판 두 주가 그대로 적힌 아버지 통장을 서랍에 두었다.'],
    [['passbook-call:go', 'passbook-home:yes', 'passbook-open:ask', 'passbook-story:missed'],
      '본전이 왔는지는 찾아보지 않았다', '아버지가 못 판 두 주의 통장을 그대로 두고 서랍을 닫았다.'],
    [['passbook-call:later', 'passbook-parcel:seen', 'passbook-father-call:missed'],
      '끝내 못 들었다', '왜 안 팔았는지 듣지 못한 아버지 통장을 서랍에 그대로 두었다.'],
  ];
  for (const [ids, body, result] of cases) {
    const run = scenario(67, at45(ids));
    const drawer = run.window('passbook-drawer')!;
    expect(run.world.calendar.dateOf(drawer.from.day)).toBe('2064-03-10');
    expect(text(run, 'passbook-drawer')).toContain(body);
    await run.choose('passbook-drawer', 'seen');
    expect(run.game.life!.facts.find(item => item.id === 'passbook-drawer:seen')?.text).toBe(result);
    expect(passbook(run.replay().stories)).toEqual(passbook(run.ids()));
  }
});

it('예전 판(life-v2)에는 엄마의 전화가 뜨지 않는다', () => {
  const run = scenario(45, [], seededLifeMarketsV2(SEED));
  expect(run.window('passbook-call')).toBeUndefined();
});

it('경마 화면은 본가 약속에 「본가」라고 알린다', () => {
  expect(romanceRaceNotices([{ place: 'passbook-home', romanceAppointment: true }])).toEqual(['베팅하거나 관전하면 이번 주말 본가에 가지 않아요.']);
  expect(romanceRaceNotices([{ place: 'passbook-home', romanceAppointment: true }, { place: 'running-walk', romanceAppointment: true }]))
    .toEqual(['베팅하거나 관전하면 이번 주말 본가에 가지 않아요.', '베팅하거나 관전하면 이번 주말 만남에 가지 않아요.']);
});
