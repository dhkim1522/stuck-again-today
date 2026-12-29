// 이야기 7 「55세 희망퇴직」을 실제 게임 세션으로 고르고, 저장된 입력을 서버 재생에 넣어 같은 기록과 돈이 되는지 본다.
// 나이 전환 컷·엔딩·소개팅 상대 카드처럼 화면이 고르는 문장도 갈래별로 확인한다.
import { afterEach, describe, expect, it, vi } from 'vitest';
import billsArt from '../assets/events/lifeBills.jpg';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { MONEY } from '../data/money.ts';
import {
  RETIRE_OFFER_EXIT, RETIRE_OFFER_REBOUND, RETIRE_OFFER_SLUMP, RETIRE_OFFER_STAY_END, RETIRE_OFFER_STORY,
} from '../data/stories/earlyRetirement.ts';
import { LUNCH_BET_STORY, lunchClipFact } from '../data/stories/lunchBet.ts';
import { PASSBOOK_STORY } from '../data/stories/passbook.ts';
import { RETURNED_JIAN, RETURNED_STORY } from '../data/stories/returned.ts';
import { TIME } from '../data/time.ts';
import { walkDayArt } from './walkArt.ts';
import { blindDateWindows } from '../engine/blindDateWindows.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, isChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import { retireOfferRebound, retireOfferStayedToEnd } from '../engine/earlyRetirement.ts';
import { employmentMode, monthlySalary, paydaySalary } from '../engine/employment.ts';
import { conditionsFor } from '../engine/account/valuation.ts';
import { bundleFactIds, bundleWindows, type BundleChoice, type BundleStep } from '../engine/lifeStoryBundle.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { newGame, playState } = await import('./game.ts');
const { bundleCardDetails, chooseBundleCard } = await import('./lifeStoryBundle.ts');
const { blindDateCardDetails, chooseBlindDateCard } = await import('./blindDate.ts');
const { chapterInterludeShots } = await import('./chapterInterludeStory.ts');
const { lifeStoryEnding } = await import('./lifeStoryEnding.ts');
const { dailyAttention } = await import('./DailyAttention.tsx');
const { monthBudget } = await import('./budget.ts');
const { won } = await import('./format.ts');
const { lastWorkdayConditions, leavingOnRetireOffer, morningAfterRetireOffer, scenePlace, upcomingSalary } = await import('./earlyRetirement.ts');
const { phoneArtAt, phoneArtScene } = await import('./phoneArt.ts');
const { INTERLUDE_ART } = await import('../data/chapterInterludeClips.ts');

// 서버 재생 모듈은 워커 전용 타입(http.ts)을 끌어와 화면 쪽 tsc에 넣을 수 없다. 쓰는 두 함수만 좁은 모양으로 받는다.
interface ServerRun { account: Account; stories: string[] }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous: undefined, market: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());

/** 가을 형편이 원하는 쪽인 첫 시드 */
function seedFor(rebound: boolean): string {
  for (let n = 0; n < 64; n++) {
    const seed = n.toString(16).padStart(32, '0');
    if (retireOfferRebound({ lifeMarketSeed: `life-v3:${seed}:3` }) === rebound) return seed;
  }
  throw new Error('seed');
}
const REBOUND = seedFor(true);
const SLUMP = seedFor(false);
const AGE = 55 as const;
const INDEX = LIFE_AGES.indexOf(AGE);

function fact(id: string, storyId: string, age: (typeof LIFE_AGES)[number], date: string, text = id): LifeFact {
  return { id, storyId, kind: 'choice', age, date, chapter: LIFE_AGES.indexOf(age) + 1, text };
}

