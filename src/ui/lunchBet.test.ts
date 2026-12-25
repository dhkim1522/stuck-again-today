// 이야기 1 「점심 내기」의 화면 카드와 서버 재생. 대본 docs/game-2.0/revamp/stories/1-lunch-bet.md
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FIRST_EMPLOYER } from '../data/employment.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { STORY_CLIPS, STORY_HIDDEN_TEXT } from '../data/stories/index.ts';
import { LUNCH_BET_CARD, LUNCH_BET_COPY, LUNCH_BET_RULES, lunchClipFact, lunchSummaryFact } from '../data/stories/lunchBet.ts';
import { TIME } from '../data/time.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, isChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import { isLunchScheduled, lunchBetOn, lunchClose, type LunchBet } from '../engine/lunchBet.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { newGame } = await import('./game.ts');
const { chooseLifeStoryCard, lifeStoryCardCandidates } = await import('./lifeStoryCards.ts');
const { lunchChapterFacts, lunchLines, lunchOfferText, lunchResultCopy } = await import('./lunchBet.ts');
const { quote, stockOf } = await import('./market.ts');
const { chapterInterludeShots } = await import('./chapterInterludeStory.ts');
type Game = import('./game.ts').Game;

// 서버 재생 모듈은 워커 전용 타입을 끌어와 화면 쪽 tsc에 넣을 수 없다. 쓰는 두 함수만 좁은 모양으로 받는다.
interface ServerRun { account: Account; stories: string[]; clock: GameTime }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous: undefined, market: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());

const SEED = '0123456789abcdef0123456789abcdef';
const markets = seededLifeMarketsV3(SEED);
type Age = 29 | 35 | 45 | 55;

function scenario(age: Age) {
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
  const initial = { ...createChapterProgress('lunch-test', { age, target: 0, market }, game.account),
    chapter: index + 1, revision: 3 * index, history, facts: [] };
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
  const days = () => {
    const out: number[] = [];
    for (let day = game.account.startDay; day <= game.life!.deadline.day; day++) {
      if (isLunchScheduled(game.account, world, day)) out.push(day);
    }
    return out;
  };
  const card = (time: GameTime) => lifeStoryCardCandidates(game, time).find(details => details.id.startsWith('lunch-bet-'));
  async function choose(choice: Parameters<typeof chooseLifeStoryCard>[2]) {
    const open = card(game.clock.game);
    expect(open, String(choice)).toBeDefined();
    const result = await chooseLifeStoryCard(game, open!.id, choice);
    expect(problems).not.toHaveBeenCalled();
    return result;
  }
  function replay() {
    const run = freshLife(index + 1, undefined, market);
    run.account.cash = run.account.base = game.account.base;
    // 시험 세션은 첫 장의 첫 주 카드를 켜지 않고 시작한다. 서버 쪽도 같은 계좌로 맞춘다.
    run.account.firstDayDinner = game.account.firstDayDinner;
    run.account.firstWeekStories = game.account.firstWeekStories;
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const { input } of writes) if (input) applyLifeInput(run, input, world, 0);
    applyLifeInput(run, { kind: 'speed', at: game.clock.game, speed: 2 }, world, 0);
    return run;
  }
  return { at, card, choose, days, game, replay, world, writes };
}

const lunchFlows = (ledger: readonly { kind: string; card?: string; amount: number; day: number }[]) =>
  ledger.filter(entry => entry.card === LUNCH_BET_CARD).map(entry => [entry.day, entry.amount]);

