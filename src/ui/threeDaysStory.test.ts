// 이야기 2 「다시 일어서는 사흘」을 실제 게임 세션의 파산으로 열고, 저장된 입력을 서버 재생에 넣어 같은 기록과 계좌가 되는지 본다.
import { afterEach, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { WEEKDAY_NAMES, weekday } from '../engine/calendar.ts';
import { COWORKER_DINNER_ID, LIFE_CARDS } from '../data/lifeCards.ts';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { DEFAULT_WARDROBE, type Wardrobe } from '../data/characterAppearance.ts';
import type { WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, isChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import { bundleFactIds, bundleWindows, type BundleChoice, type BundleStep } from '../engine/lifeStoryBundle.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { isLunchScheduled } from '../engine/lunchBet.ts';
import { sync } from '../engine/player.ts';
import { THREE_DAYS_DAWN_CARD, THREE_DAYS_OUTFIT_CARD, threeDaysActive, threeDaysContext, threeDaysStart } from '../engine/threeDays.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { newGame, playState } = await import('./game.ts');
const { bundleCardDetails, chooseBundleCard } = await import('./lifeStoryBundle.ts');

// 서버 재생 모듈은 워커 전용 타입(http.ts)을 끌어와 화면 쪽 tsc에 넣을 수 없다. 쓰는 두 함수만 좁은 모양으로 받는다.
interface ServerRun { account: Account; stories: string[]; ownedWardrobe?: WardrobeShopItemId[] }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous: undefined, market: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());

const SEED = '0123456789abcdef0123456789abcdef';
const V3 = seededLifeMarketsV3(SEED);
type Age = (typeof LIFE_AGES)[number];
const dinner = LIFE_CARDS.find(card => card.id === COWORKER_DINNER_ID)!;
/** 29세 첫날 동기와 저녁을 먹은 기록. 35세부터 동기 길이 열린다 */
const ATTENDED: LifeFact = {
  id: 'life-card-coworker', storyId: COWORKER_DINNER_ID, kind: 'choice', age: 29, chapter: 1, date: '2026-01-12',
  text: `${dinner.title} · ${dinner.choices![0].label}`,
};

/** 첫날부터 빚을 지고 시작해 결산마다 유예를 확인하면 파산까지 간다(재기 화면과 같은 입력). */
/** 옷장. `owned`는 장을 시작할 때 이미 산 옷, `wear`는 그중 입고 있는 윗옷이다 */
type Closet = { owned: WardrobeShopItemId[]; wear?: Wardrobe['outfit'] };

function scenario(age: Age, facts: readonly LifeFact[] = [], markets = V3, debt = -100_000, closet: Closet = { owned: [] }) {
  vi.spyOn(Date, 'now').mockReturnValue(100_000);
  const index = LIFE_AGES.indexOf(age);
  const market = markets[index]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('검수', market.entryDate, world);
  game.account.retired = age === 67;
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex]!, target: 0,
    date: markets[previousIndex]!.entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  const initial = { ...createChapterProgress('three-days-test', { age, target: 0, market }, game.account),
    chapter: index + 1, revision: 3 * index, history, facts: [...facts],
    ...(closet.owned.length && { ownedWardrobe: [...closet.owned] }),
    ...(closet.wear && { wardrobe: { ...DEFAULT_WARDROBE, outfit: closet.wear } }) };
  expect(isChapterProgress(initial)).toBe(true);
  const writes: { progress: ChapterProgress; input?: LifeInput }[] = [];
  const write = async (_: unknown, progress: ChapterProgress, _finishing?: boolean, input?: LifeInput) => {
    writes.push({ progress: structuredClone(progress), input: input && structuredClone(input) });
    return { ok: true, progress } as const;
  };
  const problems = vi.fn();
  playingSession(game, initial, problems, write);
  // 세션을 연 뒤 빚을 둔다. 서버 재생도 같은 자리에서 같은 돈으로 맞춘다
  game.account.cash = game.account.base = debt;
  function at(time: GameTime) {
    sync(game.account, world, time);
    game.clock = { ...game.clock, real: Date.now(), game: time };
  }
  /** 결산마다 유예를 확인해 파산까지 간다. 파산한 거래일을 돌려준다 */
  async function bankrupt() {
    for (let day = game.account.startDay; day < game.account.startDay + 20; day++) {
      at({ day, minute: TIME.afterClose });
      await game.commands!.confirmRecoveryClose(day);
      const event = game.account.recovery?.events.find(item => item.kind === 'bankrupt');
      if (event) return world.calendar.indexOf(event.date);
    }
    throw new Error('파산하지 않았다');
  }
  const ids = () => bundleFactIds(game.life!.facts);
  function windows() {
    return bundleWindows(age, { ...game.account, ownedWardrobe: game.ownedWardrobe }, game.life!.deadline, ids(), world.calendar,
      undefined, game.clock.game);
  }
  const window = (step: BundleStep) => windows().find(window => window.step === step);
  const story = () => windows().filter(window => window.card.story === 'three-days');
  async function choose(step: BundleStep, choice: BundleChoice) {
    const open = window(step);
    expect(open, step).toBeDefined();
    if (open!.from.day > game.clock.game.day || open!.from.day === game.clock.game.day && open!.from.minute > game.clock.game.minute) {
      at(open!.from);
    }
    const result = await chooseBundleCard(game, step, choice);
    expect(result, step).toBeDefined();
    expect(problems, step).not.toHaveBeenCalled();
    return result!;
  }
  async function miss(step: BundleStep) {
    const open = window(step)!;
    expect(open, step).toBeDefined();
    at(open.until);
    await game.persist!();
    expect(problems, step).not.toHaveBeenCalled();
  }
  /** 다시 산다. 장이 열린 시각에 1주 */
  async function rebuy(day: number) {
    const time = { day, minute: TIME.preOpen + 60 };
    at(time);
    const stock = world.stocks.find(item => world.day(day).stocks[item.id])!;
    const result = await game.commands!.trade({ stock: stock.id, side: 'buy', qty: 1, pay: 'cash', at: time });
    expect(result?.ok, '다시 산다').toBe(true);
    return stock;
  }
  function reopen() {
    const saved = writes.at(-1)!.progress as ChapterProgress & { play: ReturnType<typeof playState> };
    return playingSession({ ...structuredClone(saved.play), account: structuredClone(saved.account), world }, saved, vi.fn(), write).game;
  }
  /** 저장된 입력을 서버에 다시 넣는다. `count`를 주면 그만큼만 넣고 멈춘 서버 판을 돌려준다 */
  function replay(count?: number) {
    const run = freshLife(index + 1, undefined, market);
    run.account.cash = run.account.base = debt;
    run.account.retired = game.account.retired;
    run.stories = bundleFactIds(facts);
    if (closet.owned.length) run.ownedWardrobe = [...closet.owned];
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const { input } of writes.slice(0, count)) if (input) applyLifeInput(run, input, world, 0);
    if (count === undefined) applyLifeInput(run, { kind: 'speed', at: game.clock.game, speed: 2 }, world, 0);
    return run;
  }
  const text = (step: BundleStep) => {
    const open = window(step)!;
    return bundleCardDetails(game, open.from).find(card => card.id === step)?.text;
  };
  /** 저장을 다시 읽은 판의 기록과, 그 시각에 남은(열렸거나 열릴) 사흘 카드 */
  function reloaded() {
    const again = reopen();
    const facts = bundleFactIds(again.life!.facts);
    const open = bundleWindows(age, { ...again.account, ownedWardrobe: again.ownedWardrobe }, again.life!.deadline, facts,
      world.calendar, undefined, again.clock.game)
      .filter(window => window.card.story === 'three-days');
    return { game: again, facts, open };
  }
  return { at, bankrupt, choose, game, ids, miss, rebuy, reloaded, reopen, replay, story, text, window, world, writes: () => writes };
}

