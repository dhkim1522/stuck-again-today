// 1회차 재주행 가1: 지안과 사귀는 판에는 35세 소개팅 상대의 재회가 오지 않고, 06-15에 교제를 정리한 판은 7월로 옮겨 온다.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { LIFE_MEETING_TIMING } from '../data/lifeMeetingTiming.ts';
import { lifeMarkets, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { RUNNING_DATING, RUNNING_ENDED } from '../data/romanceStoryCopy.ts';
import { TIME } from '../data/time.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import { notePartner } from '../engine/account/lifeCardLog.ts';
import { blindDateWindows, daysSinceReceived, reunionSchedule35, type BlindDateStep } from '../engine/blindDateWindows.ts';
import { chapterMeetingDays } from '../engine/chapterEvents.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, type ChapterMarket } from '../engine/chapterProgress.ts';
import { bundleFactIds, bundleWindows } from '../engine/lifeStoryBundle.ts';
import type { GameTime } from '../engine/clock.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { blindDateCard, chooseBlindDateCard } = await import('./blindDate.ts');
const { playingSession } = await import('./chapterPlay.ts');
const { newGame } = await import('./game.ts');
const { chooseBundleCard } = await import('./lifeStoryBundle.ts');

interface ServerRun { account: Account; stories: string[] }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous: undefined, market: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());

const MET = 'blind-date-weekend-yes';
const JIAN = ['running-second-run:yes', RUNNING_DATING];
const AGE = 35;
const INDEX = LIFE_AGES.indexOf(AGE);

/** 35세에 재회 일정이 잡힌(빠지지 않은) 새 판 */
function v3Markets() {
  for (let i = 1; ; i++) {
    const markets = seededLifeMarketsV3(i.toString(16).padStart(32, '0'));
    const { world } = openChapterMarket(markets[INDEX]!, HOLIDAYS);
    const game = newGame('재회', markets[INDEX]!.entryDate, world);
    if (chapterMeetingDays(AGE, game.account.startDay, world.calendar)) return markets;
  }
}
const MARKETS = v3Markets();

function scenario(markets: readonly ChapterMarket[], earlier: readonly string[]) {
  vi.spyOn(Date, 'now').mockReturnValue(100_000);
  const market = markets[INDEX]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('재회', market.entryDate, world);
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, INDEX).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex]!, target: 0,
    date: markets[previousIndex]!.entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  const facts: LifeFact[] = earlier.map(id => ({ id, kind: 'choice', chapter: 1, age: 29, date: market.entryDate, storyId: 'earlier', text: id }));
  const initial = { ...createChapterProgress('reunion-test', { age: AGE, target: 0, market }, game.account),
    chapter: INDEX + 1, revision: 3 * INDEX, history, facts };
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
  const windows = (ids: readonly string[] = earlier) =>
    blindDateWindows(AGE, game.account.startDay, game.life!.deadline, ids, world.calendar);
  const window = (step: BlindDateStep, ids?: readonly string[]) => windows(ids).find(item => item.step === step);
  const date = (time: GameTime) => world.calendar.dateOf(time.day);
  function replay(carry?: (account: Account) => void) {
    const run = freshLife(INDEX + 1, undefined, market);
    run.account.cash = run.account.base = game.account.base;
    carry?.(run.account);
    run.stories.push(...earlier);
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const input of inputs) applyLifeInput(run, input, world, 0);
    return run;
  }
  return { at, date, game, inputs, problems, replay, window, windows, world };
}