describe('카드', () => {
  it('29세 첫 회: 12:10에 멈춰 제안이 뜨고, 두 종목 중 하나를 고르면 두 시 순위와 20:00 결과가 이어진다', async () => {
    const run = scenario(29);
    const day = run.days()[0]!;
    expect(run.world.calendar.dateOf(day)).toBe('2026-01-22');
    run.at({ day, minute: TIME.wakeMinute });
    expect(run.card({ day, minute: TIME.wakeMinute })).toBeUndefined();

    const toNoon = await run.game.commands!.dailyStop(day);
    expect(toNoon?.stop).toMatchObject({ at: { day, minute: LUNCH_BET_RULES.offerMinute }, kind: 'story', id: 'lunch-bet-offer' });
    const offer = run.card(run.game.clock.game)!;
    expect(offer).toMatchObject({ id: 'lunch-bet-offer', title: LUNCH_BET_COPY.offer.title, text: LUNCH_BET_COPY.offer.first[0] });
    expect(offer.actions.map(a => a.label)).toEqual([LUNCH_BET_COPY.offer.join, LUNCH_BET_COPY.offer.pass]);
    expect(await run.choose('lunch-join')).toMatchObject({ minutes: 0, cash: 0 });

    const pick = run.card(run.game.clock.game)!;
    // 명령은 계좌 사본에 적용한 뒤 바꿔 끼우므로 기록은 매번 다시 읽는다.
    const bet = () => lunchBetOn(run.game.account, day)!;
    expect(pick).toMatchObject({ id: 'lunch-bet-pick', title: LUNCH_BET_COPY.pick.title, text: LUNCH_BET_COPY.pick.text('동기') });
    expect(pick.actions.map(a => a.label)).toEqual(bet().options!.map(id => stockOf(id).name));
    expect(pick.details).toHaveLength(2);
    const picked = await run.choose('lunch-pick-0');
    const { me, up, down } = bet().pick!;
    expect(picked?.after).toBe(LUNCH_BET_COPY.pick.result(stockOf(me).name, stockOf(up).name, '동기', stockOf(down).name));
    expect(run.card(run.game.clock.game)).toBeUndefined();

    const toTwo = await run.game.commands!.dailyStop(day);
    expect(toTwo?.stop).toMatchObject({ at: { day, minute: LUNCH_BET_RULES.midMinute }, id: 'lunch-bet-mid' });
    const mid = run.card(run.game.clock.game)!;
    expect(mid).toMatchObject({ id: 'lunch-bet-mid', title: LUNCH_BET_COPY.mid.title });
    expect(mid.text).toContain(stockOf(me).name);
    await run.choose('lunch-seen');
    expect(run.card(run.game.clock.game)).toBeUndefined();

    const toEvening = await run.game.commands!.dailyStop(day);
    expect(toEvening?.stop).toMatchObject({ at: { day, minute: TIME.afterClose }, kind: 'settlement' });
    const result = run.card(run.game.clock.game)!;
    const copy = lunchResultCopy(bet(), run.game)!;
    expect(result).toMatchObject({ id: 'lunch-bet-result', title: LUNCH_BET_COPY.result.title[bet().result!.rank], text: copy.text });
    // 결과 본문의 등락률은 20:00 화면의 종가로 잰 것과 같다.
    const evening = { day, minute: TIME.afterClose };
    for (const id of [me, up, down]) expect(lunchClose(run.world, day, id)).toBe(quote(id, evening, run.world).shown);
    expect(bet().result!.changes[0]).toBeCloseTo(quote(me, evening, run.world).shown / bet().pick!.prices[0] - 1, 12);
    expect((await run.choose('lunch-seen'))?.after).toBe(copy.after);
    expect(run.card(run.game.clock.game)).toBeUndefined();

    const server = run.replay();
    expect(server.clock).toEqual(run.game.clock.game);
    expect(lunchBetOn(server.account, day)).toEqual(bet());
    expect(lunchFlows(server.account.ledger)).toEqual(lunchFlows(run.game.account.ledger));
  });

  it('빠지면 결과 카드가 없고, 13:00이 지나면 제안이 사라진다. 서버 재생도 같다', async () => {
    const run = scenario(35);
    const [first, second] = run.days();
    run.at({ day: first!, minute: LUNCH_BET_RULES.offerMinute + 5 });
    expect(run.card(run.game.clock.game)?.id).toBe('lunch-bet-offer');
    expect((await run.choose('lunch-pass'))?.after).toBe(LUNCH_BET_COPY.offer.passed);
    run.at({ day: first!, minute: TIME.afterClose + 10 });
    expect(run.card(run.game.clock.game)).toBeUndefined();
    run.at({ day: second!, minute: LUNCH_BET_RULES.offerMinute });
    expect(run.card(run.game.clock.game)?.text).not.toBe(LUNCH_BET_COPY.offer.first[0]);
    run.at({ day: second!, minute: LUNCH_BET_RULES.pickUntil });
    expect(run.card(run.game.clock.game)).toBeUndefined();
    await run.game.persist!();
    const server = run.replay();
    expect(server.account.lunchBets).toEqual(run.game.account.lunchBets);
  });

  it('두 시에 다른 이야기 카드가 있으면 순위 카드는 건너뛴다', async () => {
    const run = scenario(45);
    const day = run.days()[0]!;
    run.at({ day, minute: 740 });
    await run.choose('lunch-join');
    await run.choose('lunch-pick-1');
    const two = { day, minute: LUNCH_BET_RULES.midMinute };
    run.at(two);
    expect(run.card(two)?.id).toBe('lunch-bet-mid');
    const other = { id: 'career-handover', from: two, title: '', text: '', art: '', actions: [{ choice: 'seen', label: '', cost: 0, requiredCash: 0, minutes: 0 }] };
    const bundle = await import('./lifeStoryBundle.ts');
    vi.spyOn(bundle, 'bundleCardDetails').mockReturnValue([other] as never);
    expect(run.card(two)).toBeUndefined();
  });
});

