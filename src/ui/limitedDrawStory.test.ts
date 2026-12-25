// 이야기 6 「한정판 추첨」을 실제 게임 세션으로 고르고, 저장된 입력을 서버 재생에 넣어 같은 기록과 계좌가 되는지 본다.
// 당첨과 뒷시세는 판 시드로 정해지므로, 원하는 갈래가 나오는 시드를 storyRoll로 찾아 쓴다.
import { afterEach, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { LIMITED_DRAW_STORY } from '../data/stories/limitedDraw.ts';
import { TIME } from '../data/time.ts';
import { investProfit } from '../engine/account/valuation.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, isChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import { bundleFactIds, bundleWindows, storyRoll, type BundleChoice, type BundleStep } from '../engine/lifeStoryBundle.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { newGame, playState } = await import('./game.ts');
const { bundleAppointments, bundleCardDetails, chooseBundleCard } = await import('./lifeStoryBundle.ts');

interface ServerRun { account: Account; stories: string[] }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous: undefined, market: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());

type Age = (typeof LIFE_AGES)[number];
const roll = (seed: string, age: 35 | 45, what: 'result' | 'price') =>
  storyRoll({ lifeMarketSeed: `life-v3:${seed}:${LIFE_AGES.indexOf(age) + 1}` }, `draw-${age}-${what}:`);
/** 조건에 맞는 첫 판 시드 */
function seedWhere(match: (r: (age: 35 | 45, what: 'result' | 'price') => number) => boolean) {
  for (let i = 0; i < 10_000; i++) {
    const seed = i.toString(16).padStart(32, '0');
    if (match((age, what) => roll(seed, age, what))) return seed;
  }
  throw new Error('no seed');
}
const WIN35_UP = seedWhere(r => r(35, 'result') < 1 / 3 && r(35, 'price') < 1 / 2);
const WIN35_DOWN = seedWhere(r => r(35, 'result') < 1 / 3 && r(35, 'price') >= 1 / 2);
const LOSE35_UP = seedWhere(r => r(35, 'result') >= 1 / 3 && r(35, 'price') < 1 / 2);
/** 45세 굴림이 1/3과 2/3 사이: 35세에 떨어진 판만 붙는다. */
const SECOND_CHANCE = seedWhere(r => { const x = r(45, 'result'); return x >= 1 / 3 && x < 2 / 3; });
/** 45세에 누구도 붙지 않는 판 */
const LOSE45 = seedWhere(r => r(45, 'result') >= 2 / 3);
/** 45세에 누구나 붙고 시세가 오르는 판 */
const WIN45_UP = seedWhere(r => r(45, 'result') < 1 / 4 && r(45, 'price') < 1 / 2);

function fact(id: string, age: Age, date: string): LifeFact {
  return { id, storyId: LIMITED_DRAW_STORY, kind: 'choice', age, date, chapter: LIFE_AGES.indexOf(age) + 1, text: id };
}