const threeDays = (ids: readonly string[]) => ids.filter(id => id.startsWith('three-days-'));
const dawnPay = (ledger: readonly { kind: string; card?: string; amount: number; day: number }[]) =>
  ledger.filter(entry => entry.kind === 'card' && entry.card === THREE_DAYS_DAWN_CARD).map(entry => [entry.day, entry.amount]);

it('29세 동기 길: 털어놓고 고기를 얻어먹고, 다시 산 날 문자를 보낸다. 서버 재생과 이어하기가 같은 기록이다', async () => {
  const run = scenario(29);
  const day = await run.bankrupt();
  const first = day + 1;
  expect(threeDaysStart(run.game.account, run.world.calendar)).toBe(first);
  const start = run.window('three-days-start-29')!;
  expect(start.from).toEqual({ day: first, minute: 7 * 60 + 30 });
  // 29세 같은 직장이면 동기에게 말할 수 있고, 「평소대로」는 나오지 않는다
  expect(start.choices).toEqual(['call', 'dawn']);
  expect(run.text('three-days-start-29')).toContain('남은 빚은 절반을 덜어 냈고');
  await run.choose('three-days-start-29', 'call');
  const reply = run.text('three-days-call1-29')!;
  expect(reply).not.toContain('{내일}');
  const tomorrow = run.world.calendar.epochDayOf(first + 1) - run.world.calendar.epochDayOf(first) === 1;
  expect(reply).toContain(tomorrow ? '내일 저녁 비워' : '요일 저녁 비워');
  await run.choose('three-days-call1-29', 'seen');
  const meat = run.window('three-days-call2-29')!;
  expect(meat.from).toEqual({ day: first + 1, minute: 18 * 60 + 30 });
  expect(run.text('three-days-call2-29')).toContain('내가 안 간 그 고깃집');
  await run.choose('three-days-call2-29', 'again');
  // 같은 직장이면 셋째 날 점심에 마주 보고 말한다
  expect(run.window('three-days-call3-29-text')).toBeUndefined();
  expect(run.window('three-days-call3-29')!.from).toEqual({ day: first + 2, minute: 12 * 60 + 20 });
  expect(run.text('three-days-call3-29')).toMatch(/^동기가 말한다\. “다시 사는 날/);
  await run.choose('three-days-call3-29', 'seen');
  // 상환이 끝나기 전에는 살 수 없다. 월급으로 갚은 다음 거래일에 다시 산다
  expect(run.window('three-days-call4-29')).toBeUndefined();
  let buyDay = first + 3;
  while (run.game.account.recovery!.phase === 'repaying') run.at({ day: ++buyDay, minute: TIME.afterClose });
  const stock = await run.rebuy(buyDay + 1);
  const text = run.window('three-days-call4-29')!;
  expect(text.from).toEqual({ day: buyDay + 1, minute: 19 * 60 });
  expect(run.text('three-days-call4-29')).toContain(`“${stock.name} 샀어.”`);
  expect(run.text('three-days-call4-29')).toContain('고기는 익절하면 네가 사.');
  await run.choose('three-days-call4-29', 'seen');
  expect(threeDays(run.ids())).toEqual([
    'three-days-start:call', 'three-days-day1:seen', 'three-days-day2:again', 'three-days-day3:seen', 'three-days-return:seen',
  ]);
  expect(run.story()).toEqual([]);
  const server = run.replay();
  expect(threeDays(server.stories)).toEqual(threeDays(run.ids()));
  // 일반 생활 카드는 검사판과 서버의 일정이 달라 금액은 다르다. 파산과 회복의 날짜가 같으면 사흘도 같은 날 열린다
  const dates = (account: Account) => account.recovery!.events.map(event => [event.kind, event.date]);
  expect(dates(server.account)).toEqual(dates(run.game.account));
  // D4 직후 저장을 다시 읽어도 같은 카드가 다시 열리지 않고 기록이 겹치지 않는다
  const again = run.reloaded();
  expect(threeDays(again.facts)).toEqual(threeDays(run.ids()));
  expect(again.open).toEqual([]);
});