describe('결과 문구', () => {
  /** 화면 함수가 읽는 만큼만 갖춘 판. `breaks`의 날은 다음 거래일이 바로 다음 날이 아니다(금요일·휴장 전날) */
  const game = (age: Age, bets: LunchBet[] = [], breaks: readonly number[] = []) => ({
    life: { age }, account: { seed: 'lunch-copy', lunchBets: bets, lifeEventAge: age, startDay: 0 },
    world: { price: () => 1, calendar: { epochDayOf: (day: number) => day + 2 * breaks.filter(b => b < day).length } },
  }) as unknown as Game;
  const pick = { minute: 740, me: 'hanbit-semi', up: 'woozu-elec', down: 'mirae-chips', prices: [1, 1, 1] as [number, number, number] };
  const bet = (result: NonNullable<LunchBet['result']>, workplace = 'first-office', day = 1): LunchBet =>
    ({ day, workplace, line: 0, choice: 'join', pick, result });
  const stock = stockOf('hanbit-semi').name;
  const r = LUNCH_BET_COPY.result;
  const t = r.title;
  const base = { changes: [0.0312, 0, -0.01] as [number, number, number], paid: false, broke: false };
  const texts = (lines: readonly ((s: string, rate: string, loser: string) => string)[], loser = '') =>
    lines.map(line => line(stock, '+3.1%', loser));
  it.each([
    ['1등·동료 꼴찌', 29, bet({ ...base, rank: 1, loser: 'up' }), t[1], texts(r.firstUp), r.won('동료')],
    ['1등·동기 꼴찌', 29, bet({ ...base, rank: 1, loser: 'down' }), t[1], texts(r.firstPeer), r.won('동기')],
    ['1등·막내 꼴찌', 35, bet({ ...base, rank: 1, loser: 'down' }), t[1], texts(r.firstJunior), r.won('막내')],
    ['2등', 35, bet({ ...base, rank: 2, loser: 'up' }), t[2], texts(r.second, '동료'), r.runnerUp('동료')],
    ['꼴찌', 45, bet({ ...base, rank: 3, loser: 'me', paid: true }), t[3], texts(r.last), r.paid],
    ['돈 없음', 45, bet({ ...base, rank: 3, loser: 'me' }), t[3], [r.broke(stock, '+3.1%')], r.owed],
    ['연승 끊김', 55, bet({ ...base, rank: 2, loser: 'down', broke: true }), t[2], [r.streakEnded(stock, '+3.1%', r.rank[2])], r.ended],
  ] as const)('%s: 등수에 맞는 제목과 그 등수의 글', (_, age, record, title, pool, after) => {
    const copy = lunchResultCopy(record, game(age, [record]))!;
    expect(copy).toMatchObject({ title, after });
    expect(pool).toContain(copy.text);
  });

  /** 같은 결과를 날마다 n번 낸 판의 결과 글 */
  const run = (age: Age, n: number, result: NonNullable<LunchBet['result']>, workplace = 'first-office', breaks: number[] = []) => {
    const bets = Array.from({ length: n }, (_, i) => bet(result, workplace, i + 1));
    const played = game(age, bets, breaks);
    return bets.map(item => lunchResultCopy(item, played)!.text);
  };

  it('한 나이에 같은 글은 그 등수의 글을 다 쓰기 전에 다시 쓰지 않는다', () => {
    const shown = run(35, 8, { ...base, rank: 2, loser: 'up' });
    expect(new Set(shown.slice(0, 4)).size).toBe(4);
    expect(new Set(shown).size).toBe(4);
    const mids = Array.from({ length: 12 }, (_, i) => bet({ ...base, rank: 1, loser: 'up' }, 'first-office', i + 1));
    const played = game(35, mids);
    const midTexts = mids.map(item => lunchLines(item, played).mid!(stock));
    expect(new Set(midTexts.slice(0, 6)).size).toBe(6);
    expect(texts(LUNCH_BET_COPY.mid.first.map(line => (s: string) => line(s)))).toEqual(expect.arrayContaining(midTexts));
  });

  it('동기·막내의 「더 내리네요」 같은 글은 그 종목이 고른 뒤 내린 날에만 쓴다', () => {
    const rose = { ...base, rank: 1 as const, loser: 'down' as const, changes: [0.03, 0.02, 0.01] as [number, number, number] };
    expect(run(29, 6, rose)).not.toContain(r.firstPeer[0](stock, '+3.0%'));
    expect(run(35, 6, rose, 'other:35:2032-01-01')).not.toContain(r.firstJunior[0](stock, '+3.0%'));
    expect(run(29, 3, { ...rose, changes: [0.03, 0.02, -0.01] })).toContain(r.firstPeer[0](stock, '+3.0%'));
  });

  it('「다음 출근 날」 글은 다음 날이 거래일이 아닌 날에만 쓴다', () => {
    const won = { ...base, rank: 1 as const, loser: 'up' as const };
    const lost = { ...base, rank: 3 as const, loser: 'me' as const, paid: true };
    const days = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(run(35, 10, won)).not.toContain(r.firstUpBeforeBreak(stock, '+3.1%'));
    expect(run(35, 10, won, 'first-office', days)).toContain(r.firstUpBeforeBreak(stock, '+3.1%'));
    expect(run(35, 10, lost)).not.toContain(r.lastBeforeBreak(stock, '+3.1%'));
    expect(run(35, 10, lost, 'first-office', days)).toContain(r.lastBeforeBreak(stock, '+3.1%'));
    expect(run(35, 10, won).every(text => !text.includes('내일'))).toBe(true);
  });

  it('막내의 「제일 싼 걸로」는 상대가 막내인 판에만 쓴다', () => {
    const lost = { ...base, rank: 3 as const, loser: 'me' as const, paid: true };
    expect(run(29, 10, lost)).not.toContain(r.last[4](stock, '+3.1%'));
    expect(run(35, 10, lost)).toContain(r.last[4](stock, '+3.1%'));
  });
});

