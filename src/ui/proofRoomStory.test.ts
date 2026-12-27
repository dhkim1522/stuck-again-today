// 이야기 4 「수익 인증방」을 실제 게임 세션으로 고르고, 저장된 입력을 서버 재생에 넣어 같은 기록이 되는지 본다.
import { afterEach, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { LUNCH_BET_CARD, LUNCH_BET_COPY } from '../data/stories/lunchBet.ts';
import { PROOF_ROOM_STORY } from '../data/stories/proofRoom.ts';
import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, isChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { GameTime } from '../engine/clock.ts';
import { bundleFactIds, bundleWindows, type BundleChoice, type BundleStep } from '../engine/lifeStoryBundle.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { isLunchScheduled, lunchBetOn, type LunchBet } from '../engine/lunchBet.ts';
import { sync } from '../engine/player.ts';
import { josa } from './format.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession } = await import('./chapterPlay.ts');
const { newGame, playState } = await import('./game.ts');
const { bundleCardDetails, chooseBundleCard } = await import('./lifeStoryBundle.ts');
const { chapterInterludeShots } = await import('./chapterInterludeStory.ts');
const { chooseLifeStoryCard, lifeStoryCardCandidates } = await import('./lifeStoryCards.ts');

// 서버 재생 모듈은 워커 전용 타입(http.ts)을 끌어와 화면 쪽 tsc에 넣을 수 없다. 쓰는 두 함수만 좁은 모양으로 받는다.
interface ServerRun { account: Account; stories: string[] }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous: undefined, market: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());

/** 정체 둘 × 종목 넷(engine/proofRoomStory.test.ts와 같은 시드) */
const SEEDS = {
  'scam:gabot-ind': '32534ebd44983280d56ed04352c9a016',
  'scam:gabang-nara': 'a55ac8b5f4f283809b6d58ce80cff103',
  'scam:geongangjeup-nara': '9bb803c17c24f03ed3cf9116bf024a4b',
  'scam:battery-recycle': '76225be1d3e2a5c6b40b73a462915cc4',
  'plain:gabot-ind': '0c0041dfaf99b1a5219fcbe0f21a153e',
  'plain:gabang-nara': '738cf8a67c5506fe11f3c59717bab589',
  'plain:geongangjeup-nara': '3acf0b1c596923b3e21508145b51a3cb',
  'plain:battery-recycle': '8ba17970188daaa3ee18aadd4623fc40',
} as const;
type Room = keyof typeof SEEDS;
const ROOMS = Object.keys(SEEDS) as Room[];
const stockOf = (room: Room) => room.split(':')[1]!;
const nameOf = (room: Room) => STOCKS.find(stock => stock.id === stockOf(room))!.name;