function scenario(age: Age, seed: string, facts: readonly LifeFact[] = [], markets = seededLifeMarketsV3(seed)) {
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
  const initial = { ...createChapterProgress('draw-test', { age, target: 0, market }, game.account),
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
  /** 그 카드가 열린 때로 가서 고른다. 표시(당첨)는 카드가 열리는 순간 정해진다. */
  async function choose(step: BundleStep, choice: BundleChoice) {
    const open = window(step);
    expect(open, step).toBeDefined();
    at(open!.from);
    await game.persist!();
    const result = await chooseBundleCard(game, step, choice);
    expect(result, step).toBeDefined();
    expect(problems, step).not.toHaveBeenCalled();
  }
  async function miss(step: BundleStep) {
    const open = window(step)!;
    expect(open, step).toBeDefined();
    at(open.until);
    await game.persist!();
    expect(problems, step).not.toHaveBeenCalled();
  }
  /** 카드가 열린 순간의 화면 카드. 그 시각까지 저장해 숨은 기록(당첨·시세)을 남긴다. */
  async function card(step: BundleStep) {
    const open = window(step);
    expect(open, step).toBeDefined();
    at(open!.from);
    await game.persist!();
    return bundleCardDetails(game, open!.from).find(card => card.id === step)!;
  }
  /** 오후 세 시 발표 시각으로 간다. 떨어진 판의 카드는 이때부터 보인다. */
  async function announce() {
    const open = window(`draw-${age}-buy` as BundleStep);
    expect(open).toBeDefined();
    at(open!.from);
    await game.persist!();
  }
  function reopen() {
    const saved = writes.at(-1)!.progress as ChapterProgress & { play: ReturnType<typeof playState> };
    return playingSession({ ...structuredClone(saved.play), account: structuredClone(saved.account), world }, saved, vi.fn(), write).game;
  }
  function replay() {
    const run = freshLife(index + 1, undefined, market);
    run.account.cash = run.account.base = game.account.base;
    run.stories = bundleFactIds(facts);
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const { input } of writes) if (input) applyLifeInput(run, input, world, 0);
    applyLifeInput(run, { kind: 'speed', at: game.clock.game, speed: 2 }, world, 0);
    return run;
  }
  const profit = () => investProfit(game.account, world, game.clock.game).amount;
  return { announce, at, card, choose, game, ids, miss, profit, reopen, replay, window, world };
}

/** 서버는 기록을 집합으로만 읽는다. 시간을 한 번에 건너뛴 재생은 같은 기록을 다른 순서로 남길 수 있어 정렬해 견준다. */
const draw = (ids: readonly string[]) => ids.filter(id => id.startsWith('draw-'));
const drawSet = (ids: readonly string[]) => draw(ids).sort();
const flows = (ledger: readonly { kind: string; card?: string; amount: number }[]) =>
  ledger.filter(entry => entry.kind === 'card' && entry.card?.startsWith('draw-')).map(entry => [entry.card, entry.amount]);

it('당첨 판은 결제하고 뜯지 않고 되팔면 웃돈이 들어오고, 투자 손익은 그대로이며 서버 재생도 같다', async () => {
  const run = scenario(35, WIN35_UP);
  await run.choose('draw-35-entry', 'apply');
  // 발표 전에는 일정표에 발표 시각만 보이고, 열린 뒤에는 사라진다.
  const buy = run.window('draw-35-buy')!;
  expect(run.world.calendar.dateOf(buy.from.day)).toBe('2032-08-12');
  expect(bundleAppointments(run.game, run.game.clock.game)).toMatchObject([{ id: 'draw-35-buy', title: '구름밟기 0호 추첨 발표' }]);
  const shown = await run.card('draw-35-buy');
  expect(bundleAppointments(run.game, run.game.clock.game)).toEqual([]);
  expect(shown.title).toBe('오후 세 시의 알림');
  expect(shown.shortfall).toBe('결제할 돈이 부족해요.');
  expect(shown.actions.find(action => action.choice === 'buy')).toMatchObject({ cost: 259_000, requiredCash: 259_000 });
  const profit = run.profit();
  await run.choose('draw-35-buy', 'buy');
  expect(run.window('draw-35-lost')).toBeUndefined();
  expect(run.window('draw-35-resale')).toBeUndefined();
  expect((await run.card('draw-35-use')).actions.find(action => action.choice === 'resell')).toMatchObject({ cost: -520_000 });
  await run.choose('draw-35-use', 'resell');
  expect(flows(run.game.account.ledger)).toEqual([['draw-35-buy', -259_000], ['draw-35-use', 520_000]]);
  expect(run.profit()).toBe(profit);
  expect((await run.card('draw-35-after')).text).toContain('내가 판 값은 52만 원이다');
  await run.choose('draw-35-after', 'seen');
  expect(draw(run.ids())).toEqual(['draw-35-entry:apply', 'draw-35-result:win', 'draw-35-buy:buy', 'draw-35-use:resell',
    'draw-35-price:up', 'draw-35-after:seen']);
  const server = run.replay();
  expect(drawSet(server.stories)).toEqual(drawSet(run.ids()));
  expect(flows(server.account.ledger)).toEqual(flows(run.game.account.ledger));
  expect(draw(bundleFactIds(run.reopen().life!.facts))).toEqual(draw(run.ids()));
});