function scenario(seed: string, facts: readonly LifeFact[] = []) {
  vi.spyOn(Date, 'now').mockReturnValue(100_000);
  const markets = seededLifeMarketsV3(seed);
  const market = markets[INDEX]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('검수', market.entryDate, world);
  const cash = game.account.cash;
  const history = LIFE_AGES.slice(0, INDEX).map((previousAge, previousIndex) => ({
    chapter: previousIndex + 1, age: previousAge, market: markets[previousIndex]!, target: 0,
    date: markets[previousIndex]!.entryDate, startCash: cash, choice: { id: 'continue', cost: 0 },
    quote: { at: { day: 5, minute: TIME.afterClose }, target: 0, cashBefore: cash, cashAfter: cash,
      sales: [], proceeds: 0, repaid: 0, realized: 0 },
  }));
  const initial = { ...createChapterProgress('retire-test', { age: AGE, target: 0, market }, game.account),
    chapter: INDEX + 1, revision: 3 * INDEX, history, facts: [...facts] };
  expect(isChapterProgress(initial)).toBe(true);
  const writes: { progress: ChapterProgress; input?: LifeInput }[] = [];
  const write = async (_: unknown, progress: ChapterProgress, _finishing?: boolean, input?: LifeInput) => {
    writes.push({ progress: structuredClone(progress), input: input && structuredClone(input) });
    return { ok: true, progress } as const;
  };
  const problems = vi.fn();
  playingSession(game, initial, problems, write);
  const year = market.entryDate.slice(0, 4);
  const time = (date: string, minute: number = TIME.wakeMinute): GameTime => ({ day: world.calendar.indexOf(`${year}-${date}`), minute });
  function at(t: GameTime) {
    if (game.account.at.day < t.day) {
      game.account.at = { day: t.day, minute: TIME.wakeMinute - 1 };
      game.account.livingPaidThrough = world.calendar.epochDayOf(t.day) - 1;
    }
    sync(game.account, world, t);
    game.clock = { ...game.clock, real: Date.now(), game: t };
  }
  const ids = () => bundleFactIds(game.life!.facts);
  function window(step: BundleStep) {
    return bundleWindows(AGE, game.account, game.life!.deadline, ids(), world.calendar, undefined, game.clock.game)
      .find(window => window.step === step);
  }
  async function choose(step: BundleStep, choice: BundleChoice) {
    const open = window(step);
    expect(open, step).toBeDefined();
    at(open!.from);
    expect(bundleCardDetails(game, open!.from).some(card => card.id === step), step).toBe(true);
    const result = await chooseBundleCard(game, step, choice);
    expect(result, step).toBeDefined();
    expect(problems, step).not.toHaveBeenCalled();
  }
  function reopen() {
    const saved = writes.at(-1)!.progress as ChapterProgress & { play: ReturnType<typeof playState> };
    return playingSession({ ...structuredClone(saved.play), account: structuredClone(saved.account), world }, saved, vi.fn(), write).game;
  }
  function replay() {
    const run = freshLife(INDEX + 1, undefined, market);
    run.account.cash = run.account.base = game.account.base;
    run.stories = bundleFactIds(facts);
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const { input } of writes) if (input) applyLifeInput(run, input, world, 0);
    applyLifeInput(run, { kind: 'speed', at: game.clock.game, speed: 2 }, world, 0);
    return run;
  }
  return { at, choose, game, ids, reopen, replay, time, window, world, year };
}

const story = (ids: readonly string[]) => ids.filter(id => id.startsWith('retire-offer'));
/** 이 이야기가 움직인 돈. 시험 세션과 서버의 월급 설정이 달라 금액은 월급에 대한 배수로 본다. */
const storyMoney = (account: Account) => account.ledger
  .filter(entry => entry.kind === 'severance' || entry.kind === 'bonus')
  .map(entry => [entry.kind, entry.day, entry.amount]);