function scenario(room: Room, seed: string = SEEDS[room]) {
  vi.spyOn(Date, 'now').mockReturnValue(100_000);
  const market = seededLifeMarketsV3(seed)[0]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('검수', market.entryDate, world);
  const initial = { ...createChapterProgress('proof-room-test', { age: 29, target: 0, market }, game.account), facts: [] };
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
  const ids = () => bundleFactIds(game.life!.facts);
  const window = (step: BundleStep) =>
    bundleWindows(29, game.account, game.life!.deadline, ids(), world.calendar, undefined, game.clock.game)
      .find(window => window.step === step);
  /** 화면에 뜬 그 카드(채운 문장) */
  const card = (step: BundleStep) => bundleCardDetails(game, window(step)!.from).find(card => card.id === step);
  async function choose(step: BundleStep, choice: BundleChoice) {
    const open = window(step);
    expect(open, step).toBeDefined();
    at(open!.from);
    expect(card(step), step).toBeDefined();
    const result = await chooseBundleCard(game, step, choice);
    expect(result, step).toBeDefined();
    expect(problems, step).not.toHaveBeenCalled();
  }
  async function miss(step: BundleStep) {
    const open = window(step)!;
    expect(open, step).toBeDefined();
    at(open.until);
    await game.persist!();
    expect(problems, step).not.toHaveBeenCalled();
  }
  async function buy(date: string, minute: number, qty = 1) {
    const time = { day: world.calendar.indexOf(date), minute };
    at(time);
    expect(await game.commands!.trade({ side: 'buy', stock: stockOf(room), qty, pay: 'cash', at: time })).toMatchObject({ ok: true });
  }
  function reopen() {
    const saved = writes.at(-1)!.progress as ChapterProgress & { play: ReturnType<typeof playState> };
    return playingSession({ ...structuredClone(saved.play), account: structuredClone(saved.account), world }, saved, vi.fn(), write).game;
  }
  function replay() {
    const run = freshLife(1, undefined, market);
    run.account.cash = run.account.base = game.account.base;
    applyLifeInput(run, { kind: 'start', speed: 2 }, world, 0);
    for (const { input } of writes) if (input) applyLifeInput(run, input, world, 0);
    applyLifeInput(run, { kind: 'speed', at: game.clock.game, speed: 2 }, world, 0);
    return run;
  }
  /** 6월부터의 점심 내기 날 */
  const lunchesFromJune = () => {
    const out: number[] = [];
    for (let day = world.calendar.indexOf('2026-06-01'); day <= game.life!.deadline.day; day++) {
      if (isLunchScheduled(game.account, world, day)) out.push(day);
    }
    return out;
  };
  /** 12:20에 그날 제안을 열어 끼고 첫 종목을 낸 뒤 20:00 결산을 넘긴다. 제안 본문과 그날 기록을 돌려준다 */
  async function lunch(day: number) {
    const time = { day, minute: 12 * 60 + 20 };
    at(time);
    const lunchCard = () => lifeStoryCardCandidates(game, game.clock.game).find(details => details.id.startsWith('lunch-bet-'));
    const offer = lunchCard();
    expect(offer?.id, world.calendar.dateOf(day)).toBe('lunch-bet-offer');
    await chooseLifeStoryCard(game, offer!.id, 'lunch-join');
    await chooseLifeStoryCard(game, lunchCard()!.id, 'lunch-pick-0');
    expect(problems).not.toHaveBeenCalled();
    const text = offer!.text;
    at({ day, minute: TIME.afterClose + 5 });
    return { offer: text, bet: structuredClone(lunchBetOn(game.account, day)!) };
  }
  return { at, buy, card, choose, game, ids, lunch, lunchesFromJune, miss, reopen, replay, window, world };
}

const proof = (ids: readonly string[]) => ids.filter(id => id.startsWith('proof-room-'));
const facts = (run: ReturnType<typeof scenario>) => run.game.life!.facts.filter(fact => fact.storyId === PROOF_ROOM_STORY);

/** 남는 판: 공지 뒤 9시에 한 주 사서 들고 간다. 사기인 방은 쪽지에 캡처를 보낸다. */
async function stay(run: ReturnType<typeof scenario>, room: Room) {
  if (run.window('proof-room-invite')) await run.choose('proof-room-invite', 'join');
  if (run.window('proof-room-look')) await run.choose('proof-room-look', 'seen');
  await run.choose('proof-room-notice', 'seen');
  await run.buy('2026-05-19', 9 * 60);
  await run.choose('proof-room-stay', 'stay');
  await run.choose('proof-room-friday', 'seen');
  await run.choose('proof-room-exit', 'seen');
  await run.choose('proof-room-coworker', 'seen');
  if (room.startsWith('scam')) await run.choose('proof-room-victims', 'send');
  await run.choose('proof-room-news', 'seen');
}