it('새벽 일 길: 고른 다음 거래일부터 사흘 아침에 7만 원씩 들고, 놓쳐도 일당은 같다. 서버도 같은 돈을 남긴다', async () => {
  const run = scenario(29);
  const day = await run.bankrupt();
  const first = day + 1;
  const result = await run.choose('three-days-start-29', 'dawn');
  expect(result.after).toBe('새벽 물류 센터 일을 사흘 치 구했다.');
  expect(run.game.account.dawnShift).toBe(first);
  await run.miss('three-days-dawn1-29');
  expect(run.text('three-days-dawn2-29')).toContain('장은 아홉 시에 열려');
  await run.choose('three-days-dawn2-29', 'peek');
  await run.choose('three-days-dawn3-29', 'seen');
  run.at({ day: first + 5, minute: TIME.afterClose });
  expect(dawnPay(run.game.account.ledger)).toEqual([[first + 1, 70_000], [first + 2, 70_000], [first + 3, 70_000]]);
  const back = run.game.account.ledger.find(entry => entry.card === THREE_DAYS_DAWN_CARD)!;
  expect(back).toMatchObject({ note: '새벽 물류 센터 일당', minute: TIME.wakeMinute });
  // 셋째 날 아침 봉투 뒤부터 처음 산 날의 다음 거래일 07:10에 반장님의 답장
  let buyDay = first + 5;
  while (run.game.account.recovery!.phase === 'repaying') run.at({ day: ++buyDay, minute: TIME.afterClose });
  await run.rebuy(buyDay + 1);
  expect(run.window('three-days-dawn4-29')!.from).toEqual({ day: buyDay + 2, minute: 7 * 60 + 10 });
  expect(bundleCardDetails(run.game, run.window('three-days-dawn4-29')!.from)
    .find(card => card.id === 'three-days-dawn4-29')!.actions.map(action => action.label)).toEqual(['출근한다']);
  await run.choose('three-days-dawn4-29', 'seen');
  expect(threeDays(run.ids())).toEqual([
    'three-days-start:dawn', 'three-days-day1:missed', 'three-days-day2:peek', 'three-days-day3:seen', 'three-days-return:seen',
  ]);
  const server = run.replay();
  expect(threeDays(server.stories)).toEqual(threeDays(run.ids()));
  expect(server.account.dawnShift).toBe(first);
  expect(dawnPay(server.account.ledger)).toEqual(dawnPay(run.game.account.ledger));
  const reopened = run.reopen();
  expect(reopened.account.dawnShift).toBe(first);
  expect(threeDays(bundleFactIds(reopened.life!.facts))).toEqual(threeDays(run.ids()));
});