describe('세션과 서버 재생', () => {
  it('나감: 신청서를 내고 4월 30일에 나간 판은 서버도 같은 기록과 위로금을 남긴다', async () => {
    const run = scenario(REBOUND);
    await run.choose('retire-offer-rumor', 'seen');
    await run.choose('retire-offer-notice', 'seen');
    await run.choose('retire-offer-meeting', 'take');
    // 신청 확인 창의 금액은 그 판의 월급 여덟 달 치다
    const decide = run.window('retire-offer-decide')!;
    run.at(decide.from);
    const card = bundleCardDetails(run.game, decide.from).find(item => item.id === 'retire-offer-decide')!;
    const apply = card.actions.find(action => action.choice === 'apply')!;
    expect(apply.confirm?.text).toContain(`${(MONEY.salary * 8 / 10_000).toLocaleString('en-US')}만\u00a0원`);
    expect(card.text + apply.confirm?.text).not.toMatch(/만 원/);
    expect(apply.confirm?.text).not.toContain('{위로금}');
    await run.choose('retire-offer-decide', 'apply');
    // 다가오는 돈: 신청한 판은 4월 30일 위로금이 월급처럼 미리 보인다
    run.at({ day: run.time('04-30').day - 2, minute: 9 * 60 });
    const salary = run.game.account.employment ? monthlySalary(run.game.account) : MONEY.salary;
    expect(dailyAttention(run.game, run.game.clock.game, []).bills.filter(bill => bill.title === '희망퇴직 위로금'))
      .toEqual([{ date: `${run.year}-04-30`, minute: 17 * 60 + 30, title: '희망퇴직 위로금', amount: `${won(salary * 8)}원` }]);
    // 예정 월급: 나간 뒤의 5월 월급날은 세지 않는다. 실제 지급 규칙(paydaySalary)은 그대로다.
    const may = [...Array(8).keys()].map(n => run.time(`05-${String(n + 20).padStart(2, '0')}`).day)
      .find(day => day >= 0 && paydaySalary(run.game.account, run.world.calendar, day) > 0)!;
    expect(run.world.calendar.dateOf(may)).toBe(`${run.year}-05-24`);
    expect(upcomingSalary(run.game.account, run.world.calendar, may)).toBe(0);
    expect(upcomingSalary(run.game.account, run.world.calendar, run.time('04-25').day)).toBe(salary);
    const reopened = run.reopen();
    expect(bundleFactIds(reopened.life!.facts)).toContain('retire-offer-decide:apply');
    // 마지막 출근 카드는 퇴사가 발효된 17:30부터 보인다
    run.at(run.time('04-30', 17 * 60 + 30));
    await run.choose('retire-offer-last-day', 'seen');
    expect(employmentMode(run.game.account)).toBe('unemployed');
    expect(run.game.account.ledger.filter(entry => entry.kind === 'severance')).toHaveLength(1);
    // 나간 날 화면은 평소 퇴근 시간표를 따르고, 「출근 알람 없이」 아침은 다음 날 맞는다.
    expect(leavingOnRetireOffer(run.game.account, run.time('04-30', 17 * 60 + 34))).toBe(true);
    expect(leavingOnRetireOffer(run.game.account, run.time('04-30', 18 * 60 + 30))).toBe(true);
    expect(leavingOnRetireOffer(run.game.account, run.time('04-30', 19 * 60))).toBe(false);
    expect(leavingOnRetireOffer(run.game.account, run.time('05-01', 17 * 60))).toBe(false);
    // 무직이 된 계좌도 그날 퇴근 전에는 회사, 18시부터 퇴근길이다
    const evening = (minute: number) => {
      const at = run.time('04-30', minute);
      return lastWorkdayConditions(conditionsFor(run.game.account, run.world, at), at.minute).place;
    };
    expect(conditionsFor(run.game.account, run.world, run.time('04-30', 17 * 60 + 34)).place).toBe('home');
    expect([evening(17 * 60 + 34), evening(18 * 60 + 30)]).toEqual(['office', 'commuteHome']);
    // 카드 그림(휴대폰·고지서·명세서)도 장면과 같은 장소 판정을 쓴다. 다음 날부터는 집이다
    const place = (date: string, minute: number) => scenePlace(run.game.account, run.time(date, minute));
    expect([place('04-30', 17 * 60 + 34), place('04-30', 18 * 60 + 30), place('04-30', 19 * 60), place('05-01', 10 * 60)])
      .toEqual(['office', 'commuteHome', 'home', 'home']);
    expect(phoneArtScene(phoneArtAt(billsArt, place('04-30', 17 * 60 + 34), 17 * 60 + 34, 'spring'))).toBe('lifeSheetsOffice');
    const exitChange = run.game.account.employment!.history.at(-1)!;
    expect(exitChange.retireOffer).toBe(true);
    expect(morningAfterRetireOffer(exitChange)).toBe(run.time('05-01').day);
    // 이번 달 살림의 들어온 돈에 위로금이 한 줄로 들어간다
    const april = monthBudget(run.game.account, run.world.calendar, run.game.clock.game);
    expect(april.severance).toEqual({ amount: salary * 8, date: `${run.year}-04-30` });
    expect(april.bonus).toEqual({ amount: 0 });
    expect(dailyAttention(run.game, run.game.clock.game, []).bills.filter(bill => bill.title === '희망퇴직 위로금'))
      .toEqual([{ date: `${run.year}-04-30`, minute: 17 * 60 + 30, title: '희망퇴직 위로금', amount: `${won(salary * 8)}원` }]);
    expect(run.game.life!.facts.find(item => item.id === 'retire-offer-last-day:seen')?.text)
      .toBe('위로금 2,000만 원을 받고 회사를 나왔다.');
    await run.choose('retire-offer-after', 'seen');
    const ids = story(run.ids());
    expect(ids).toEqual(['retire-offer-rumor:seen', 'retire-offer-notice:seen', 'retire-offer-meeting:take',
      'retire-offer-decide:apply', RETIRE_OFFER_EXIT, 'retire-offer-last-day:seen', RETIRE_OFFER_REBOUND, 'retire-offer-after:seen']);
    expect(retireOfferStayedToEnd(run.game.account, run.world.calendar, run.ids())).toBe(false);
    const server = run.replay();
    expect(story(server.stories)).toEqual(ids);
    expect(employmentMode(server.account)).toBe('unemployed');
    expect(storyMoney(server.account).map(([kind, day]) => [kind, day]))
      .toEqual(storyMoney(run.game.account).map(([kind, day]) => [kind, day]));
  });

  it('남음·회복: 신청서를 서랍에 넣은 판은 10월 상여까지 서버와 같다', async () => {
    const run = scenario(REBOUND);
    await run.choose('retire-offer-rumor', 'seen');
    await run.choose('retire-offer-notice', 'seen');
    await run.choose('retire-offer-meeting', 'take');
    await run.choose('retire-offer-decide', 'drawer');
    run.at({ day: run.time('04-30').day - 2, minute: 9 * 60 });
    expect(dailyAttention(run.game, run.game.clock.game, []).bills.map(bill => bill.title)).not.toContain('희망퇴직 위로금');
    // 남은 판의 5월 월급은 예정 월급에 그대로 든다
    const may = run.time('05-24').day;
    expect(upcomingSalary(run.game.account, run.world.calendar, may)).toBe(paydaySalary(run.game.account, run.world.calendar, may));
    expect(upcomingSalary(run.game.account, run.world.calendar, may)).toBeGreaterThan(0);
    expect(leavingOnRetireOffer(run.game.account, run.time('04-30', 17 * 60 + 34))).toBe(false);
    await run.choose('retire-offer-after', 'seen');
    // 10월 월급날 닷새 전부터 상여가 다가오는 돈에 보인다
    const payday = [...Array(10).keys()].map(n => run.time(`10-${String(n + 20).padStart(2, '0')}`).day)
      .find(day => day >= 0 && paydaySalary(run.game.account, run.world.calendar, day) > 0)!;
    run.at({ day: payday - 3, minute: 9 * 60 });
    const bonus = dailyAttention(run.game, run.game.clock.game, []).bills.filter(bill => bill.title === '특별 상여');
    expect(bonus).toEqual([{ date: run.world.calendar.dateOf(payday), minute: MONEY.morningMinute, title: '특별 상여',
      amount: `${won(monthlySalary(run.game.account) * 4)}원` }]);
    run.at(run.time('10-25', TIME.afterClose));
    expect(monthBudget(run.game.account, run.world.calendar, run.game.clock.game).bonus.amount)
      .toBe(monthlySalary(run.game.account) * 4);
    const ids = story(run.ids());
    expect(ids).toEqual(['retire-offer-rumor:seen', 'retire-offer-notice:seen', 'retire-offer-meeting:take',
      'retire-offer-decide:drawer', RETIRE_OFFER_REBOUND, 'retire-offer-after:seen']);
    expect(storyMoney(run.game.account).map(([kind]) => kind)).toEqual(['bonus']);
    const server = run.replay();
    expect(story(server.stories)).toEqual(ids);
    expect(employmentMode(server.account)).toBe('employed');
    expect(storyMoney(server.account).map(([kind, day]) => [kind, day]))
      .toEqual(storyMoney(run.game.account).map(([kind, day]) => [kind, day]));
    expect(retireOfferStayedToEnd(run.game.account, run.world.calendar, run.ids())).toBe(true);
  });

  it('남음·기욺: 면담에서 두고 나온 판은 2차 공고를 보고 상여 없이 서버와 같다', async () => {
    const run = scenario(SLUMP);
    await run.choose('retire-offer-rumor', 'seen');
    await run.choose('retire-offer-notice', 'seen');
    await run.choose('retire-offer-meeting', 'leave');
    expect(run.window('retire-offer-decide')).toBeUndefined();
    const after = run.window('retire-offer-after')!;
    run.at(after.from);
    expect(bundleCardDetails(run.game, after.from).find(item => item.id === 'retire-offer-after')?.title).toBe('2차 공고');
    await run.choose('retire-offer-after', 'seen');
    run.at(run.time('10-25', TIME.afterClose));
    const ids = story(run.ids());
    expect(ids).toEqual(['retire-offer-rumor:seen', 'retire-offer-notice:seen', 'retire-offer-meeting:leave',
      RETIRE_OFFER_SLUMP, 'retire-offer-after:seen']);
    expect(storyMoney(run.game.account)).toEqual([]);
    expect(story(run.replay().stories)).toEqual(ids);
  });
});

