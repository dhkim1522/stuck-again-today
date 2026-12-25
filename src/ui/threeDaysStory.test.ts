// 이야기 2 「다시 일어서는 사흘」을 실제 게임 세션의 파산으로 열고, 저장된 입력을 서버 재생에 넣어 같은 기록과 계좌가 되는지 본다.
import { afterEach, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { COWORKER_DINNER_ID, LIFE_CARDS } from '../data/lifeCards.ts';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, isChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import { bundleFactIds, bundleWindows, type BundleChoice, type BundleStep } from '../engine/lifeStoryBundle.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { isLunchScheduled } from '../engine/lunchBet.ts';
import { sync } from '../engine/player.ts';
import { THREE_DAYS_DAWN_CARD, threeDaysActive, threeDaysContext, threeDaysStart } from '../engine/threeDays.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { newGame, playState } = await import('./game.ts');
const { bundleCardDetails, chooseBundleCard } = await import('./lifeStoryBundle.ts');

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
const dinner = LIFE_CARDS.find(card => card.id === COWORKER_DINNER_ID)!;
/** 29세 첫날 동기와 저녁을 먹은 기록. 35세부터 동기 길이 열린다 */
const ATTENDED: LifeFact = {
  id: 'life-card-coworker', storyId: COWORKER_DINNER_ID, kind: 'choice', age: 29, chapter: 1, date: '2026-01-12',
  text: `${dinner.title} · ${dinner.choices![0].label}`,
};

/** 첫날부터 빚을 지고 시작해 결산마다 유예를 확인하면 파산까지 간다(재기 화면과 같은 입력). */
function scenario(age: Age, facts: readonly LifeFact[] = [], markets = V3, debt = -100_000) {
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
    chapter: index + 1, revision: 3 * index, history, facts: [...facts] };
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
    return bundleWindows(age, game.account, game.life!.deadline, ids(), world.calendar, undefined, game.clock.game);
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
  function replay() {
    const run = freshLife(index + 1, undefined, market);
    run.account.cash = run.account.base = debt;
    run.account.retired = game.account.retired;
    run.stories = bundleFactIds(facts);
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const { input } of writes) if (input) applyLifeInput(run, input, world, 0);
    applyLifeInput(run, { kind: 'speed', at: game.clock.game, speed: 2 }, world, 0);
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
    const open = bundleWindows(age, again.account, again.life!.deadline, facts, world.calendar, undefined, again.clock.game)
      .filter(window => window.card.story === 'three-days');
    return { game: again, facts, open };
  }
  return { at, bankrupt, choose, game, ids, miss, rebuy, reloaded, reopen, replay, story, text, window, world };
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
  expect(run.text('three-days-start-29')).toContain('빚은 절반이 됐고');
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
  expect(run.text('three-days-start-29')).toMatch(/^반대매매 문자로 시작한 일이 끝났다\. 빚은 절반이 됐고/);
  const bankrupt = account.recovery!.events.find(event => event.kind === 'bankrupt')!;
  bankrupt.adjusted = 0;
  expect(run.text('three-days-start-29')).toContain('빚은 그대로 남았고');
  // 유예가 시작되기 20거래일보다 앞선 반대매매는 이번 파산의 시작이 아니다
  account.ledger.at(-1)!.day = graceDay - 21;
  expect(threeDaysContext(account, run.world.calendar)).not.toContain('@three-days:credit');
  expect(day).toBeGreaterThan(graceDay);
});