it('새벽 길 W2 뒤와 W4 직후에 저장을 다시 읽어도 카드와 일당이 겹치지 않는다', async () => {
  const run = scenario(29);
  const first = await run.bankrupt() + 1;
  await run.choose('three-days-start-29', 'dawn');
  await run.choose('three-days-dawn1-29', 'seen');
  await run.choose('three-days-dawn2-29', 'pocket');
  const afterW2 = run.reloaded();
  expect(threeDays(afterW2.facts)).toEqual(['three-days-start:dawn', 'three-days-day1:seen', 'three-days-day2:pocket']);
  // 고른 카드는 다시 열리지 않고 다음 날의 W3만 남는다. 다시 읽기 전과 같다
  expect(afterW2.open.map(window => window.step)).toEqual(['three-days-dawn3-29']);
  expect(run.story().map(window => window.step)).toEqual(['three-days-dawn3-29']);
  expect(afterW2.game.account.dawnShift).toBe(first);
  // 다시 읽은 판을 사흘 뒤까지 진행해도 일당은 세 번이다
  sync(afterW2.game.account, run.world, { day: first + 5, minute: TIME.afterClose });
  expect(dawnPay(afterW2.game.account.ledger)).toEqual([[first + 1, 70_000], [first + 2, 70_000], [first + 3, 70_000]]);
  await run.choose('three-days-dawn3-29', 'seen');
  let buyDay = first + 3;
  while (run.game.account.recovery!.phase === 'repaying') run.at({ day: ++buyDay, minute: TIME.afterClose });
  await run.rebuy(buyDay + 1);
  await run.choose('three-days-dawn4-29', 'seen');
  const afterW4 = run.reloaded();
  expect(threeDays(afterW4.facts)).toEqual(threeDays(run.ids()));
  expect(new Set(afterW4.facts).size).toBe(afterW4.facts.length);
  expect(afterW4.open).toEqual([]);
  expect(dawnPay(afterW4.game.account.ledger)).toEqual(dawnPay(run.game.account.ledger));
  expect(dawnPay(run.game.account.ledger)).toHaveLength(3);
});

it('사흘 동안에는 점심 내기를 열지 않고 첫 카드를 놓치면 뒤 카드가 없다', async () => {
  const run = scenario(29);
  const day = await run.bankrupt();
  const first = day + 1;
  for (let next = first; next < first + 4; next++) {
    expect(threeDaysActive(run.game.account, run.world.calendar, next)).toBe(true);
    expect(isLunchScheduled(run.game.account, run.world, next)).toBe(false);
  }
  expect(threeDaysActive(run.game.account, run.world.calendar, first + 4)).toBe(false);
  await run.miss('three-days-start-29');
  expect(threeDays(run.ids())).toEqual(['three-days-start:missed']);
  for (let next = first; next <= first + 4; next++) {
    run.at({ day: next, minute: TIME.afterClose });
    expect(run.story(), String(next)).toEqual([]);
  }
  expect(threeDays(run.ids())).toEqual(['three-days-start:missed']);
  // 다시 산 날과 그 다음 날에도 D4·W4는 열리지 않는다
  let buyDay = first + 4;
  while (run.game.account.recovery!.phase === 'repaying') run.at({ day: ++buyDay, minute: TIME.afterClose });
  await run.rebuy(buyDay + 1);
  for (const day of [buyDay + 1, buyDay + 2]) {
    run.at({ day, minute: TIME.afterClose });
    expect(run.story(), String(day)).toEqual([]);
  }
  expect(threeDays(run.ids())).toEqual(['three-days-start:missed']);
  expect(threeDays(run.replay().stories)).toEqual(['three-days-start:missed']);
});

it('35세 동기와 저녁을 먹지 않은 판은 새벽 일과 평소대로만 고른다. 평소대로 지내면 사흘 카드가 끝난다', async () => {
  const run = scenario(35);
  await run.bankrupt();
  expect(run.window('three-days-start-35')!.choices).toEqual(['dawn', 'pass']);
  const result = await run.choose('three-days-start-35', 'pass');
  expect(result.after).toBe('평소대로 지내기로 했다.');
  expect(run.story()).toEqual([]);
  // 사흘 동안과 다시 산 날 뒤에도 뒤 카드가 열리지 않는다
  const first = run.game.clock.game.day;
  for (let next = first; next <= first + 4; next++) {
    run.at({ day: next, minute: TIME.afterClose });
    expect(run.story(), String(next)).toEqual([]);
  }
  let buyDay = first + 4;
  while (run.game.account.recovery!.phase === 'repaying') run.at({ day: ++buyDay, minute: TIME.afterClose });
  await run.rebuy(buyDay + 1);
  for (const day of [buyDay + 1, buyDay + 2]) {
    run.at({ day, minute: TIME.afterClose });
    expect(run.story(), String(day)).toEqual([]);
  }
  expect(threeDays(run.ids())).toEqual(['three-days-start:pass']);
});