describe('마감 날에 처음 여는 신청서', () => {
  // 창은 03-19 21:00부터 다음 거래일 18:00까지다. 전날 밤에 못 본 판이 마감 날 아침에 카드를 연다.
  it('전날 밤에는 「마감 전날 밤」, 자정을 넘기면(열어 둔 채·다음 날 아침·새로고침 뒤) 「마감 날」 글과 휴대폰 그림이며 기록은 같다', async () => {
    const run = scenario(REBOUND);
    await run.choose('retire-offer-rumor', 'seen');
    await run.choose('retire-offer-notice', 'seen');
    await run.choose('retire-offer-meeting', 'take');
    const decide = run.window('retire-offer-decide')!;
    expect(run.world.calendar.dateOf(decide.from.day)).toBe(`${run.year}-03-19`);
    const card = (game: typeof run.game, t: GameTime) => bundleCardDetails(game, t).find(item => item.id === 'retire-offer-decide')!;
    for (const t of [decide.from, { day: decide.from.day, minute: 23 * 60 + 59 }]) {
      run.at(t);
      expect(card(run.game, t)).toMatchObject({ title: '마감 전날 밤' });
      expect(card(run.game, t).text).toMatch(/마감은 내일 여섯 시다\.$/);
      expect(card(run.game, t).art).toContain('retireOfferNight');
    }
    // 열어 둔 채 자정을 넘긴 03-20 00:30. 거래일은 같지만 날짜는 마감 날이다
    const midnight = { day: decide.from.day, minute: 24 * 60 + 30 };
    run.at(midnight);
    expect(card(run.game, midnight)).toMatchObject({ title: '마감 날' });
    expect(card(run.game, midnight).text).toMatch(/마감은 오늘 여섯 시다\.$/);
    // 마감 날 07:36 출근길
    const morning = { day: decide.from.day + 1, minute: 7 * 60 + 36 };
    expect(run.world.calendar.dateOf(morning.day)).toBe(`${run.year}-03-20`);
    run.at(morning);
    for (const game of [run.game, run.reopen()]) {
      const seen = card(game, morning);
      expect(seen.title).toBe('마감 날');
      expect(seen.text).toMatch(/^신청서는 아직 빈칸이다\. .*마감은 오늘 여섯 시다\.$/);
      expect(seen.text).not.toMatch(/내일|밤|\{위로금\}/);
      expect(seen.art).toContain('lifeMessages');
      expect(seen.actions.map(action => action.label)).toEqual(['신청한다', '서랍에 넣는다']);
    }
    expect(await chooseBundleCard(run.game, 'retire-offer-decide', 'drawer')).toBeDefined();
    expect(run.game.life!.facts.find(item => item.id === 'retire-offer-decide:drawer')?.text)
      .toBe('희망퇴직 신청서를 서랍에 넣고 회사에 남기로 했다.');
    run.at(run.time('03-21', TIME.afterClose));
    expect(story(run.replay().stories)).toEqual(story(run.ids()));
  });
});