describe('제안 문구', () => {
  const offer = LUNCH_BET_COPY.offer;
  const joined = (age: number) => ({ version: 1, applications: [], completedTradingDays: 0, history: [{
    mode: 'employed', employer: { ...FIRST_EMPLOYER, id: 'next-office' }, age, at: { day: 30, minute: TIME.regularOpen },
    date: '2032-02-15' }] });
  const game = (age: Age, transferred: boolean) => ({ life: { age, facts: [] },
    account: { seed: 's', lifeEventAge: age, startDay: 10, ...transferred && { employment: joined(age) } } }) as unknown as Game;
  const first = (age: Age, transferred: boolean, line: LunchBet['line'] = 0) => lunchOfferText(
    { day: 40, workplace: transferred ? `next-office:${age}:2032-02-15` : 'first-office', line }, game(age, transferred));
  it.each([
    [29, false, offer.first[0]], [29, true, offer.later[0]], [35, false, offer.later[0]], [35, true, offer.later[0]],
    [45, false, offer.age45[0]], [45, true, offer.later[0]], [55, false, offer.age55[0]], [55, true, offer.later[0]],
  ] as const)('%i세 첫 회(이 장에 옮긴 직장 %s)', (age, transferred, text) => {
    expect(first(age, transferred)).toBe(text);
  });
  it('둘째 회부터는 그 나이의 글이고, 45·55세에는 35세의 막내 글을 쓰지 않는다', () => {
    for (const line of [1, 2, 3, 4, 5] as const) {
      expect(first(45, true, line)).toBe(offer.age45[line]);
      expect(first(55, false, line)).toBe(offer.age55[line]);
      expect(first(29, false, line)).toBe(offer.first[line]);
      expect(first(29, true, line)).toBe(offer.later[line]);
    }
  });
});