it('35세 동기 길은 「오랜만에 건 전화」, 셋째 날 저녁의 부탁, 못 간 판의 문장으로 이어진다', async () => {
  const run = scenario(35, [ATTENDED]);
  const day = await run.bankrupt();
  expect(run.window('three-days-start-35')!.choices).toEqual(['call', 'dawn']);
  await run.choose('three-days-start-35', 'call');
  expect(run.window('three-days-call1-35')!.card.title).toBe('오랜만에 건 전화');
  await run.choose('three-days-call1-35', 'seen');
  expect(run.text('three-days-call2-35')).toContain('회사 옮기고 한 번 다 날렸어');
  await run.miss('three-days-call2-35');
  expect(run.window('three-days-call3-35')!.from).toEqual({ day: day + 3, minute: 18 * 60 });
  expect(run.text('three-days-call3-35')).toContain('못 온 건 괜찮아');
  await run.choose('three-days-call3-35', 'seen');
  expect(threeDays(run.ids())).toEqual(['three-days-start:call', 'three-days-day1:seen', 'three-days-day2:missed', 'three-days-day3:seen']);
  // 같은 해 5월의 「동기에게 온 연락」은 「예전에」를 쓰지 않는다
  const may = run.world.calendar.indexOf('2032-05-10');
  run.at({ day: may, minute: 18 * 60 });
  expect(run.text('dinner-reconnect')).toBe('계좌 얘기를 들어 준 동기에게 연락이 온다. 입사 첫날의 불판 사진을 아직 가지고 있느냐고 묻는다.');
  const reply = await run.choose('dinner-reconnect', 'reply');
  expect(reply.after).toBe('동기와 입사 첫날의 불판 사진 이야기를 나눴다.');
  expect(threeDays(run.replay().stories)).toEqual(threeDays(run.ids()));
});

it('35세 첫날 아침에 신용 알림을 한 번 띄우고, 확인해도 결과 창이 없다', async () => {
  const run = scenario(35, [], V3, 5_000_000);
  const notice = run.window('credit-notice')!;
  expect(notice.from).toEqual({ day: run.game.account.startDay, minute: 8 * 60 });
  expect(run.text('credit-notice')).toBe('내 돈만큼 더 빌려 살 수 있어요. 연 8% 이자가 붙고, 담보가 모자라면 다음 날 아침 8시에 대신 팔아요.');
  const result = await run.choose('credit-notice', 'seen');
  expect(result.after).toBeUndefined();
  expect(run.ids()).toContain('credit-notice:seen');
  expect(run.replay().stories).toContain('credit-notice:seen');
  // 45세에는 뜨지 않는다
  const older = scenario(45, [], V3, 5_000_000);
  expect(older.window('credit-notice')).toBeUndefined();
});

it('67세 파산과 예전 판(life-v2)의 파산은 사흘을 열지 않는다', async () => {
  const late = scenario(67);
  await late.bankrupt();
  expect(threeDaysStart(late.game.account, late.world.calendar)).toBeUndefined();
  expect(late.story()).toEqual([]);
  const old = scenario(29, [], seededLifeMarketsV2(SEED));
  await old.bankrupt();
  expect(threeDaysStart(old.game.account, old.world.calendar)).toBeUndefined();
  expect(old.story()).toEqual([]);
});

it('신용 때문에 파산한 판과 빚이 그대로 남은 판은 첫 카드 본문이 바뀐다', async () => {
  const run = scenario(29);
  const day = await run.bankrupt();
  const account = run.game.account;
  const grace = account.recovery!.events.find(event => event.kind === 'grace')!;
  const graceDay = run.world.calendar.indexOf(grace.date);
  expect(threeDaysContext(account, run.world.calendar)).not.toContain('@three-days:credit');
  account.ledger.push({ day: graceDay, minute: 8 * 60, kind: 'sell', stock: 's1', qty: 1, price: 1, amount: 1, forced: true });
  expect(threeDaysContext(account, run.world.calendar)).toContain('@three-days:credit');
  expect(run.text('three-days-start-29')).toMatch(/^반대매매 문자로 시작한 일이 파산으로 끝났다\. 남은 빚은 절반을 덜어 냈고/);
  const bankrupt = account.recovery!.events.find(event => event.kind === 'bankrupt')!;
  bankrupt.adjusted = 0;
  expect(run.text('three-days-start-29')).toContain('빚은 덜지 못한 채 남았고');
  // 유예가 시작되기 20거래일보다 앞선 반대매매는 이번 파산의 시작이 아니다
  account.ledger.at(-1)!.day = graceDay - 21;
  expect(threeDaysContext(account, run.world.calendar)).not.toContain('@three-days:credit');
  expect(day).toBeGreaterThan(graceDay);
});

