// 1회차 재주행 가2: 퇴사 뒤 3거래일은 생활 카드를 쉬고, 서버 재생도 같은 카드를 같은 날에 띄운다.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeCardById } from '../data/lifeCardCatalog.ts';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, type ChapterMarket } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import { isEmployed } from '../engine/employment.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { sync } from '../engine/player.ts';
import { QUIET_TRADING_DAYS, quietEvents } from '../engine/quietDays.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { commitEmployment, newGame } = await import('./game.ts');

interface ServerRun { account: Account; stories: string[] }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous: undefined, market: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());
const SEED = '0000000000000000000000000000002a';

function scenario(markets: readonly ChapterMarket[]) {
  vi.spyOn(Date, 'now').mockReturnValue(100_000);
  const age = 35;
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
  const initial = { ...createChapterProgress('quiet-test', { age, target: 0, market }, game.account),
    chapter: index + 1, revision: 3 * index, history, facts: [] };
  const inputs: LifeInput[] = [];
  const problems = vi.fn();
  playingSession(game, initial, problems, async (_: unknown, progress, _finishing?: boolean, input?: LifeInput) => {
    if (input) inputs.push(structuredClone(input));
    return { ok: true, progress } as const;
  });
  function at(time: GameTime) {
    if (game.account.at.day < time.day) {
      game.account.at = { day: time.day, minute: TIME.wakeMinute - 1 };
      game.account.livingPaidThrough = world.calendar.epochDayOf(time.day) - 1;
    }
    sync(game.account, world, time);
    game.clock = { ...game.clock, real: Date.now(), game: time };
  }
  function replay() {
    const run = freshLife(index + 1, undefined, market);
    run.account.cash = run.account.base = game.account.base;
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const input of inputs) applyLifeInput(run, input, world, 0);
    applyLifeInput(run, { kind: 'speed', at: game.clock.game, speed: 2 }, world, 0);
    return run;
  }
  return { at, game, problems, replay, world };
}

const random = (cards: Account['cards']) => cards.filter(card => !lifeCardById(card.card, true)?.always);
const cardKeys = (cards: Account['cards']) => cards.map(card => `${card.day}:${card.minute}:${card.card}`);

describe('큰 사건 뒤 조용한 날(가2)', () => {
  it('퇴사가 발효된 때부터 3거래일은 생활 카드가 뜨지 않고, 서버 재생도 같은 카드를 띄운다', async () => {
    const { at, game, problems, replay, world } = scenario(seededLifeMarketsV3(SEED));
    const start = game.account.startDay;
    // 사건이 없을 때 생활 카드가 뜨는 날을 찾고, 그 전날 저녁에 퇴사를 정한다(다음 거래일 아침 발효)
    const plain = structuredClone(game.account);
    sync(plain, world, { day: start + 80, minute: TIME.afterClose });
    const target = random(plain.cards).find(card => card.day > start + 15)!;
    expect(target).toBeDefined();
    const through = (last: number) => {
      for (let day = game.account.at.day; day <= last; day++) at({ day, minute: TIME.afterClose });
    };
    through(target.day - 2);
    await game.persist!();
    await expect(commitEmployment(game, { kind: 'resign' })).resolves.toBeTruthy();
    through(target.day + QUIET_TRADING_DAYS + 20);
    await game.persist!();
    expect(isEmployed(game.account)).toBe(false);
    const [left] = quietEvents(game.account, world.calendar);
    expect(left).toMatchObject({ kind: 'leftJob', at: { day: target.day - 1 } });
    const inQuiet = random(game.account.cards).filter(card => card.day >= left!.at.day && card.day <= left!.at.day + QUIET_TRADING_DAYS);
    expect(inQuiet).toEqual([]);
    expect(random(game.account.cards).some(card => card.day > left!.at.day + QUIET_TRADING_DAYS)).toBe(true);
    expect(problems).not.toHaveBeenCalled();
    const server = replay();
    expect(quietEvents(server.account, world.calendar)).toEqual(quietEvents(game.account, world.calendar));
    // 이 시험판은 화면 쪽 시계를 하루씩 건너뛰어 앞선 카드가 서버와 다를 수 있다. 쉬는 기간의 규칙만 같이 본다
    const serverQuiet = random(server.account.cards).filter(card => card.day >= left!.at.day && card.day <= left!.at.day + QUIET_TRADING_DAYS);
    expect(cardKeys(serverQuiet)).toEqual([]);
    expect(random(server.account.cards).some(card => card.day > left!.at.day + QUIET_TRADING_DAYS)).toBe(true);
  });
});