describe('소개팅 상대 카드', () => {
  const dating = [fact('blind-date-weekend-yes', 'blind-date', 45, '2042-01-24'), fact('blind-date-relationship-dating', 'blind-date', 45, '2042-01-31')];
  async function exited() {
    const run = scenario(REBOUND, dating);
    await run.choose('retire-offer-rumor', 'seen');
    await run.choose('retire-offer-notice', 'seen');
    await run.choose('retire-offer-meeting', 'take');
    await run.choose('retire-offer-decide', 'apply');
    // 마지막 출근 카드는 퇴사가 발효된 17:30부터 보인다
    run.at(run.time('04-30', 17 * 60 + 30));
    await run.choose('retire-offer-last-day', 'seen');
    const windows = () => blindDateWindows(AGE, run.game.account.startDay, run.game.life!.deadline, run.ids(), run.world.calendar, run.game.account);
    return { ...run, windows };
  }
  const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

  it('나간 판은 마지막 출근 다음 날 아침에 나간 판의 문장으로 뜬다', async () => {
    const run = await exited();
    const morning = run.time('05-01', MONEY.morningMinute);
    const retirement = run.windows().find(window => window.step === 'retirement')!;
    expect(retirement).toMatchObject({ exited: true, from: morning, until: run.time('05-03', TIME.regularOpen) });
    expect(retirement.missed).toBe('출근이 없어진 뒤 새로운 일정을 잡지 않았다.');
    expect(run.windows().find(window => window.step === 'retirement-walk')).toBeUndefined();
    run.at(morning);
    const card = blindDateCardDetails(run.game, morning);
    expect(card?.title).toBe('출근 없는 아침');
    expect(card?.text).toContain('4월 30일이 마지막 출근이었다.');
    expect(card?.actions.map(action => action.fact)).toEqual(
      ['금요일 오전에 함께 산책하기로 했다.', '퇴직 소식을 전하고 짧게 안부를 주고받았다.', '출근 없는 아침은 혼자 보내기로 했다.']);
  });

  // 「금요일 오전에」는 카드가 열린 사흘 중 어느 날 골라도 그 산책 날(05-03 금)을 가리킨다.
  it.each(['05-01', '05-02', '05-03'])('%s에 산책을 제안하면 산책은 05-03 금요일 오전이다', async date => {
    const run = await exited();
    const at = run.time(date, MONEY.morningMinute);
    run.at(at);
    expect(blindDateCardDetails(run.game, at)?.id).toBe('retirement');
    expect(await chooseBlindDateCard(run.game, 'retirement', 'walk')).toBeDefined();
    expect(run.game.life!.facts.find(item => item.id.startsWith('blind-date-retirement'))?.text).toBe('금요일 오전에 함께 산책하기로 했다.');
    const walk = run.windows().find(window => window.step === 'retirement-walk')!;
    const walkDate = run.world.calendar.dateOf(walk.from.day);
    expect(walkDate).toBe(`${run.year}-05-03`);
    expect(weekday(walkDate)).toBe(5);
    expect(walk.from.minute).toBe(TIME.regularOpen);
  });

  // 새 판에서 회사에 다니는 판은 저녁 19시에 걷지만(#50) 나간 판은 그대로 금요일 오전이고 원래 글과 낮 그림이다
  it('나간 판의 산책 카드는 05-03 9시의 원래 글과 낮 그림이다', async () => {
    const run = await exited();
    const at = run.time('05-01', MONEY.morningMinute);
    run.at(at);
    expect(await chooseBlindDateCard(run.game, 'retirement', 'walk')).toBeDefined();
    const walk = run.windows().find(window => window.step === 'retirement-walk')!;
    expect(walk).toMatchObject({ exited: true, from: run.time('05-03', TIME.regularOpen) });
    expect(walk.evening).toBeUndefined();
    run.at(walk.from);
    const card = blindDateCardDetails(run.game, walk.from)!;
    expect(card.id).toBe('retirement-walk');
    expect(card.text).toBe('같이 걷기로 한 날이다. 익숙한 길을 평일 오전에 함께 걸어 본다.');
    expect(card.art).toBe(walkDayArt);
    expect(await chooseBlindDateCard(run.game, 'retirement-walk', 'walk')).toBeDefined();
    expect(run.game.life!.facts.find(item => item.id === 'blind-date-retirement-walk-walk')?.text).toBe('회사를 나온 뒤 함께 동네를 걸었다.');
  });
});

