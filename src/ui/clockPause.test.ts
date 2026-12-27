// 새 판(life-v3)의 멈추는 시계와 자동 진행 (handoff/features/v2-1-clock-rules.md)
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { pickScreenLineV3 } from '../engine/player.ts';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { LUNCH_BET_RULES } from '../data/stories/lunchBet.ts';
import { TIME } from '../data/time.ts';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { AUTO_NIGHT_STOP, autoAdvanceLimit, holidayFollows, pausesClock, resumedAt } from '../engine/clockRules.ts';
import { isLunchScheduled } from '../engine/lunchBet.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { sync } from '../engine/player.ts';
import { missCards } from '../engine/account/lifeCards.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { newGame, now } = await import('./game.ts');
const { heldChoice, pauseClock, pauseOnOpen, returnAway, shownChoices, skipReadingTime, tickPlay, wakeClock } = await import('./clockPause.ts');
const { backSummary, passedChoices } = await import('./back.ts');
const { chooseLifeStoryCard, readScheduledStory, lifeStoryReadKey, isLifeStoryDismissed } = await import('./lifeStoryCards.ts');
const { scheduledLifeEvents } = await import('./scheduledLifeEvents.ts');

afterEach(() => vi.restoreAllMocks());

const SEED = '0123456789abcdef0123456789abcdef';
const MINUTE = TIME.chapterMsPerGameMinuteAt1x;
const HOUR = 60 * 60_000;

let clockNow = 1_000_000;
function setReal(ms: number) {
  clockNow = ms;
}

function scenario(markets: ChapterMarket[], age: 29 | 35 = 29) {
  clockNow = 1_000_000;
  vi.spyOn(Date, 'now').mockImplementation(() => clockNow);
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
  const initial = { ...createChapterProgress('clock-test', { age, target: 0, market }, game.account),
    chapter: index + 1, revision: 3 * index, history, facts: [] };
  const writes: { progress: ChapterProgress; input?: LifeInput }[] = [];
  const write = async (_: unknown, progress: ChapterProgress, _finishing?: boolean, input?: LifeInput) => {
    writes.push({ progress: structuredClone(progress), input: input && structuredClone(input) });
    return { ok: true, progress } as const;
  };
  playingSession(game, initial, vi.fn(), write);
  game.clock = { ...game.clock, speed: 1, msPerMinute: MINUTE };
  /** 그 시각을 지금으로 맞춘다 (정산 포함) */
  function at(time: GameTime) {
    if (game.account.at.day < time.day) {
      game.account.at = { day: time.day, minute: TIME.wakeMinute - 1 };
      game.account.livingPaidThrough = world.calendar.epochDayOf(time.day) - 1;
    }
    sync(game.account, world, time);
    game.clock = { ...game.clock, real: Date.now(), game: { ...time } };
    game.lastSeen = { at: { ...time }, total: game.account.cash };
  }
  /** 다음 날이 거래일인 평일과 다음 날이 쉬는 날인 날 */
  function days() {
    let weekday: number | undefined;
    let beforeHoliday: number | undefined;
    for (let day = game.account.startDay + 1; day < game.life!.deadline.day - 2; day++) {
      if (holidayFollows(world.calendar, day)) beforeHoliday ??= day;
      else weekday ??= day;
    }
    return { weekday: weekday!, beforeHoliday: beforeHoliday! };
  }
  return { at, days, game, world, writes };
}