describe('장 끝 기록과 나이 전환 컷', () => {
  const done = (rank: 1 | 2 | 3, paid = rank === 3): LunchBet => ({ day: 1, workplace: 'first-office', line: 0,
    result: { rank, loser: rank === 3 ? 'me' : 'up', changes: [0, 0, 0], paid, broke: false } });
  it('세 번 이상 했으면 얻어 마신 날과 산 날을 견줘 컷을 고른다', () => {
    expect(lunchChapterFacts({}, 2, 35, '2033-01-01')).toEqual([]);
    expect(lunchChapterFacts({ lunchBets: [done(1), done(3)] }, 2, 35, '2033-01-01')).toEqual([
      { id: lunchSummaryFact(35), storyId: 'lunch-bet', kind: 'result', chapter: 2, age: 35, date: '2033-01-01',
        text: LUNCH_BET_COPY.summary(2, 1) }]);
    const clip = (bets: LunchBet[]) => lunchChapterFacts({ lunchBets: bets }, 2, 35, 'd').find(f => f.text === STORY_HIDDEN_TEXT)?.id;
    expect(clip([done(1), done(2), done(3)])).toBe(lunchClipFact(35, 'treated'));
    expect(clip([done(3), done(3), done(1)])).toBe(lunchClipFact(35, 'bought'));
    expect(clip([done(1), done(2), done(3), done(3)])).toBe(lunchClipFact(35, 'even'));
    for (const age of LUNCH_BET_RULES.ages) for (const outcome of ['treated', 'bought', 'even'] as const) {
      expect(STORY_CLIPS.filter(c => c.when === lunchClipFact(age, outcome))).toHaveLength(1);
    }
  });

  it.each(LUNCH_BET_RULES.ages)('%i세 장이 끝나면 전환 컷에 그해의 커피가 나오고, 옆 컷과 그림이 다르다', age => {
    const facts = lunchChapterFacts({ lunchBets: [done(3), done(3), done(1)] }, LIFE_AGES.indexOf(age) + 1, age, '2030-01-01');
    const shots = chapterInterludeShots(age, facts);
    const index = shots.findIndex(shot => shot.text === STORY_CLIPS.find(c => c.when === lunchClipFact(age, 'bought'))!.text);
    expect(index, shots.map(shot => shot.text).join('\n')).toBeGreaterThanOrEqual(0);
    const stills = shots.map(shot => shot.still).filter(Boolean);
    stills.slice(1).forEach((still, i) => expect(still).not.toBe(stills[i]));
  });
});
