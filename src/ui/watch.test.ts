// 지켜보기 (새 판, handoff/features/v2-1-clock-rules.md)
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, type ChapterMarket } from '../engine/chapterProgress.ts';
import { compareTime, isMarketOpen, type GameTime } from '../engine/clock.ts';
import { holidayFollows } from '../engine/clockRules.ts';
import { nextDailyStop } from '../engine/dailyStop.ts';
import { bundleFactIds } from '../engine/lifeStoryBundle.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { newGame } = await import('./game.ts');
const { quote } = await import('./market.ts');
const { isBigMove } = await import('./notify.ts');
const { bigMoveAt, canWatch, moneyDay, startWatching, watchNewDay, watchResult, watchTarget } = await import('./watch.ts');

afterEach(() => vi.restoreAllMocks());

const SEED = '0123456789abcdef0123456789abcdef';
const MINUTE = TIME.chapterMsPerGameMinuteAt1x;

function scenario(markets: ChapterMarket[]) {
  let clockNow = 1_000_000;
  vi.spyOn(Date, 'now').mockImplementation(() => clockNow);
  const market = markets[0]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('검수', market.entryDate, world);
  const initial = { ...createChapterProgress('watch-test', { age: LIFE_AGES[0]!, target: 0, market }, game.account), facts: [] };
  const inputs: LifeInput[] = [];
  playingSession(game, initial, vi.fn(), async (_: unknown, progress, _finishing?: boolean, input?: LifeInput) => {
    if (input) inputs.push(structuredClone(input));
    return { ok: true, progress } as const;
  });
  game.clock = { ...game.clock, speed: 1, msPerMinute: MINUTE };
  function at(time: GameTime) {
    if (game.account.at.day < time.day) {
      game.account.at = { day: time.day, minute: TIME.wakeMinute - 1 };
      game.account.livingPaidThrough = world.calendar.epochDayOf(time.day) - 1;
    }
    sync(game.account, world, time);
    game.clock = { ...game.clock, real: clockNow, game: { ...time } };
    game.lastSeen = { at: { ...time }, total: game.account.cash };
  }
  let weekday = game.account.startDay + 1;
  while (holidayFollows(world.calendar, weekday)) weekday++;
  const stock = world.stocks[0]!.id;
  async function hold(t: GameTime, qty = 1) {
    at(t);
    const result = await game.commands!.trade({ stock, side: 'buy', qty, pay: 'cash', at: t });
    expect(result?.ok).toBe(true);
  }
  return { at, game, hold, inputs, stock, weekday, world, advance: (ms: number) => { clockNow += ms; } };
}

describe('지켜보기 버튼', () => {
  it('주식을 든 거래일 08:00~20:00에만, 새 판에서만 보인다', async () => {
    const s = scenario(seededLifeMarketsV3(SEED));
    const nine = { day: s.weekday, minute: 9 * 60 };
    s.at(nine);
    expect(canWatch(s.game, nine)).toBe(false);
    await s.hold(nine);
    expect(canWatch(s.game, nine)).toBe(true);
    expect(canWatch(s.game, { day: s.weekday, minute: TIME.afterClose })).toBe(false);
    expect(canWatch(s.game, { day: s.weekday, minute: TIME.preOpen - 1 })).toBe(false);

    const old = scenario(seededLifeMarketsV2(SEED));
    await old.hold({ day: old.weekday, minute: 9 * 60 });
    expect(canWatch(old.game, { day: old.weekday, minute: 9 * 60 })).toBe(false);
  });
});