const outfitRows = (ledger: readonly { kind: string; card?: string; amount: number; day: number; wardrobeItem?: string }[]) =>
  ledger.filter(entry => entry.card === THREE_DAYS_OUTFIT_CARD).map(entry => [entry.day, entry.wardrobeItem, entry.amount]);
/** 다시 살 수 있을 때까지(상환이 끝날 때까지) 결산을 넘기고 그다음 거래일에 산다 */
async function rebuyAfterRepaying(run: ReturnType<typeof scenario>, from: number) {
  let buyDay = from;
  while (run.game.account.recovery!.phase === 'repaying') run.at({ day: ++buyDay, minute: TIME.afterClose });
  await run.rebuy(buyDay + 1);
  return buyDay + 1;
}

it('35세 옷 길(혼자 해 본다): 겨울에 입을 수 있는 옷 중 가장 비싼 옷을 팔고 같은 값에 되산다. 서버 재생과 이어하기가 같다', async () => {
  // 1월이라 얇은 겉옷(코치 재킷)은 빠지고 맨투맨이 남는다. 모자는 옷 길에 나오지 않는다
  const run = scenario(35, [ATTENDED], V3, -100_000,
    { owned: ['burgundy-coach', 'sage-sweatshirt', 'beige-cap'], wear: 'sage-sweatshirt' });
  const first = await run.bankrupt() + 1;
  expect(run.world.calendar.dateOf(first).slice(5, 7)).toBe('01');
  expect(run.window('three-days-start-35')!.choices).toEqual(['call', 'self']);
  await run.choose('three-days-start-35', 'self');
  const self = run.window('three-days-self-35')!;
  expect(self.from).toEqual({ day: first, minute: 19 * 60 });
  expect(self.choices).toEqual(['clothes', 'dawn']);
  expect(run.text('three-days-self-35')).toBe('방을 둘러본다. 아끼던 세이지 맨투맨이 눈에 들어온다. 휴대폰에는 새벽 물류 센터 사람 구하는 글이 떠 있다.');
  const listed = await run.choose('three-days-self-35', 'clothes');
  expect(listed.after).toBe('세이지 맨투맨을 중고마당에 12,000원에 올렸다.');
  expect(listed.cash).toBe(0);
  expect(run.game.account.outfitSale).toEqual({ item: 'sage-sweatshirt', value: 12_000, day: first });
  // 올린 뒤에도 옷은 옷장에 있고 입고 있다
  expect(run.game.ownedWardrobe).toContain('sage-sweatshirt');
  expect(run.game.wardrobe!.outfit).toBe('sage-sweatshirt');
  // C1: {모레}는 셋째 날(면접), {내일}은 둘째 날(직거래)이다. 주말이 끼면 요일이 된다
  const calendar = run.world.calendar;
  const later = (days: number, word: string) => calendar.epochDayOf(first + days) - calendar.epochDayOf(first) === days
    ? word : `${WEEKDAY_NAMES[weekday(calendar.epochDayOf(first + days))]}요일`;
  expect(run.window('three-days-clothes1-35')!.from).toEqual({ day: first, minute: 21 * 60 });
  expect(run.text('three-days-clothes1-35')).toBe(`중고마당에 올린 세이지 맨투맨에 문의가 왔다. “${later(2, '모레')} 면접인데 편하게 입고 오래요. ` +
    `그 말이 제일 어렵네요. ${later(1, '내일')} 저녁에 받을 수 있을까요?”`);
  await run.choose('three-days-clothes1-35', 'seen');
  const handover = run.window('three-days-clothes2-35')!;
  expect(handover.from).toEqual({ day: first + 1, minute: 19 * 60 });
  expect(handover.card.art).toBe('three-days-handover');
  const sold = await run.choose('three-days-clothes2-35', 'honest');
  expect(sold.cash).toBe(12_000);
  expect(run.game.ownedWardrobe).toEqual(['burgundy-coach', 'beige-cap']);
  // 입고 있던 옷을 팔았으니 기본 옷으로 돌아간다. 다른 부위는 그대로다
  expect(run.game.wardrobe).toEqual(DEFAULT_WARDROBE);
  const afterSale = run.reloaded();
  expect(afterSale.game.ownedWardrobe).toEqual(['burgundy-coach', 'beige-cap']);
  expect(afterSale.game.wardrobe).toEqual(DEFAULT_WARDROBE);
  expect(afterSale.open.map(window => window.step)).toEqual(['three-days-clothes3-35']);
  expect(run.text('three-days-clothes3-35')).toContain('주식도 잘되시길요');
  await run.choose('three-days-clothes3-35', 'seen');
  const buyDay = await rebuyAfterRepaying(run, first + 3);
  const message = run.window('three-days-clothes4-35')!;
  expect(message.from).toEqual({ day: buyDay, minute: 21 * 60 });
  expect(run.text('three-days-clothes4-35')).toContain('주식 때문에 파신다고 했죠');
  const card = bundleCardDetails(run.game, message.from).find(item => item.id === 'three-days-clothes4-35')!;
  expect(card.actions.map(action => [action.label, action.requiredCash])).toEqual([['되산다', 12_000], ['그 사람에게 둔다', 0]]);
  expect(card.shortfall).toBe('되살 돈이 부족해요.');
  const cash = run.game.account.cash;
  const back = await run.choose('three-days-clothes4-35', 'buyback');
  expect(back.after).toBe('판 값 그대로 옷을 되샀다. 종이 가방에 박하사탕이 하나 들어 있었다.');
  expect(run.game.account.cash).toBe(cash - 12_000);
  expect(run.game.ownedWardrobe).toEqual(['burgundy-coach', 'beige-cap', 'sage-sweatshirt']);
  expect(threeDays(run.ids())).toEqual([
    'three-days-start:self', 'three-days-self:clothes', 'three-days-day1:seen', 'three-days-day2:honest', 'three-days-day3:seen',
    'three-days-return:buyback',
  ]);
  expect(outfitRows(run.game.account.ledger)).toEqual([[first + 1, 'sage-sweatshirt', 12_000], [buyDay, 'sage-sweatshirt', -12_000]]);
  // 되산 옷은 다시 입을 수 있다
  expect(await run.game.commands!.wear({ ...DEFAULT_WARDROBE, outfit: 'sage-sweatshirt' })).toBe(true);
  const server = run.replay();
  expect(threeDays(server.stories)).toEqual(threeDays(run.ids()));
  expect(server.ownedWardrobe).toEqual(run.game.ownedWardrobe);
  expect(server.account.outfitSale).toEqual(run.game.account.outfitSale);
  expect(outfitRows(server.account.ledger)).toEqual(outfitRows(run.game.account.ledger));
  const again = run.reloaded();
  expect(again.open).toEqual([]);
  expect(again.game.ownedWardrobe).toEqual(run.game.ownedWardrobe);
  expect(again.game.wardrobe!.outfit).toBe('sage-sweatshirt');
});