describe('자동 진행의 끝 (engine/clockRules.ts)', () => {
  const { world } = openChapterMarket(seededLifeMarketsV3(SEED)[0]!, HOLIDAYS);
  const far = { day: 10_000, minute: TIME.afterClose };
  let weekday = 1;
  while (holidayFollows(world.calendar, weekday)) weekday++;
  let friday = 1;
  while (!holidayFollows(world.calendar, friday)) friday++;

  it('20:00 전에 닫으면 그날 20:00, 20:00 뒤에 닫으면 다음 날 20:00', () => {
    expect(autoAdvanceLimit(world.calendar, { day: weekday, minute: 9 * 60 }, far)).toEqual({ day: weekday, minute: TIME.afterClose });
    expect(autoAdvanceLimit(world.calendar, { day: weekday, minute: TIME.afterClose - 1 }, far)).toEqual({ day: weekday, minute: TIME.afterClose });
    expect(autoAdvanceLimit(world.calendar, { day: weekday, minute: TIME.afterClose }, far)).toEqual({ day: weekday + 1, minute: TIME.afterClose });
    expect(autoAdvanceLimit(world.calendar, { day: weekday, minute: 23 * 60 }, far)).toEqual({ day: weekday + 1, minute: TIME.afterClose });
  });

  it('다음 날이 쉬는 날이면 20:00 뒤에 닫았을 때 그날 밤(01:59)에서 멈춘다', () => {
    expect(autoAdvanceLimit(world.calendar, { day: friday, minute: 10 * 60 }, far)).toEqual({ day: friday, minute: TIME.afterClose });
    expect(autoAdvanceLimit(world.calendar, { day: friday, minute: 21 * 60 }, far)).toEqual({ day: friday, minute: AUTO_NIGHT_STOP });
    expect(autoAdvanceLimit(world.calendar, { day: friday, minute: AUTO_NIGHT_STOP }, far)).toEqual({ day: friday, minute: AUTO_NIGHT_STOP });
  });

  it('장의 기한을 넘지 않고, 닫은 시각보다 앞서지 않는다', () => {
    const deadline = { day: weekday, minute: 15 * 60 };
    expect(autoAdvanceLimit(world.calendar, { day: weekday, minute: 9 * 60 }, deadline)).toEqual(deadline);
    expect(autoAdvanceLimit(world.calendar, { day: weekday, minute: 16 * 60 }, deadline)).toEqual({ day: weekday, minute: 16 * 60 });
  });

  it('꺼져 있으면 24시간 뒤에도 멈춘 자리, 켜져 있으면 닫아 둔 만큼 흐르되 끝에서 멈춘다', () => {
    const clock = { game: { day: weekday, minute: 9 * 60 }, real: 0, speed: 1, msPerMinute: MINUTE };
    expect(resumedAt(clock, 24 * HOUR, false, world.calendar, far)).toEqual(clock.game);
    expect(resumedAt(clock, 30 * MINUTE, true, world.calendar, far)).toEqual({ day: weekday, minute: 9 * 60 + 30 });
    expect(resumedAt(clock, 24 * HOUR, true, world.calendar, far)).toEqual({ day: weekday, minute: TIME.afterClose });
    const night = { ...clock, game: { day: weekday, minute: 21 * 60 } };
    expect(resumedAt(night, 24 * HOUR, true, world.calendar, far)).toEqual({ day: weekday + 1, minute: TIME.afterClose });
    // 현실 1분은 게임 한 시간: 21:00에 닫고 5분 뒤면 02:00을 지나 다음 날 아침 07:00, 6분 뒤면 08:00
    expect(resumedAt(night, 5 * 60_000, true, world.calendar, far)).toEqual({ day: weekday + 1, minute: TIME.wakeMinute });
    expect(resumedAt(night, 6 * 60_000, true, world.calendar, far)).toEqual({ day: weekday + 1, minute: TIME.wakeMinute + 60 });
  });
});