describe('나이 전환 컷과 엔딩', () => {
  const at55 = (ids: readonly string[], extra: readonly LifeFact[] = []) => [
    ...ids.map((id, index) => fact(id, RETIRE_OFFER_STORY, 55, `2052-0${3 + Math.min(index, 6)}-0${1 + index % 8}`)),
    ...extra,
  ];
  const texts = (facts: readonly LifeFact[]) => chapterInterludeShots(55, facts).map(shot => shot.text);
  const exit = ['retire-offer-meeting:take', 'retire-offer-decide:apply', 'retire-offer-last-day:seen', RETIRE_OFFER_EXIT];

  it('나간 판은 회복·기욺에 따라 컷이 갈리고 직장 기록 컷을 대신한다', () => {
    const history = fact('employment-change:55', 'employment-history', 55, '2052-04-30', '무직이 되었다.');
    expect(texts(at55([...exit, RETIRE_OFFER_REBOUND, 'retire-offer-after:seen'], [history])))
      .toContain('쉰다섯 봄에 여덟 달 치를 받고 나왔다. 가을에 회사는 살아났다.');
    expect(texts(at55([...exit, RETIRE_OFFER_SLUMP, 'retire-offer-after:seen'], [history])))
      .toContain('쉰다섯 봄에 여덟 달 치를 받고 나왔다. 가을 공고는 두 달 치였다.');
    expect(texts(at55([...exit, RETIRE_OFFER_SLUMP], [history]))).toContain('쉰다섯 봄에 여덟 달 치를 받고 회사를 나왔다.');
    expect(texts(at55([...exit, RETIRE_OFFER_SLUMP], [history]))).not.toContain('무직이 되었다.');
  });

  it('나간 판의 두 번째 컷은 67세 아침과 다른 노을 지는 창가와 그 문장이다', () => {
    // 일대기가 남기는 퇴사 기록(lifeStoryEnding.ts의 employment-start:)이 있으면 둘째 컷은 집에서 맞는 아침이다.
    const history = fact('employment-start:unemployed:2052-04-30', 'employment-history', 55, '2052-04-30', '희망퇴직했다.');
    const shots = chapterInterludeShots(55, at55([...exit, RETIRE_OFFER_SLUMP], [history]));
    expect(shots.map(shot => shot.still)).toEqual([INTERLUDE_ART.retire.still, INTERLUDE_ART.windowSeat.still, INTERLUDE_ART.retire.still]);
    expect(shots[1]!.text).toBe('저녁이면 창가에 앉아 불이 켜지는 집들을 보았다.');
    // 이야기 없이 55세를 무직으로 보낸 판도 같은 그림이 두 번 이어지지 않는다. 35세의 같은 컷은 그대로다.
    const idle = (age: 35 | 55) => {
      const date = `${age === 35 ? 2032 : 2052}-01-02`;
      return [fact(`employment-start:unemployed:${date}`, 'employment-history', age, date)];
    };
    expect(chapterInterludeShots(55, idle(55))[1]).toMatchObject({ still: INTERLUDE_ART.windowSeat.still,
      text: '저녁이면 창가에 앉아 불이 켜지는 집들을 보았다.' });
    expect(chapterInterludeShots(35, idle(35))[1]).toMatchObject({ still: INTERLUDE_ART.retire.still,
      text: '아침 볕이 창가에서 방 안으로 조금씩 옮겨 왔다.' });
  });

  it('67세 아침 바로 앞의 집 정리 컷은 그림만 노을 지는 창가로 바꾼다', () => {
    const tidy = '은퇴 뒤 아침을 떠올리며 집 안의 자리를 정돈했다.';
    const lease = fact('lease-retirement:tidy', 'home-lease', 55, '2052-10-22', tidy);
    const history = fact('employment-start:unemployed:2052-04-30', 'employment-history', 55, '2052-04-30', '희망퇴직했다.');
    for (const facts of [at55([...exit, RETIRE_OFFER_SLUMP], [lease]), [history, lease],
      at55(['retire-offer-meeting:missed', RETIRE_OFFER_SLUMP, RETIRE_OFFER_STAY_END], [lease])]) {
      const shots = chapterInterludeShots(55, facts);
      expect(shots[1], shots.map(shot => shot.text).join(' / ')).toMatchObject({ text: tidy, still: INTERLUDE_ART.windowSeat.still });
      expect(shots[2]!.still).toBe(INTERLUDE_ART.retire.still);
    }
    // 첫 컷의 집 정리는 아침 창가 그대로다
    const first = chapterInterludeShots(55, [lease]);
    expect(first[0]).toMatchObject({ text: tidy, still: INTERLUDE_ART.retire.still });
    expect(first[1]!.still).not.toBe(INTERLUDE_ART.retire.still);
  });

  it('끝까지 남은 판만 남은 판의 컷을 쓴다', () => {
    const drawer = ['retire-offer-meeting:take', 'retire-offer-decide:drawer', RETIRE_OFFER_REBOUND, 'retire-offer-after:seen'];
    expect(texts(at55([...drawer, RETIRE_OFFER_STAY_END]))).toContain('희망퇴직 신청서를 서랍에 넣었다. 가을에 넉 달 치 상여가 나왔다.');
    expect(texts(at55(drawer)).some(text => text.startsWith('희망퇴직'))).toBe(false);
    expect(texts(at55(['retire-offer-meeting:missed', RETIRE_OFFER_SLUMP, RETIRE_OFFER_STAY_END])))
      .toContain('희망퇴직 면담에 가지 않았다. 정년까지 다녔다.');
  });

  it('67세 우편을 확인한 판의 엔딩은 처지와 형편으로 갈린다', () => {
    const later = fact('retire-offer-later:seen', RETIRE_OFFER_STORY, 67, '2064-04-08');
    const ending = (ids: readonly string[]) => lifeStoryEnding([...at55(ids), later]);
    expect(ending([...exit, RETIRE_OFFER_SLUMP])).toContain('여덟 달 치를 받고 먼저 나온 회사는 그 뒤로도 사람을 줄였다.');
    expect(ending([...exit, RETIRE_OFFER_REBOUND])).toContain('여덟 달 치를 받고 나온 회사는 그 뒤로 잘됐다.');
    expect(ending(['retire-offer-meeting:take', 'retire-offer-decide:drawer', RETIRE_OFFER_REBOUND]))
      .toContain('희망퇴직을 마다하고 정년까지 다녔다. 회사는 아직 나를 ‘님’이라 부른다.');
    expect(lifeStoryEnding(at55([...exit, RETIRE_OFFER_SLUMP])) ?? '').not.toContain('여덟 달 치');
  });

  // 대본 0편 9절: 같은 영역의 컷은 우선순위가 높은 것 하나, 엔딩은 서랍 맨 아래 칸(5) → 그 회사의 소식(7) → 돌아온 사람(3)
  it('다른 이야기와 함께 있으면 대본 0편의 우선순위로 컷과 엔딩을 고른다', () => {
    // 컷 두 장은 다른 영역에서 고른다. 점심 내기(work 10)는 희망퇴직(work 39·24)에 밀리고 집 정리(home 24)가 함께 나온다.
    const lunch = fact(lunchClipFact(55, 'treated'), LUNCH_BET_STORY, 55, '2052-12-31');
    const lease = fact('lease-retirement:tidy', 'home-lease', 55, '2052-10-22');
    const lunchText = '점심마다 커피를 걸었다. 그해에는 내가 더 자주 얻어 마셨다.';
    expect(texts([lunch])).toContain(lunchText);
    const exitShots = texts(at55([...exit, RETIRE_OFFER_SLUMP], [lunch, lease]));
    expect(exitShots[0]).toBe('쉰다섯 봄에 여덟 달 치를 받고 회사를 나왔다.');
    expect(exitShots).not.toContain(lunchText);
    expect(exitShots).toHaveLength(3);
    const stayShots = texts(at55(['retire-offer-meeting:missed', RETIRE_OFFER_SLUMP, RETIRE_OFFER_STAY_END], [lunch, lease]));
    expect(stayShots).toContain('희망퇴직 면담에 가지 않았다. 정년까지 다녔다.');
    expect(stayShots).not.toContain(lunchText);

    const later = fact('retire-offer-later:seen', RETIRE_OFFER_STORY, 67, '2064-04-08');
    const passbook = [fact('passbook-drawer:seen', PASSBOOK_STORY, 67, '2064-03-10')];
    const returned = [fact(`${RETURNED_JIAN}take`, RETURNED_STORY, 35, '2032-03-02'),
      fact('returned-rain-ex:let', RETURNED_STORY, 35, '2032-06-02')];
    const retireEnding = '여덟 달 치를 받고 먼저 나온 회사는 그 뒤로도 사람을 줄였다.';
    expect(lifeStoryEnding(returned)).toBe('비가 오면 그 우산을 쓴다. 살 하나가 휘었지만 아직 잘 펴진다.');
    expect(lifeStoryEnding([...returned, ...at55([...exit, RETIRE_OFFER_SLUMP]), later])).toBe(retireEnding);
    expect(lifeStoryEnding([...returned, ...at55([...exit, RETIRE_OFFER_SLUMP]), later, ...passbook]))
      .toBe('아버지가 왜 그 두 주를 한 번도 팔지 않았는지는 끝내 듣지 못했다.');
  });
});