for (const room of ['scam:gabot-ind', 'plain:battery-recycle'] as const) {
  it(`${room} 이틀째 카드를 그날 밤 못 보고 다음 날 아침에 열면 「그제부터」로 읽히고 종목이 채워지며 기록은 같다`, async () => {
    const run = scenario(room);
    await run.choose('proof-room-invite', 'join');
    await run.choose('proof-room-look', 'seen');
    await run.choose('proof-room-notice', 'seen');
    const open = run.window('proof-room-stay')!;
    expect(run.world.calendar.dateOf(open.from.day)).toBe('2026-05-20');
    run.at(open.from);
    expect(run.card('proof-room-stay')?.title).toBe('이틀째 오른 종목');
    const morning = { day: open.from.day + 1, minute: 7 * 60 + 36 };
    run.at(morning);
    await run.game.persist!();
    for (const game of [run.game, run.reopen()]) {
      const card = bundleCardDetails(game, morning).find(item => item.id === 'proof-room-stay')!;
      expect(card.title).toBe('그제부터 오른 종목');
      expect(card.text).toContain(`방장이 찍은 ${nameOf(room)}`);
      expect(card.text).toContain('그제부터 계속 오른다');
      expect(card.text).not.toMatch(/이틀째|\{/);
      expect(card.text).toContain(room.startsWith('plain') ? '공시 링크' : '강퇴당했다');
    }
    expect(await chooseBundleCard(run.game, 'proof-room-stay', 'stay')).toBeDefined();
    expect(run.game.life!.facts.find(item => item.id === 'proof-room-stay:stay')?.text).toBe('인증방에 남았다.');
    expect(proof(run.replay().stories)).toEqual(proof(run.ids()));
  });
}

for (const room of ROOMS) {
  it(`${room} 남음: 종목 이름이 채워지고 05-26의 보유가 남으며 서버 재생·이어 하기와 기록이 같다`, async () => {
    const run = scenario(room);
    await run.choose('proof-room-invite', 'join');
    await run.choose('proof-room-look', 'seen');
    const notice = run.window('proof-room-notice')!;
    run.at(notice.from);
    expect(run.card('proof-room-notice')!.text).toContain(nameOf(room));
    await stay(run, room);
    const ids = proof(run.ids());
    expect(ids).toContain(`proof-room-stock:${stockOf(room)}`);
    expect(ids).toContain('proof-room-held:yes');
    for (const fact of facts(run)) expect(fact.text, fact.id).not.toMatch(/[{}]/);
    expect(facts(run).find(fact => fact.id === 'proof-room-notice:seen')!.text).toBe(`방장이 ${josa(nameOf(room), '을', '를')} 찍었다.`);
    const server = run.replay();
    expect(proof(server.stories)).toEqual(ids);
    expect(server.account.holdings).toEqual(run.game.account.holdings);
    expect(proof(bundleFactIds(run.reopen().life!.facts))).toEqual(ids);
    const shot = chapterInterludeShots(29, run.game.life!.facts).find(shot => shot.text.includes('인증방'));
    expect(shot?.still).toContain('proofRoomMay.webp');
    expect(shot?.text).toBe(room.startsWith('scam')
      ? `인증방 방장이 나간 날 ${josa(nameOf(room), '을', '를')} 들고 있었다. 방에는 1,481명이 남았다.`
      : '인증방 방장은 틀린 날에도 계좌 사진을 올렸다.');
  });

  it(`${room} 신고·불참·초대 놓침: 서버 재생과 이어 하기가 같은 기록을 남긴다`, async () => {
    const reported = scenario(room);
    await reported.choose('proof-room-invite', 'join');
    await reported.choose('proof-room-look', 'seen');
    await reported.choose('proof-room-notice', 'seen');
    await reported.choose('proof-room-stay', 'report');
    expect(reported.window('proof-room-friday')).toBeUndefined();
    expect(reported.window('proof-room-exit')).toBeUndefined();
    expect(reported.window('proof-room-victims')).toBeUndefined();
    await reported.choose('proof-room-coworker', 'seen');
    await reported.choose('proof-room-news', 'seen');
    expect(proof(reported.replay().stories)).toEqual(proof(reported.ids()));
    expect(proof(bundleFactIds(reported.reopen().life!.facts))).toEqual(proof(reported.ids()));

    const declined = scenario(room);
    await declined.choose('proof-room-invite', 'decline');
    expect(declined.window('proof-room-look')).toBeUndefined();
    await declined.choose('proof-room-coworker', 'seen');
    expect(declined.window('proof-room-news')).toBeUndefined();
    expect(proof(declined.replay().stories)).toEqual(proof(declined.ids()));

    const missed = scenario(room);
    await missed.miss('proof-room-invite');
    expect(missed.ids()).toContain('proof-room-invite:missed');
    expect(missed.window('proof-room-coworker')).toBeUndefined();
    expect(proof(missed.replay().stories)).toEqual(proof(missed.ids()));
    expect(proof(bundleFactIds(missed.reopen().life!.facts))).toEqual(proof(missed.ids()));
  });
}

for (const exit of ['seen', 'missed'] as const) {
  it(`사기 방에서 방장이 나간 뒤 그날 처음 산 판(P5 ${exit}): 컷이 그날 샀다고 말하고 서버 재생·이어 하기와 기록이 같다`, async () => {
    const room: Room = 'scam:gabang-nara';
    const run = scenario(room);
    await run.choose('proof-room-invite', 'join');
    await run.choose('proof-room-look', 'seen');
    await run.choose('proof-room-notice', 'seen');
    await run.choose('proof-room-stay', 'stay');
    await run.choose('proof-room-friday', 'seen');
    if (exit === 'seen') await run.choose('proof-room-exit', 'seen');
    else {
      // 카드를 열지 않은 채 장중에 산다. 카드는 그날 밤에 놓친다.
      run.at({ day: run.world.calendar.indexOf('2026-05-26'), minute: 10 * 60 + 45 });
      await run.game.persist!();
    }
    await run.buy('2026-05-26', 11 * 60);
    if (exit === 'missed') await run.miss('proof-room-exit');
    await run.choose('proof-room-coworker', 'seen');
    await run.choose('proof-room-victims', 'send');
    await run.choose('proof-room-news', 'seen');
    const ids = proof(run.ids());
    expect(ids).toEqual(expect.arrayContaining(['proof-room-held:never', 'proof-room-dip:bought', `proof-room-exit:${exit}`]));
    expect(proof(run.replay().stories)).toEqual(ids);
    expect(proof(bundleFactIds(run.reopen().life!.facts))).toEqual(ids);
    const shot = chapterInterludeShots(29, run.game.life!.facts).find(shot => shot.text.includes(nameOf(room)) || shot.text.includes('인증방'));
    expect(shot?.text).toBe(`방장이 사라진 날 ${josa(nameOf(room), '을', '를')} 샀다. 싸 보였다.`);
    // 일대기에 쌓이는 결과 문장도 구경만 했다고 말하지 않는다. 숨은 기록은 일대기에 내지 않는다.
    const shown = facts(run).filter(fact => fact.text && fact.text !== '·').map(fact => fact.text).join(' ');
    expect(shown).not.toMatch(/구경|사지 않/);
    expect(facts(run).find(fact => fact.id === 'proof-room-dip:bought')!.text).toBe('·');
  });
}

it('방에 들어간 뒤 이어 하기를 해도 남은 카드가 같은 시각에 이어서 뜬다', async () => {
  const run = scenario('scam:gabot-ind');
  await run.choose('proof-room-invite', 'join');
  await run.choose('proof-room-look', 'seen');
  const open = (game: typeof run.game) => bundleWindows(29, game.account, game.life!.deadline, bundleFactIds(game.life!.facts),
    run.world.calendar, undefined, game.clock.game).filter(window => window.card.story === PROOF_ROOM_STORY)
    .map(window => [window.step, window.from, window.until]);
  const before = open(run.game);
  expect(before.map(([step]) => step)).toEqual(['proof-room-notice', 'proof-room-stay', 'proof-room-coworker', 'proof-room-news']);
  expect(open(run.reopen())).toEqual(before);
});

/** 점심 내기 「인증방 뒤 한 번」(대본 1편 3절 L1). 05-27 점심의 동료를 본 사기 방의 판만 6월 첫 내기에 쓴다. */
const change = (world: GameWorld, id: string, day: number) =>
  world.price(id, { day, minute: 12 * 60 + 10 }) / world.day(day).stocks[id]!.base - 1;
/** 점심 내기가 10거래일 묶음으로 바뀌어(1회차 재주행 가3) 위 시드에 6월 내기가 둘 없는 판만 같은 방(사기·가방나라)의 다른 시드로 본다 */
const LUNCH_SEEDS: Partial<Record<Room, string>> = { 'scam:gabang-nara': '1b0d0930378f81a91565116e3d637f40' };
const lunchRoutes = [
  ['scam:gabot-ind', 'stay', true], ['scam:gabang-nara', 'stay', true], ['scam:battery-recycle', 'report', true],
  ['scam:geongangjeup-nara', 'decline', true], ['plain:gabang-nara', 'stay', false], ['scam:gabot-ind', 'missed', false],
] as const;
for (const [room, route, used] of lunchRoutes) {
  it(`${room} ${route}: 6월 첫 내기에 ${used ? '「인증방 뒤 한 번」을 쓰고 동료가 내린 종목을 고른다' : '평소 줄을 쓴다'}. 다음 내기는 평소대로이고 서버 재생도 같다`, async () => {
    const run = scenario(room, LUNCH_SEEDS[room]);
    if (route === 'decline') await run.choose('proof-room-invite', 'decline');
    else {
      await run.choose('proof-room-invite', 'join');
      await run.choose('proof-room-look', 'seen');
      await run.choose('proof-room-notice', 'seen');
      await run.choose('proof-room-stay', route === 'report' ? 'report' : 'stay');
      if (route !== 'report') {
        await run.choose('proof-room-friday', 'seen');
        await run.choose('proof-room-exit', 'seen');
      }
    }
    if (route === 'missed') await run.miss('proof-room-coworker');
    else await run.choose('proof-room-coworker', 'seen');
    // 시험 세션은 날을 건너뛰어 그 앞의 내기를 열지 않는다. 6월 첫 내기와 그다음 내기만 본다.
    const [first, second] = run.lunchesFromJune();
    expect(run.world.calendar.dateOf(first!).slice(5, 7)).toBe('06');
    const opened = await run.lunch(first!);
    expect(opened.offer === LUNCH_BET_COPY.offer.mood.proofRoom).toBe(used);
    expect(opened.bet.mood === 'proofRoom').toBe(used);
    expect(change(run.world, opened.bet.pick!.up, first!) < 0).toBe(used);
    const next = await run.lunch(second!);
    expect(next.offer).not.toBe(LUNCH_BET_COPY.offer.mood.proofRoom);
    expect(next.bet.mood).not.toBe('proofRoom');
    expect(change(run.world, next.bet.pick!.up, second!)).toBeGreaterThan(0);
    await run.game.persist!();
    const server = run.replay();
    // 시험 세션은 앞선 내기를 열지 않아 돌려 쓰는 본문 줄(line)만 서버와 다를 수 있다. 줄은 고르기와 결과에 쓰이지 않는다.
    const kept = ({ line: _, ...bet }: LunchBet) => bet;
    expect([first, second].map(day => kept(lunchBetOn(server.account, day!)!))).toEqual(run.game.account.lunchBets!.map(kept));
    expect(run.game.account.lunchBets!.every(bet => bet.result)).toBe(true);
    // 시험 세션은 건너뛴 날의 월급·생활비가 없어 잔고는 견주지 않는다. 내기 날의 커피값만 같아야 한다.
    const coffee = (account: Account) => account.ledger.filter(entry => entry.card === LUNCH_BET_CARD && [first, second].includes(entry.day))
      .map(entry => [entry.day, entry.amount]);
    expect(coffee(server.account)).toEqual(coffee(run.game.account));
  });
}