it('35세 옷 길(동기 없음): 웃고 판 뒤 상점에서 같은 옷을 다시 사면 C4는 「둔다」만 남고 옷이 겹치지 않는다', async () => {
  const run = scenario(35, [], V3, -100_000, { owned: ['sage-sweatshirt', 'burgundy-coach'], wear: 'sage-sweatshirt' });
  const first = await run.bankrupt() + 1;
  // 동기 길이 없으면 첫 카드에서 바로 옷을 내놓고, 「평소대로」는 나오지 않는다
  expect(run.window('three-days-start-35')!.choices).toEqual(['clothes', 'dawn']);
  await run.choose('three-days-start-35', 'clothes');
  await run.choose('three-days-clothes1-35', 'seen');
  // 올린 뒤 다른 옷으로 갈아입어도 파는 옷은 그대로고, 갈아입은 옷은 벗기지 않는다
  expect(await run.game.commands!.wear({ ...DEFAULT_WARDROBE, outfit: 'burgundy-coach' })).toBe(true);
  expect(run.text('three-days-clothes2-35')).toContain('역 앞에서 옷을 건넸다');
  await run.choose('three-days-clothes2-35', 'smile');
  expect(run.game.ownedWardrobe).toEqual(['burgundy-coach']);
  expect(run.game.wardrobe!.outfit).toBe('burgundy-coach');
  expect(run.text('three-days-clothes3-35')).toContain('좋은 옷 싸게 주셔서 고맙습니다');
  await run.choose('three-days-clothes3-35', 'seen');
  // 판 옷은 상점에서 다시 살 수 있다(제값)
  run.at({ day: first + 3, minute: 20 * 60 });
  const bought = await run.game.commands!.buyWardrobeItem('sage-sweatshirt');
  expect(bought, `현금 ${run.game.account.cash}`).toMatchObject({ ok: true });
  expect(run.game.ownedWardrobe).toEqual(['burgundy-coach', 'sage-sweatshirt']);
  const buyDay = await rebuyAfterRepaying(run, first + 3);
  expect(run.text('three-days-clothes4-35')).toContain('회사에서 근무복을 주네요');
  const message = run.window('three-days-clothes4-35')!;
  expect(message.choices).toEqual(['leave']);
  // 서버도 상점에서 다시 산 옷을 되사는 입력을 받지 않는다
  run.at(message.from);
  await run.game.persist!();
  const before = run.replay(run.writes().length);
  expect(() => applyLifeInput(before, { kind: 'bundle', at: message.from, step: 'three-days-clothes4-35', choice: 'buyback' },
    run.world, 0)).toThrow();
  const leaveInput = { kind: 'bundle', at: message.from, step: 'three-days-clothes4-35', choice: 'leave' } as const;
  expect(threeDays(applyLifeInput(run.replay(run.writes().length), leaveInput, run.world, 0).stories).at(-1)).toBe('three-days-return:leave');
  const left = await run.choose('three-days-clothes4-35', 'leave');
  expect(left.after).toBe('옷은 그 사람에게 두었다. 쉬는 날에 입으라고 답했다.');
  expect(run.game.ownedWardrobe).toEqual(['burgundy-coach', 'sage-sweatshirt']);
  expect(outfitRows(run.game.account.ledger)).toEqual([[first + 1, 'sage-sweatshirt', 12_000]]);
  expect(threeDays(run.ids())).toEqual([
    'three-days-start:clothes', 'three-days-day1:seen', 'three-days-day2:smile', 'three-days-day3:seen', 'three-days-return:leave',
  ]);
  // 서버도 고른 「되산다」를 받지 않는다
  const server = run.replay();
  expect(threeDays(server.stories)).toEqual(threeDays(run.ids()));
  expect(server.ownedWardrobe).toEqual(['burgundy-coach', 'sage-sweatshirt']);
  expect(outfitRows(server.account.ledger)).toEqual(outfitRows(run.game.account.ledger));
  const again = run.reloaded();
  expect(again.game.ownedWardrobe).toEqual(['burgundy-coach', 'sage-sweatshirt']);
  expect(again.game.wardrobe!.outfit).toBe('burgundy-coach');
  expect(buyDay).toBeGreaterThan(first + 3);
});