describe('새 판의 멈추는 시계 (ui/clockPause.ts)', () => {
  it('꺼짐: 24시간 닫아 두면 멈춘 시각에서 잇고 복귀 요약을 띄우지 않는다', () => {
    const run = scenario(seededLifeMarketsV3(SEED));
    expect(pausesClock(run.world.calendar)).toBe(true);
    const { weekday } = run.days();
    const t = { day: weekday, minute: 10 * 60 };
    run.at(t);
    setReal(clockNow + 5 * MINUTE);
    expect(pauseClock(run.game)).toBe(true);
    const paused = { day: weekday, minute: 10 * 60 + 5 };
    expect(run.game.clock).toMatchObject({ game: paused, paused: true });
    setReal(clockNow + 24 * HOUR);
    expect(now(run.game)).toEqual(paused);
    run.game.lastSeen = { at: paused, total: run.game.account.cash };
    const woke = wakeClock(run.game)!;
    expect(woke).toMatchObject({ from: paused, to: paused });
    expect(run.game.clock.paused).toBeUndefined();
    expect(now(run.game)).toEqual(paused);
    expect(returnAway(run.game, now(run.game), woke)).toBeNull();
    // 다시 흐른다
    setReal(clockNow + 3 * MINUTE);
    expect(now(run.game)).toEqual({ day: weekday, minute: 10 * 60 + 8 });
  });

  it('켬: 평일 낮에 닫으면 그날 20:00, 20:00 뒤에 닫으면 다음 날 20:00까지 흐르고 복귀 요약을 띄운다', () => {
    const run = scenario(seededLifeMarketsV3(SEED));
    run.game.autoAdvance = true;
    const { weekday } = run.days();
    const day = { day: weekday, minute: 9 * 60 };
    run.at(day);
    // 고를 카드가 떠 있지 않을 때만 흐른다
    if (shownChoices(run.game, day).length) return expect.unreachable('시험 시각에 카드가 떠 있다');
    pauseClock(run.game);
    setReal(clockNow + 24 * HOUR);
    const woke = wakeClock(run.game)!;
    expect(woke.to).toEqual({ day: weekday, minute: TIME.afterClose });
    expect(returnAway(run.game, woke.to, woke)).toMatchObject({ from: day, factsFrom: woke.facts });

    const night = { day: weekday, minute: TIME.afterClose + 30 };
    run.at(night);
    pauseClock(run.game);
    setReal(clockNow + 24 * HOUR);
    expect(wakeClock(run.game)!.to).toEqual({ day: weekday + 1, minute: TIME.afterClose });
  });

  it('켬: 쉬는 날 앞의 밤에 닫으면 그날 밤에서 멈춘다', () => {
    const run = scenario(seededLifeMarketsV3(SEED));
    run.game.autoAdvance = true;
    const { beforeHoliday } = run.days();
    run.at({ day: beforeHoliday, minute: 21 * 60 });
    if (shownChoices(run.game, run.game.clock.game).length) return expect.unreachable('시험 시각에 카드가 떠 있다');
    pauseClock(run.game);
    setReal(clockNow + 24 * HOUR);
    expect(wakeClock(run.game)!.to).toEqual({ day: beforeHoliday, minute: AUTO_NIGHT_STOP });
  });

  it('켬: 고를 카드가 뜬 채 닫으면 흐르지 않는다', () => {
    const run = scenario(seededLifeMarketsV3(SEED));
    run.game.autoAdvance = true;
    const day = lunchDay(run);
    const offer = { day, minute: LUNCH_BET_RULES.offerMinute + 5 };
    run.at(offer);
    expect(shownChoices(run.game, offer)).toContain('story:lunch-bet-offer:' + day);
    pauseClock(run.game);
    expect(run.game.clock.onCard).toBe(true);
    setReal(clockNow + 24 * HOUR);
    const woke = wakeClock(run.game)!;
    expect(woke.to).toEqual(offer);
    expect(returnAway(run.game, woke.to, woke)).toBeNull();
  });

  it('보고 있는 동안 고르지 않은 카드가 닫힐 시각이 되면 그 앞에서 멈추고, 고를 때까지 기다린다', async () => {
    const run = scenario(seededLifeMarketsV3(SEED));
    const day = lunchDay(run);
    const before = { day, minute: LUNCH_BET_RULES.pickUntil - 1 };
    run.at(before);
    const key = 'story:lunch-bet-offer:' + day;
    expect(shownChoices(run.game, before)).toContain(key);
    tickPlay(run.game, true);
    setReal(clockNow + 3 * MINUTE);
    expect(tickPlay(run.game, true)).toEqual(before);
    expect(run.game.clock.paused).toBe(true);
    expect(run.game.heldFor).toEqual([key]);
    // 화면은 세운 카드를 알림으로 다시 띄운다 (일정의 열 키와 같다)
    expect(heldChoice(run.game)).toBe(key);
    const event = scheduledLifeEvents(run.game, before).find(event => event.key === key);
    if (event?.kind !== 'story') throw new Error('멈춘 이야기의 일정 행 누락');
    readScheduledStory(run.game, event.card, true);
    expect(run.game.seen).toContain(lifeStoryReadKey(event.card));
    expect(isLifeStoryDismissed(run.game, event.card)).toBe(false);
    expect(heldChoice(run.game)).toBe(key);
    setReal(clockNow + HOUR);
    expect(tickPlay(run.game, true)).toEqual(before);
    // 고르면 그 자리에서 다시 간다
    expect(await chooseLifeStoryCard(run.game, 'lunch-bet-offer', 'lunch-pass')).toBeDefined();
    tickPlay(run.game, true);
    expect(run.game.clock.paused).toBeUndefined();
    expect(run.game.heldFor).toBeUndefined();
    expect(heldChoice(run.game)).toBeUndefined();
    setReal(clockNow + 2 * MINUTE);
    expect(compareTime(now(run.game), before)).toBeGreaterThan(0);
  });

  it('카드 때문에 멈춘 채 숨겼다 열면 자동 진행이어도 그 자리', () => {
    const run = scenario(seededLifeMarketsV3(SEED));
    run.game.autoAdvance = true;
    const day = lunchDay(run);
    const before = { day, minute: LUNCH_BET_RULES.pickUntil - 1 };
    run.at(before);
    tickPlay(run.game, true);
    setReal(clockNow + 3 * MINUTE);
    tickPlay(run.game, true);
    expect(run.game.heldFor).toBeDefined();
    pauseClock(run.game);
    setReal(clockNow + 24 * HOUR);
    expect(wakeClock(run.game)!.to).toEqual(before);
  });

  it('화면이 보이는데 세운 카드 없이 멈춰 있으면 흐르지 않고 그 자리에서 잇는다', () => {
    const run = scenario(seededLifeMarketsV3(SEED));
    run.game.autoAdvance = true;
    const { weekday } = run.days();
    const t = { day: weekday, minute: 9 * 60 };
    run.at(t);
    pauseClock(run.game);
    setReal(clockNow + HOUR);
    expect(tickPlay(run.game, false)).toEqual(t);
    expect(run.game.clock.paused).toBe(true);
    expect(tickPlay(run.game, true)).toEqual(t);
    expect(run.game.clock.paused).toBeUndefined();
  });

  it('멈추지 않은 채 남은 새 판 저장은 마지막으로 정산한 시각에서 멈춘 것으로 연다', () => {
    const run = scenario(seededLifeMarketsV3(SEED));
    const { weekday } = run.days();
    const t = { day: weekday, minute: 9 * 60 };
    run.at(t);
    run.game.clock = { ...run.game.clock, game: { day: weekday, minute: 8 * 60 }, real: clockNow - 60 * MINUTE };
    setReal(clockNow + 24 * HOUR);
    pauseOnOpen(run.game);
    expect(run.game.clock).toMatchObject({ game: t, paused: true });
    expect(run.game.clock.real).toBe(1_000_000);
    expect(now(run.game)).toEqual(t);
  });

  it('고른 결과를 읽는 동안 흐른 현실 시간은 게임 시간에 들어가지 않는다', () => {
    const run = scenario(seededLifeMarketsV3(SEED));
    const { weekday } = run.days();
    const t = { day: weekday, minute: 9 * 60 };
    run.at(t);
    const since = clockNow;
    setReal(clockNow + 30 * MINUTE);
    skipReadingTime(run.game, since);
    expect(now(run.game)).toEqual(t);
    setReal(clockNow + 5 * MINUTE);
    expect(now(run.game)).toEqual({ day: weekday, minute: 9 * 60 + 5 });
  });

  it('지나간 생활 카드는 고르지 못한 일로 묶이고 그동안 있었던 일에 다시 적지 않는다', () => {
    const run = scenario(seededLifeMarketsV3(SEED));
    const { weekday } = run.days();
    const from = { day: weekday, minute: 21 * 60 };
    run.at(from);
    const a = run.game.account;
    a.cards.push({ key: `${run.world.calendar.dateOf(weekday)}:wedding`, card: 'wedding', day: weekday, minute: 22 * 60, pending: true });
    const to = { day: weekday + 1, minute: TIME.afterClose };
    missCards(a, weekday + 1, TIME.wakeMinute);
    const away = { from, fromTotal: a.cash, factsFrom: run.game.life!.facts.length };
    const passed = passedChoices(run.game, away, to).filter(item => item.card === 'wedding');
    expect(passed).toHaveLength(1);
    expect(passed[0]!.text).toMatch(/ -50,000원$/);
    const sum = backSummary(run.game, away, to);
    expect(sum.passed).toContain(passed[0]!.text);
    expect(sum.happened.some(item => item.kind === 'life' && item.text.includes('50,000원') && item.text !== passed[0]!.text)).toBe(false);
    // 예전 판처럼 그 사이를 벗어나면 묶지 않는다
    expect(passedChoices(run.game, { ...away, from: { day: weekday, minute: 23 * 60 } }, to)).toEqual([]);
  });

  it('지나간 일이 있으면 「비운 사이 아무것도 안 변했다. 평단도.」를 고르지 않는다', () => {
    const banned = '비운 사이 아무것도 안 변했다. 평단도.';
    let seen = false;
    for (let i = 0; i < 400; i++) {
      const date = `2026-0${1 + (i % 9)}-${String(1 + (i % 27)).padStart(2, '0')}`;
      const situation = { pnl: 0, lossStreak: 0, winStreak: 0, flags: [], weather: 'clear', season: 'winter' } as never;
      const plain = pickScreenLineV3('back', `seed-${i}`, date, { ...(situation as object), facts: ['holding'] } as never, []);
      const passed = pickScreenLineV3('back', `seed-${i}`, date, { ...(situation as object), facts: ['holding', 'passed'] } as never, []);
      if (plain?.line === banned) seen = true;
      expect(passed?.line).not.toBe(banned);
    }
    expect(seen).toBe(true);
  });
});