it('결제 알림을 그날 못 보고 자정을 넘기거나 다음 날 아침에 열면 「오늘 23시까지」로 읽히고, 결제 기록과 서버 재생은 같다', async () => {
  const run = scenario(35, WIN35_UP);
  await run.choose('draw-35-entry', 'apply');
  const buy = run.window('draw-35-buy')!;
  const title = () => bundleCardDetails(run.game, run.game.clock.game).find(card => card.id === 'draw-35-buy')?.title;
  run.at({ day: buy.from.day, minute: 23 * 60 + 30 });
  expect(title()).toBe('오후 세 시의 알림');
  run.at({ day: buy.from.day, minute: 25 * 60 });
  await run.game.persist!();
  expect(title()).toBe('다시 온 알림');
  const morning = { day: buy.from.day + 1, minute: 7 * 60 + 36 };
  run.at(morning);
  await run.game.persist!();
  for (const game of [run.game, run.reopen()]) {
    const card = bundleCardDetails(game, morning).find(card => card.id === 'draw-35-buy')!;
    expect(card.title).toBe('다시 온 알림');
    expect(card.text).toContain('259,000원을 오늘 23시까지');
    expect(card.text).not.toContain('내일');
    expect(card.actions.find(action => action.choice === 'buy')).toMatchObject({ cost: 259_000 });
  }
  expect(await chooseBundleCard(run.game, 'draw-35-buy', 'buy')).toBeDefined();
  expect(run.game.life!.facts.find(item => item.id === 'draw-35-buy:buy')?.text).toBe('당첨된 구름밟기 0호를 259,000원에 결제했다.');
  expect(drawSet(run.replay().stories)).toEqual(drawSet(run.ids()));
});

it('당첨을 신은 판에서 시세가 내리면 재발매 문장이 나오고 엔딩에 닳은 신발이 남는다', async () => {
  const run = scenario(35, WIN35_DOWN);
  await run.choose('draw-35-entry', 'apply');
  await run.choose('draw-35-buy', 'buy');
  await run.choose('draw-35-use', 'wear');
  const after = await run.card('draw-35-after');
  expect(after.title).toBe('재발매 소식');
  expect(after.text).toContain('시세가 안 맞을 뿐이다');
  await run.choose('draw-35-after', 'seen');
  expect(run.game.life!.facts.find(item => item.id === 'draw-35-after:seen')?.text).toBe('구름밟기 0호가 재발매되어 시세가 21만 원으로 내렸다.');
  expect(drawSet(run.replay().stories)).toEqual(drawSet(run.ids()));
});

it('떨어진 판은 결제 카드 대신 낙첨 알림과 그날 밤 웃돈 매물이 뜨고, 웃돈에 사면 그 돈만 빠진다', async () => {
  const run = scenario(35, LOSE35_UP);
  await run.choose('draw-35-entry', 'apply');
  expect(run.window('draw-35-lost')).toBeUndefined();
  await run.announce();
  const lost = await run.card('draw-35-lost');
  expect(lost.text).toContain('41만 명');
  expect(run.window('draw-35-buy')).toBeUndefined();
  expect(run.ids()).toContain('draw-35-result:lose');
  await run.choose('draw-35-lost', 'seen');
  const resale = await run.card('draw-35-resale');
  expect(resale.shortfall).toBe('살 돈이 부족해요.');
  const profit = run.profit();
  await run.choose('draw-35-resale', 'buy');
  expect(flows(run.game.account.ledger)).toEqual([['draw-35-resale', -520_000]]);
  expect(run.profit()).toBe(profit);
  expect(run.window('draw-35-use')).toBeUndefined();
  expect((await run.card('draw-35-after')).text).toContain('52만 원에 산 구름밟기 0호가 78만 원이 됐다');
  await run.choose('draw-35-after', 'seen');
  expect(drawSet(run.replay().stories)).toEqual(drawSet(run.ids()));
  expect(flows(run.replay().account.ledger)).toEqual(flows(run.game.account.ledger));
});

