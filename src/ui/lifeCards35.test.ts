// 35세 생활 카드 20장(#356): 새 판 표식이 저장·이어하기·나이 전환을 지나도 남고, 서버 재생이 같은 카드를 띄운다.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { FROM_35_NEW } from '../data/lifeCardsV3.ts';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { carryLifeCardLog } from '../engine/account/lifeCardLog.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, isChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { newGame } = await import('./game.ts');

interface ServerRun { account: Account; stories: string[] }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous?: ServerRun, market?: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());
const SEED = '0000000000000000000000000000002a';
const NEW = new Set(FROM_35_NEW.map(card => card.id));
const cardKeys = (cards: Account['cards']) => cards.map(card => `${card.day}:${card.minute}:${card.card}`);

function scenario(marked: boolean) {
  vi.spyOn(Date, 'now').mockReturnValue(100_000);
  const markets = seededLifeMarketsV3(SEED);
  const index = LIFE_AGES.indexOf(35);
  const market = markets[index]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('검수', market.entryDate, world);
  if (marked) game.account.lifeCards35 = true;
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, index).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex]!, target: 0,
    date: markets[previousIndex]!.entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  const initial = { ...createChapterProgress('cards-35-test', { age: 35, target: 0, market }, game.account),
    chapter: index + 1, revision: 3 * index, history, facts: [] };
  const inputs: LifeInput[] = [];
  const saved: ChapterProgress[] = [];
  const problems = vi.fn();
  playingSession(game, initial, problems, async (_: unknown, progress, _finishing?: boolean, input?: LifeInput) => {
    if (input) inputs.push(structuredClone(input));
    saved.push(structuredClone(progress));
    return { ok: true, progress } as const;
  });
  function at(time: { day: number; minute: number }) {
    sync(game.account, world, time);
    game.clock = { ...game.clock, real: Date.now(), game: time };
  }
  function replay() {
    const run = freshLife(index + 1, undefined, market);
    run.account.cash = run.account.base = game.account.base;
    // 시험 세션은 첫 주 카드를 켜지 않고 시작한다. 서버 쪽도 같은 계좌로 맞춘다.
    run.account.firstDayDinner = game.account.firstDayDinner;
    run.account.firstWeekStories = game.account.firstWeekStories;
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const input of inputs) applyLifeInput(run, input, world, 0);
    applyLifeInput(run, { kind: 'speed', at: game.clock.game, speed: 2 }, world, 0);
    return run;
  }
  return { at, game, problems, replay, saved };
}

describe('35세 생활 카드 20장(#356)', () => {
  it('표식 판의 35세에 새 카드가 뜨고, 서버 재생도 같은 날 같은 카드를 띄운다', async () => {
    const { at, game, problems, replay, saved } = scenario(true);
    at({ day: game.account.startDay + 120, minute: TIME.afterClose });
    await game.persist!();
    expect(problems).not.toHaveBeenCalled();
    const shown = game.account.cards.filter(card => NEW.has(card.card));
    expect(shown.length).toBeGreaterThan(0);
    const server = replay();
    expect(server.account.lifeCards35).toBe(true);
    expect(cardKeys(server.account.cards)).toEqual(cardKeys(game.account.cards));
    // 저장본과 그 JSON 왕복도 저장 검사를 통과하고 표식을 지닌다
    const last = saved.at(-1)!;
    expect(last.account.lifeCards35).toBe(true);
    const reloaded = JSON.parse(JSON.stringify(last));
    expect(isChapterProgress(reloaded)).toBe(true);
    expect(reloaded.account.lifeCards35).toBe(true);
  });

  it('표식 없는 옛 판은 같은 씨앗의 35세에도 새 카드가 없다', async () => {
    const { at, game, problems } = scenario(false);
    at({ day: game.account.startDay + 120, minute: TIME.afterClose });
    await game.persist!();
    expect(problems).not.toHaveBeenCalled();
    expect(game.account.cards.some(card => NEW.has(card.card))).toBe(false);
  });

  it('저장 검사는 표식 값으로 true와 없음만 받는다', () => {
    const { saved, game } = scenario(true);
    void game.persist!();
    const base = saved.at(-1) ?? createChapterProgress('cards-35-check', { age: 35, target: 0,
      market: seededLifeMarketsV3(SEED)[LIFE_AGES.indexOf(35)]! }, game.account);
    const withFlag = (value: unknown) => {
      const copy = structuredClone(base);
      const account = copy.account as unknown as Record<string, unknown>;
      if (value === undefined) delete account.lifeCards35;
      else account.lifeCards35 = value;
      return isChapterProgress(copy);
    };
    expect(withFlag(true)).toBe(true);
    expect(withFlag(undefined)).toBe(true);
    for (const bad of [false, 1, 'x', null, []]) expect(withFlag(bad)).toBe(false);
  });

  it('나이 전환은 표식을 다음 나이로 넘기고, 옛 판에는 새로 만들지 않는다', () => {
    const markets = seededLifeMarketsV3(SEED);
    const fresh = freshLife(1, undefined, markets[0]!);
    expect(fresh.account.lifeCards35).toBe(true);
    const next = freshLife(2, fresh, markets[1]!);
    expect(next.account.lifeCards35).toBe(true);
    const old = structuredClone(fresh);
    delete old.account.lifeCards35;
    expect(freshLife(2, old, markets[1]!).account.lifeCards35).toBeUndefined();
    // 화면 쪽 나이 전환(enterNextAge)도 같은 함수로 넘긴다
    const { world } = openChapterMarket(markets[1]!, HOLIDAYS);
    const to = newGame('', markets[1]!.entryDate, world).account;
    carryLifeCardLog(fresh.account, to, world.calendar, false);
    expect(to.lifeCards35).toBe(true);
    const bare = newGame('', markets[1]!.entryDate, world).account;
    carryLifeCardLog(old.account, bare, world.calendar, false);
    expect(bare.lifeCards35).toBeUndefined();
  });
});