describe('지켜보기 한 구간', () => {
  it('서버가 다시 계산하는 멈춤을 넘지 않고, 그 자리까지 넘긴 입력을 보낸다', async () => {
    const s = scenario(seededLifeMarketsV3(SEED));
    const nine = { day: s.weekday, minute: 9 * 60 };
    await s.hold(nine);
    const w = startWatching(s.game, nine);
    const target = watchTarget(s.game, nine, [], w)!;
    const daily = nextDailyStop(s.game.account, s.world, nine, s.game.life!.deadline, bundleFactIds(s.game.life!.facts))!;
    expect(compareTime(target.at, nine)).toBeGreaterThan(0);
    expect(compareTime(target.at, daily.at)).toBeLessThanOrEqual(0);
    s.advance(2 * MINUTE);
    const result = await s.game.commands!.watch(nine, target.at);
    expect(result?.ok).toBe(true);
    expect(s.game.clock.game).toEqual(target.at);
    expect(s.game.account.at).toEqual(target.at);
    // 보내는 at은 넘기기 시작한 때 (화면이 넘어가는 동안 흐른 현실 시간과 무관하다)
    expect(s.inputs.at(-1)).toMatchObject({ kind: 'watch', at: nine, to: target.at });
  });

  it('20:00 뒤나 다른 날로는 넘기지 않는다', async () => {
    const s = scenario(seededLifeMarketsV3(SEED));
    const nine = { day: s.weekday, minute: 9 * 60 };
    await s.hold(nine);
    const watch = (to: GameTime, from: GameTime = nine) => s.game.commands!.watch(from, to);
    expect(await watch({ day: s.weekday, minute: TIME.afterClose + 1 })).toBeUndefined();
    expect(await watch({ day: s.weekday + 1, minute: 9 * 60 })).toBeUndefined();
    expect(await watch(nine)).toBeUndefined();
    // 아직 오지 않은 때에서 시작할 수 없다
    expect(await watch({ day: s.weekday, minute: 10 * 60 + 30 }, { day: s.weekday, minute: 10 * 60 })).toBeUndefined();
    expect(s.game.clock.game).toEqual(nine);
  });

  it('급등락은 장이 열린 동안 처음 닿는 분에서 서고, 그날 이미 닿은 종목은 다시 세우지 않는다', async () => {
    const s = scenario(seededLifeMarketsV3(SEED));
    await s.hold({ day: s.weekday, minute: 9 * 60 });
    const { stock } = s;
    let found: GameTime | undefined;
    for (let day = s.weekday; day < s.weekday + 200 && !found; day++) {
      const from = { day, minute: TIME.preOpen };
      found = bigMoveAt(s.game, from, { day, minute: TIME.afterClose }, []);
    }
    expect(found).toBeDefined();
    expect(isMarketOpen(found!.minute)).toBe(true);
    expect(isBigMove(quote(stock, found!, s.world))).toBe(true);
    const before = { day: found!.day, minute: found!.minute - 1 };
    const w = startWatching(s.game, before);
    const direction = quote(stock, found!, s.world).change > 0 ? '급등' : '급락';
    expect(watchResult(s.game, w, found!, found)).toBe(
      `${s.world.stocks[0]!.name} ${direction} · ${watchResult(s.game, w, found!)}`);
    if (isMarketOpen(before.minute)) expect(isBigMove(quote(stock, before, s.world))).toBe(false);
    expect(bigMoveAt(s.game, { day: found!.day, minute: TIME.preOpen }, { day: found!.day, minute: TIME.afterClose }, [stock])).toBeUndefined();
  });

  it('새 날 아침에 이미 급등락이면 그 자리에서 선다', async () => {
    const s = scenario(seededLifeMarketsV3(SEED));
    await s.hold({ day: s.weekday, minute: 9 * 60 });
    const w = startWatching(s.game, { day: s.weekday, minute: 9 * 60 });
    let day = s.weekday + 1;
    for (; day < s.weekday + 400; day++) {
      const open = { day, minute: 9 * 60 };
      if (isBigMove(quote(s.stock, open, s.world))) break;
    }
    expect(watchNewDay(s.game, w, { day, minute: 9 * 60 })).toBe('move');
    expect(w.days).toContain(day);
    expect(w.moved).toEqual({ day, stocks: [s.stock] });
    const open = { day, minute: 9 * 60 };
    expect(watchResult(s.game, w, open, open)).toContain(s.world.stocks[0]!.name);
  });
});

describe('넘어가는 화면을 보여 준 뒤', () => {
  it('계좌가 화면 시각까지 정산돼 있어도 시작한 때에서 보낸다', async () => {
    const s = scenario(seededLifeMarketsV3(SEED));
    const nine = { day: s.weekday, minute: 9 * 60 };
    await s.hold(nine);
    const target = watchTarget(s.game, nine, [], startWatching(s.game, nine))!;
    const middle = { day: s.weekday, minute: Math.floor((nine.minute + target.at.minute) / 2) };
    sync(s.game.account, s.world, middle);
    expect((await s.game.commands!.watch(nine, middle))?.ok).toBe(true);
    expect(s.inputs.at(-1)).toMatchObject({ kind: 'watch', at: nine, to: middle });
    expect(s.game.clock.game).toEqual(middle);
  });
});

describe('지켜보기 결과와 돈이 오가는 날', () => {
  it('넘긴 거래일 수와 시작할 때 든 주식의 오르내림을 한 줄로 쓴다', async () => {
    const s = scenario(seededLifeMarketsV3(SEED));
    const nine = { day: s.weekday, minute: 9 * 60 };
    await s.hold(nine, 3);
    const w = startWatching(s.game, nine);
    expect(watchResult(s.game, w, nine)).toBeUndefined();
    const later = { day: s.weekday, minute: 15 * 60 };
    const rate = quote(s.stock, later, s.world).price / quote(s.stock, nine, s.world).price - 1;
    const line = watchResult(s.game, w, later)!;
    expect(line.startsWith('하루 동안 ')).toBe(true);
    expect(line).toContain(`${Math.abs(Math.round(rate * 1000) / 10).toFixed(1)}%`);
    w.days.push(s.weekday + 1, s.weekday + 2);
    expect(watchResult(s.game, w, later)!.startsWith('사흘 동안 ')).toBe(true);
  });

  it('월급·월세가 오간 날과 반대매매된 날을 돈이 오가는 날로 본다', () => {
    const s = scenario(seededLifeMarketsV3(SEED));
    s.game.account.ledger.push({ day: 40, minute: TIME.wakeMinute, kind: 'salary', amount: 1 } as never);
    s.game.account.ledger.push({ day: 41, minute: TIME.preOpen, kind: 'sell', forced: true } as never);
    s.game.account.ledger.push({ day: 42, minute: TIME.preOpen, kind: 'sell' } as never);
    expect(moneyDay(s.game, 40)).toBe(true);
    expect(moneyDay(s.game, 41)).toBe(true);
    expect(moneyDay(s.game, 42)).toBe(false);
    expect(moneyDay(s.game, 43)).toBe(false);
  });
});