it('떨어진 판에서 발표와 매물을 한 번에 건너뛰어도 결제 놓침이 남지 않고 서버도 같다', async () => {
  const run = scenario(35, LOSE35_UP);
  await run.choose('draw-35-entry', 'apply');
  // 응모 직후 화면에서는 아직 발표 전이라 매물 카드가 없다. 23시 매물 마감까지 한 번에 간다.
  run.at({ day: run.window('draw-35-buy')!.from.day + 1, minute: 23 * 60 });
  await run.game.persist!();
  expect(draw(run.ids())).toEqual(['draw-35-entry:apply', 'draw-35-result:lose', 'draw-35-lost:missed', 'draw-35-resale:missed']);
  expect(drawSet(run.replay().stories)).toEqual(drawSet(run.ids()));
});

it('당첨된 결제 기한을 넘기면 취소가 남고 상자는 오지 않는다', async () => {
  const run = scenario(35, WIN35_UP);
  await run.choose('draw-35-entry', 'apply');
  await run.miss('draw-35-buy');
  expect(run.ids()).toContain('draw-35-buy:missed');
  expect(run.game.life!.facts.find(item => item.id === 'draw-35-buy:missed')?.text).toBe('구름밟기 0호의 결제 기한을 넘겨 당첨이 취소됐다.');
  expect(run.window('draw-35-use')).toBeUndefined();
  expect((await run.card('draw-35-after')).text).toContain('기한을 넘긴 구름밟기 0호');
  expect(flows(run.game.account.ledger)).toEqual([]);
  expect(drawSet(run.replay().stories)).toEqual(drawSet(run.ids()));
});

it('응모하지 않은 판은 발표도 뒷시세도 뜨지 않는다', async () => {
  const run = scenario(35, WIN35_UP);
  await run.choose('draw-35-entry', 'skip');
  for (const step of ['draw-35-buy', 'draw-35-lost', 'draw-35-resale', 'draw-35-use', 'draw-35-after'] as const) {
    expect(run.window(step), step).toBeUndefined();
  }
  expect(draw(run.replay().stories)).toEqual(['draw-35-entry:skip']);
});

it('당첨은 판 시드로 정해져 새로 열어도, 같은 판을 다시 해도 같다', async () => {
  const first = scenario(35, LOSE35_UP);
  await first.choose('draw-35-entry', 'apply');
  await first.announce();
  expect(draw(bundleFactIds(first.reopen().life!.facts))).toContain('draw-35-result:lose');
  const again = scenario(35, LOSE35_UP);
  await again.choose('draw-35-entry', 'apply');
  await again.announce();
  expect(draw(again.ids())).toEqual(draw(first.ids()));
});

it('당첨률은 셋에 하나 꼴이고, 45세에는 35세에 떨어진 사람이 더 자주 붙는다', () => {
  const seeds = Array.from({ length: 3000 }, (_, i) => i.toString(16).padStart(32, '0'));
  const rate = (age: 35 | 45, below: number) => seeds.filter(seed => roll(seed, age, 'result') < below).length / seeds.length;
  expect(rate(35, 1 / 3)).toBeGreaterThan(0.3);
  expect(rate(35, 1 / 3)).toBeLessThan(0.37);
  expect(rate(45, 2 / 3)).toBeGreaterThan(0.63);
  expect(rate(45, 1 / 4)).toBeLessThan(0.28);
});