describe('35세 소개팅 상대의 재회(가1)', () => {
  it('지안과 사귀는 판에는 그 나이에 재회가 오지 않는다', () => {
    const { windows } = scenario(MARKETS, [MET, ...JIAN]);
    expect(reunionSchedule35([MET, ...JIAN])).toBe('hidden');
    expect(windows()).toEqual([]);
  });

  it('지안과 사귀지 않는 판은 정해 둔 1~6주 안에 그대로 온다', () => {
    const { date, window } = scenario(MARKETS, [MET]);
    expect(date(window('reconnect')!.from) < '2032-03-01').toBe(true);
  });

  it('06-15에 지안과 교제를 정리한 판은 07-12(월) 아침 연락, 07-14 차, 07-15 아침, 07-17 산책, 07-19 「앞으로도 만날까요」(07-30까지)로 옮긴다', () => {
    const ended = [MET, ...JIAN, RUNNING_ENDED];
    const { date, window, world } = scenario(MARKETS, ended);
    expect(reunionSchedule35(ended)).toBe('moved');
    const reconnect = window('reconnect')!;
    expect([date(reconnect.from), reconnect.from.minute]).toEqual(['2032-07-12', TIME.preOpen]);
    const afterReconnect = [...ended, 'blind-date-reconnect-yes'];
    const reunion = window('reunion', afterReconnect)!;
    expect([date(reunion.from), reunion.from.minute]).toEqual(['2032-07-14', 18 * 60]);
    const afterReunion = [...afterReconnect, 'blind-date-reunion-yes'];
    expect(date(window('reunion-follow-up', afterReunion)!.from)).toBe('2032-07-15');
    const afterFollowUp = [...afterReunion, 'blind-date-reunion-follow-up-weekend'];
    expect(window('reunion-weekend', afterFollowUp)!.weekendDate).toBe('2032-07-17');
    const relationship = window('relationship', [...afterFollowUp, 'blind-date-reunion-weekend-walk'])!;
    expect([date(relationship.from), relationship.from.minute]).toEqual(['2032-07-19', TIME.preOpen]);
    // 07-30(금)까지 답하고, 그다음 거래일 아침에 닫힌다
    const lastOpen = relationship.until.day - 1;
    expect(world.calendar.dateOf(lastOpen)).toBe('2032-07-30');
    expect(daysSinceReceived(world.calendar, relationship.from.day, lastOpen)).toBe(LIFE_MEETING_TIMING.reunionAfterRunningEnd.replyDays);
    expect(relationship.until.minute).toBe(TIME.wakeMinute);
  });

  it('이 규칙 전에 지안과 사귀며 재회를 시작한 저장은 하던 일정대로 잇는다', () => {
    const begun = [MET, ...JIAN, 'blind-date-reconnect-walk'];
    const { date, window } = scenario(MARKETS, begun);
    expect(reunionSchedule35(begun)).toBe('planned');
    expect(date(window('reunion', begun)!.from) < '2032-03-01').toBe(true);
  });

  it('예전 판(life-v2)은 지안과 사귀어도 그대로 열린다', () => {
    const { windows } = scenario(lifeMarkets, [MET, ...JIAN]);
    expect(windows().some(item => item.step === 'reconnect')).toBe(true);
  });

  it('7월로 옮긴 연락과 차를 고르면 서버 재생도 같은 창에서 받는다', async () => {
    const ended = [MET, ...JIAN, RUNNING_ENDED];
    const { at, game, problems, replay, window } = scenario(MARKETS, ended);
    const reconnect = window('reconnect')!;
    at({ day: reconnect.from.day - 1, minute: TIME.afterClose });
    expect(blindDateCard(game, game.clock.game)).toBeUndefined();
    const morning = { day: reconnect.from.day, minute: TIME.preOpen + 5 };
    at(morning);
    expect(blindDateCard(game, morning)).toBe('reconnect');
    await game.persist!();
    await expect(chooseBlindDateCard(game, 'reconnect', true)).resolves.toBeDefined();
    const tea = { day: window('reunion', [...ended, 'blind-date-reconnect-yes'])!.from.day, minute: 18 * 60 + 5 };
    at(tea);
    expect(blindDateCard(game, tea)).toBe('reunion');
    await game.persist!();
    await expect(chooseBlindDateCard(game, 'reunion', true)).resolves.toBeDefined();
    expect(problems).not.toHaveBeenCalled();
    const server = replay();
    expect(server.stories).toEqual(expect.arrayContaining(['blind-date-reconnect-yes', 'blind-date-reunion-yes']));
    expect(server.stories).not.toContain('blind-date-reconnect-missed');
  });

  it('실제 시계의 소수 분에 06-15 「교제를 정리한다」를 골라도 저장되고, 서버도 같은 이별 시각을 적는다', async () => {
    // 재주행 long-partner 35세: 18:00.344에 고른 뒤 이별 시각의 분이 정수가 아니라 「기록을 저장하거나 읽을 수 없어요」가 떴다
    const { at, game, inputs, problems, replay, window, world } = scenario(MARKETS, [MET, ...JIAN]);
    // 29세부터 사귀던 표시는 계좌에 실려 온다(서버는 첫 입력에서 같은 값을 적는다)
    notePartner(game.account, world.calendar, true);
    const running = bundleWindows(AGE, game.account, game.life!.deadline, bundleFactIds(game.life!.facts), world.calendar)
      .find(item => item.step === 'running-reconnect')!;
    expect(world.calendar.dateOf(running.from.day)).toBe('2032-06-15');
    at({ day: running.from.day, minute: running.from.minute - 30 });
    await game.persist!();
    const picked = { day: running.from.day, minute: running.from.minute + 0.344 };
    at(picked);
    await expect(chooseBundleCard(game, 'running-reconnect', 'end')).resolves.toBeDefined();
    expect(problems).not.toHaveBeenCalled();
    expect(game.account.lifeCardLog?.partnerEnded).toEqual(picked);
    at({ day: running.from.day + 1, minute: TIME.afterClose + 0.5 });
    expect(await game.persist!()).toBe(true);
    expect(problems).not.toHaveBeenCalled();
    expect(inputs.some(input => input.kind === 'bundle' && input.step === 'running-reconnect')).toBe(true);
    const server = replay(account => notePartner(account, world.calendar, true));
    expect(server.stories).toContain(RUNNING_ENDED);
    expect(server.account.lifeCardLog?.partnerEnded).toEqual(picked);
    expect(window('reconnect', game.life!.facts.map(fact => fact.id))).toMatchObject({ from: { minute: TIME.preOpen } });
  });
});