it('35세 옷 길: C2를 놓치면 옷과 돈이 그대로고 길이 끝난다. 그 계절에 입을 윗옷이 없으면 옷 길이 열리지 않는다', async () => {
  const run = scenario(35, [], V3, -100_000, { owned: ['burgundy-coach', 'sage-sweatshirt'], wear: 'sage-sweatshirt' });
  const first = await run.bankrupt() + 1;
  await run.choose('three-days-start-35', 'clothes');
  await run.choose('three-days-clothes1-35', 'seen');
  await run.miss('three-days-clothes2-35');
  expect(run.game.ownedWardrobe).toEqual(['burgundy-coach', 'sage-sweatshirt']);
  expect(run.game.wardrobe!.outfit).toBe('sage-sweatshirt');
  expect(outfitRows(run.game.account.ledger)).toEqual([]);
  for (let next = first + 1; next <= first + 4; next++) {
    run.at({ day: next, minute: TIME.afterClose });
    expect(run.story(), String(next)).toEqual([]);
  }
  await rebuyAfterRepaying(run, first + 4);
  run.at({ day: run.game.clock.game.day, minute: 22 * 60 });
  expect(run.story()).toEqual([]);
  expect(threeDays(run.ids())).toEqual(['three-days-start:clothes', 'three-days-day1:seen', 'three-days-day2:missed']);
  const server = run.replay();
  expect(threeDays(server.stories)).toEqual(threeDays(run.ids()));
  expect(server.ownedWardrobe).toEqual(['burgundy-coach', 'sage-sweatshirt']);
  // 모자만 있거나 겨울에 얇은 겉옷만 있으면 지금의 두 버튼이다
  for (const owned of [['beige-cap'], ['burgundy-coach']] as WardrobeShopItemId[][]) {
    const other = scenario(35, [], V3, -100_000, { owned });
    await other.bankrupt();
    expect(other.window('three-days-start-35')!.choices, owned.join()).toEqual(['dawn', 'pass']);
  }
});

it('35세 옷 길: 되살 돈이 모자라면 되사지 못하고 옷장과 돈이 그대로다', async () => {
  const run = scenario(35, [ATTENDED], V3, -100_000, { owned: ['sage-sweatshirt'] });
  const first = await run.bankrupt() + 1;
  await run.choose('three-days-start-35', 'self');
  await run.choose('three-days-self-35', 'clothes');
  await run.choose('three-days-clothes1-35', 'seen');
  await run.choose('three-days-clothes2-35', 'honest');
  await run.choose('three-days-clothes3-35', 'seen');
  await rebuyAfterRepaying(run, first + 3);
  const message = run.window('three-days-clothes4-35')!;
  run.at(message.from);
  run.game.account.cash = 11_000;
  expect(await chooseBundleCard(run.game, 'three-days-clothes4-35', 'buyback')).toBeUndefined();
  expect(run.game.account.cash).toBe(11_000);
  expect(run.game.ownedWardrobe).toEqual([]);
  expect(run.window('three-days-clothes4-35')).toBeDefined();
  await run.choose('three-days-clothes4-35', 'leave');
  expect(threeDays(run.ids()).at(-1)).toBe('three-days-return:leave');
});