it('45세 앱 알림은 35세에 떨어진 판만 붙고, 붙은 판이나 응모하지 않은 판은 떨어진다', async () => {
  const cases: [string[], 'win' | 'lose'][] = [
    [['draw-35-entry:apply', 'draw-35-result:lose', 'draw-35-lost:seen', 'draw-35-resale:close'], 'win'],
    [['draw-35-entry:apply', 'draw-35-result:win', 'draw-35-buy:buy', 'draw-35-use:wear'], 'lose'],
    [['draw-35-entry:skip'], 'lose'],
  ];
  for (const [ids, expected] of cases) {
    const run = scenario(45, SECOND_CHANCE, ids.map(id => fact(id, 35, '2032-08-30')));
    await run.choose('draw-45-entry', 'apply');
    await run.announce();
    expect(run.ids(), ids.join()).toContain(`draw-45-result:${expected}`);
    const shown = await run.card(expected === 'win' ? 'draw-45-buy' : 'draw-45-lost');
    expect(shown.text).toContain(expected === 'win' ? '한결 30주년에 당첨되셨어요' : '63만 명');
    expect(drawSet(run.replay().stories)).toEqual(drawSet(run.ids()));
  }
});

it('35세에 떨어진 것을 본 판은 45세에도 떨어지면 「토씨 하나」 문장이 나온다', async () => {
  const run = scenario(45, LOSE45, ['draw-35-entry:apply', 'draw-35-result:lose', 'draw-35-lost:seen', 'draw-35-resale:close']
    .map(id => fact(id, 35, '2032-08-12')));
  await run.choose('draw-45-entry', 'apply');
  await run.announce();
  expect((await run.card('draw-45-lost')).text).toContain('십 년 전과 토씨 하나 다르지 않다');
  const resale = await run.card('draw-45-resale');
  expect(resale.actions.find(action => action.choice === 'buy')).toMatchObject({ cost: 1_350_000 });
});

it('45세에 시계를 되판 판은 35세에 되판 뒤 본 시세에 따라 마지막 문장이 바뀐다', async () => {
  const before = ['draw-35-entry:apply', 'draw-35-result:win', 'draw-35-buy:buy', 'draw-35-use:resell'];
  const cases: [string[], string][] = [
    [[...before, 'draw-35-price:up', 'draw-35-after:seen'], '십 년 전에도 이랬다'],
    [[...before, 'draw-35-price:down', 'draw-35-after:seen'], '이번에는 내가 판 뒤에 올랐다'],
    [[...before, 'draw-35-price:up', 'draw-35-after:missed'], '판 뒤에 오르는 건 주식만이 아니다'],
  ];
  for (const [ids, last] of cases) {
    const run = scenario(45, WIN45_UP, ids.map(id => fact(id, 35, '2032-08-30')));
    await run.choose('draw-45-entry', 'apply');
    await run.choose('draw-45-buy', 'buy');
    await run.choose('draw-45-use', 'resell');
    expect(flows(run.game.account.ledger)).toEqual([['draw-45-buy', -690_000], ['draw-45-use', 1_350_000]]);
    expect((await run.card('draw-45-after')).text, last).toContain(last);
    expect(drawSet(run.replay().stories)).toEqual(drawSet(run.ids()));
  }
});

it('45세 응모 카드는 35세에 본 것에 따라 가게 판과 앱 판으로 나뉜다', async () => {
  const shop = await scenario(45, SECOND_CHANCE, [fact('draw-35-entry:skip', 35, '2032-08-09')]).card('draw-45-entry');
  expect(shop.text).toContain('시계 가게 앞 줄 끝');
  const lost = await scenario(45, SECOND_CHANCE, ['draw-35-entry:apply', 'draw-35-result:lose', 'draw-35-lost:seen']
    .map(id => fact(id, 35, '2032-08-12'))).card('draw-45-entry');
  expect(lost.text).toContain('그때 떨어지고도 앱은 지우지 않았다');
  const won = await scenario(45, SECOND_CHANCE, ['draw-35-entry:apply', 'draw-35-result:win', 'draw-35-buy:pass']
    .map(id => fact(id, 35, '2032-08-12'))).card('draw-45-entry');
  expect(won.text).toContain('구름밟기를 뽑아 준 그 앱');
});

it('예전 판(life-v2)에는 응모 카드가 뜨지 않는다', () => {
  const run = scenario(35, WIN35_UP, [], seededLifeMarketsV2(WIN35_UP));
  expect(run.window('draw-35-entry')).toBeUndefined();
});
