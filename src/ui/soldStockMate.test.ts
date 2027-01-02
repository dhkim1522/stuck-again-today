// 첫 매도 장면 「네가 판 거, 내가 샀다」의 화면 카드와 서버 재생. 이슈 #355
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { SOLD_MATE_COPY, SOLD_STOCK_MATE_RULES, soldMateMove } from '../data/stories/soldStockMate.ts';
import { TIME } from '../data/time.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, isChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { isLunchScheduled } from '../engine/lunchBet.ts';
import { sync } from '../engine/player.ts';
import { SOLD_MATE_LUNCH_STOP, SOLD_MATE_REPORT_STOP, soldMateRate, soldStockMate } from '../engine/soldStockMate.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { newGame } = await import('./game.ts');
const { chooseLifeStoryCard, lifeStoryCardCandidates } = await import('./lifeStoryCards.ts');
const { stockOf } = await import('./market.ts');
const { pct } = await import('./format.ts');

// 서버 재생 모듈은 워커 전용 타입을 끌어와 화면 쪽 tsc에 넣을 수 없다. 쓰는 두 함수만 좁은 모양으로 받는다.
interface ServerRun { account: Account; stories: string[]; clock: GameTime }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous: undefined, market: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());

const SEED = '0123456789abcdef0123456789abcdef';
const market = seededLifeMarketsV3(SEED)[0]!;

function scenario() {
  vi.spyOn(Date, 'now').mockReturnValue(100_000);
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('검수', market.entryDate, world);
  // 첫 판(firstChapter)과 같은 표시. 이 표시가 있는 판에서만 장면이 나온다.
  game.account.soldStockMates = [];
  const initial = { ...createChapterProgress('sold-mate-test', { age: 29, target: 0, market }, game.account),
    chapter: 1, revision: 0, history: [], facts: [] };
  expect(isChapterProgress(initial)).toBe(true);
  const writes: { progress: ChapterProgress; input?: LifeInput }[] = [];
  const write = async (_: unknown, progress: ChapterProgress, _finishing?: boolean, input?: LifeInput) => {
    writes.push({ progress: structuredClone(progress), input: input && structuredClone(input) });
    return { ok: true, progress } as const;
  };
  const problems = vi.fn();
  playingSession(game, initial, problems, write);
  function at(time: GameTime) {
    sync(game.account, world, time);
    game.clock = { ...game.clock, real: Date.now(), game: time };
  }
  const card = (time: GameTime) => lifeStoryCardCandidates(game, time).find(details => details.id.startsWith('sold-mate-'));
  async function choose(choice: Parameters<typeof chooseLifeStoryCard>[2]) {
    const open = card(game.clock.game);
    expect(open, String(choice)).toBeDefined();
    const result = await chooseLifeStoryCard(game, open!.id, choice);
    expect(problems).not.toHaveBeenCalled();
    return result;
  }
  function replay() {
    const run = freshLife(1, undefined, market);
    run.account.cash = run.account.base = game.account.base;
    // 시험 세션은 첫 주 카드를 켜지 않고 시작한다. 서버 쪽도 같은 계좌로 맞춘다.
    run.account.firstDayDinner = game.account.firstDayDinner;
    run.account.firstWeekStories = game.account.firstWeekStories;
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const { input } of writes) if (input) applyLifeInput(run, input, world, 0);
    applyLifeInput(run, { kind: 'speed', at: game.clock.game, speed: 2 }, world, 0);
    return run;
  }
  return { at, card, choose, game, replay, world, writes };
}