describe('예전 판(life-v2)은 그대로', () => {
  it('멈추지 않고, 닫아 둔 동안 지금처럼 흐른다', () => {
    const run = scenario(seededLifeMarketsV2(SEED));
    expect(pausesClock(run.world.calendar)).toBe(false);
    const { weekday } = run.days();
    const t = { day: weekday, minute: 9 * 60 };
    run.at(t);
    expect(pauseClock(run.game)).toBe(false);
    expect(run.game.clock.paused).toBeUndefined();
    setReal(clockNow + 30 * MINUTE);
    expect(wakeClock(run.game)).toBeUndefined();
    pauseOnOpen(run.game);
    expect(run.game.clock.paused).toBeUndefined();
    expect(tickPlay(run.game, true)).toEqual({ day: weekday, minute: 9 * 60 + 30 });
    expect(passedChoices(run.game, { from: t, fromTotal: 0, factsFrom: 0 }, now(run.game))).toEqual([]);
    expect(returnAway(run.game, { day: weekday + 1, minute: 9 * 60 })).toMatchObject({ from: t });
  });
});

function lunchDay(run: ReturnType<typeof scenario>): number {
  for (let day = run.game.account.startDay; day <= run.game.life!.deadline.day; day++) {
    if (isLunchScheduled(run.game.account, run.world, day)) return day;
  }
  throw new Error('점심 내기 날이 없다');
}