describe('첫 매도 장면', () => {
  it('첫날 오전에 전량 팔면 12:20에 동기가 사고, 15:40 성적에 관련 종목 보기와 닫기가 달린다. 서버 재생과 같다', async () => {
    const run = scenario();
    const day = run.game.account.startDay;
    const stock = Object.keys(run.world.day(day).stocks)[0]!;
    // 화면에서 시계가 흐르다 누른 것처럼 시각을 먼저 맞추고 그 시각에 거래한다.
    const buyAt = { day, minute: TIME.preOpen + 90 }, sellAt = { day, minute: TIME.preOpen + 120 };
    run.at(buyAt);
    const bought = await run.game.commands!.trade({ stock, side: 'buy', qty: 1, pay: 'cash', at: buyAt });
    expect(bought).toMatchObject({ ok: true });
    run.at(sellAt);
    const sold = await run.game.commands!.trade({ stock, side: 'sell', qty: 1, pay: 'cash', at: sellAt });
    expect(sold).toMatchObject({ ok: true });
    expect(soldStockMate(run.game.account)).toMatchObject({ stock, lunchDay: day, reportDay: day });

    const toLunch = await run.game.commands!.dailyStop(day);
    expect(toLunch?.stop).toMatchObject({ at: { day, minute: SOLD_STOCK_MATE_RULES.lunchMinute }, kind: 'story', id: SOLD_MATE_LUNCH_STOP });
    const lunch = run.card(run.game.clock.game)!;
    const name = stockOf(stock).name;
    expect(lunch).toMatchObject({ title: SOLD_MATE_COPY.lunch.title, text: SOLD_MATE_COPY.lunch.text.replace('{종목}', name) });
    expect(lunch.actions.map(a => a.label)).toEqual([SOLD_MATE_COPY.lunch.choices.why.label, SOLD_MATE_COPY.lunch.choices.stop.label]);
    expect((await run.choose('sold-mate-why'))?.after).toBe(SOLD_MATE_COPY.lunch.choices.why.reply);
    expect(soldStockMate(run.game.account)?.choice).toBe('why');
    expect(run.card(run.game.clock.game)).toBeUndefined();

    const toReport = await run.game.commands!.dailyStop(day);
    expect(toReport?.stop).toMatchObject({ at: { day, minute: SOLD_STOCK_MATE_RULES.reportMinute }, kind: 'story', id: SOLD_MATE_REPORT_STOP });
    const report = run.card(run.game.clock.game)!;
    const rate = soldMateRate(run.world, soldStockMate(run.game.account)!);
    const text = SOLD_MATE_COPY.report.text[soldMateMove(rate)].replace('{등락}', pct(rate));
    expect(report).toMatchObject({ title: SOLD_MATE_COPY.report.title, text });
    expect(report.actions.map(a => [a.label, 'variant' in a ? a.variant : undefined]))
      .toEqual([['닫기', undefined], ['관련 종목 보기', 'primary']]);
    expect(await run.choose('sold-mate-stock')).toMatchObject({ openStock: stock });
    expect(run.card(run.game.clock.game)).toBeUndefined();

    const server = run.replay();
    expect(server.account.soldStockMates).toEqual(run.game.account.soldStockMates);
    expect(server.account.cash).toBe(run.game.account.cash);
    const saved = run.writes.at(-1)!.progress;
    expect(isChapterProgress(saved)).toBe(true);
    expect(saved.account.soldStockMates).toEqual(run.game.account.soldStockMates);
  });
  it('장면 없이 쉰 기록을 다음 날의 전량 매도가 대신해도 서버 재생과 저장이 같다', async () => {
    const run = scenario();
    const start = run.game.account.startDay;
    let rest = start + 1;
    while (!isLunchScheduled(run.game.account, run.world, rest)) rest++;
    const stock = Object.keys(run.world.day(rest).stocks)[0]!;
    const trade = async (side: 'buy' | 'sell', day: number, minute: number) => {
      const at = { day, minute };
      run.at(at);
      expect(await run.game.commands!.trade({ stock, side, qty: 1, pay: 'cash', at })).toMatchObject({ ok: true });
    };
    // 점심 내기 날에 팔면 두 장면 모두 쉰다.
    await trade('buy', rest, TIME.preOpen + 90);
    await trade('sell', rest, TIME.preOpen + 120);
    run.at({ day: rest, minute: 1000 });
    expect(soldStockMate(run.game.account)).toMatchObject({ skipped: true, sold: { day: rest } });
    let next = rest + 1;
    while (isLunchScheduled(run.game.account, run.world, next) || isLunchScheduled(run.game.account, run.world, next + 1)) next++;
    await trade('buy', next, TIME.preOpen + 90);
    await trade('sell', next, TIME.preOpen + 120);
    expect(soldStockMate(run.game.account)).toMatchObject({ sold: { day: next, minute: TIME.preOpen + 120 }, lunchDay: next, reportDay: next });
    // 입력으로 넘긴 멈춤만 서버가 안다. 두 장면을 dailyStop으로 지나 저장까지 남긴다.
    const toLunch = await run.game.commands!.dailyStop(next);
    expect(toLunch?.stop).toMatchObject({ at: { day: next, minute: SOLD_STOCK_MATE_RULES.lunchMinute }, id: SOLD_MATE_LUNCH_STOP });
    await run.choose('sold-mate-stop');
    const toReport = await run.game.commands!.dailyStop(next);
    expect(toReport?.stop).toMatchObject({ at: { day: next, minute: SOLD_STOCK_MATE_RULES.reportMinute }, id: SOLD_MATE_REPORT_STOP });
    await run.choose('sold-mate-seen');
    expect(soldStockMate(run.game.account)).toMatchObject({ lunchOpen: true, reportOpen: true, choice: 'stop' });

    const server = run.replay();
    expect(server.account.soldStockMates).toEqual(run.game.account.soldStockMates);
    expect(server.account.cards.map(c => [c.key, c.day, c.minute])).toEqual(run.game.account.cards.map(c => [c.key, c.day, c.minute]));
    const saved = run.writes.at(-1)!.progress;
    expect(isChapterProgress(saved)).toBe(true);
    expect(saved.account.soldStockMates).toEqual(run.game.account.soldStockMates);
  });
});
