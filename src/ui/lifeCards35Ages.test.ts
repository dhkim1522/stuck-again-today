// 35세 생활 카드(#356)의 나이 전환 회귀: 제품과 같은 첫 판에서 29→35→45세로 이으며 카드를 실제로 고르고,
// 나이가 끝날 때마다 화면 계좌와 서버 재생이 같은 카드·선택·현금·표식을 가지는지 본다.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { FROM_35_NEW } from '../data/lifeCardsV3.ts';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import type { Account, GameWorld } from '../engine/account/state.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';

vi.stubGlobal('location', { hash: '' });
const { playingSession, enterNextAge } = await import('./chapterPlay.ts');
const { newGame, now, playState, skipMinutes, tick } = await import('./game.ts');
type Game = ReturnType<typeof newGame>;

interface ServerRun { account: Account; stories: string[] }
const serverPath = '../../server/src/verifiedLife.ts';
const { applyLifeInput, freshLife } = await import(/* @vite-ignore */ serverPath) as {
  freshLife(chapter: number, previous?: ServerRun, market?: ChapterMarket): ServerRun;
  applyLifeInput(run: ServerRun, input: LifeInput, world: GameWorld, now: number): ServerRun;
};

afterEach(() => vi.restoreAllMocks());
const SEED = '0000000000000000000000000000002a';
const NEW = new Set(FROM_35_NEW.map(card => card.id));
const cardLog = (cards: Account['cards']) => cards.map(card => `${card.day}:${card.minute}:${card.card}:${card.choice ?? '-'}`);

/** 그날 23시에 멈춰 떠 있는 카드를 고르고 잔다. 다음 날 아침으로 넘기면 전날 카드는 자동으로 정해진다. */
async function playDays(game: Game, enough: (picked: string[]) => boolean, maxDays: number) {
  const picked: string[] = [];
  for (let day = 0; day < maxDays && !enough(picked); day++) {
    if (now(game).day >= game.life!.deadline.day - 1) break;
    skipMinutes(game, 23 * 60 - now(game).minute);
    tick(game);
    for (const card of game.account.cards.filter(card => card.pending)) {
      const receipt = await game.commands!.decide({ kind: 'card', key: card.key, pick: 0 });
      expect(receipt, `${card.card} 선택`).toBeTruthy();
      picked.push(card.card);
    }
    skipMinutes(game, TIME.forcedSleepMinute - now(game).minute);
    tick(game);
  }
  return picked;
}

async function threeAges(marked: boolean, ages: number) {
  vi.spyOn(Date, 'now').mockReturnValue(100_000);
  const markets = seededLifeMarketsV3(SEED);
  const { world } = openChapterMarket(markets[0]!, HOLIDAYS);
  // 제품 첫 판(chapterPlay.ts firstChapter)과 같은 시작 필드. 계좌는 원본을 넘겨 복구 상태가 화면 계좌에 남게 한다.
  let game = newGame('검수', markets[0]!.entryDate, world);
  game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
  Object.assign(game.account, { firstDayDinner: true, firstWeekStories: true, soldStockMates: [], lifeEventAge: 29 });
  if (marked) game.account.lifeCards35 = true;
  const initial = createChapterProgress('cards-35-ages', { market: markets[0]!, age: 29, target: 0 }, game.account);
  let inputs: LifeInput[] = [];
  const problems = vi.fn();
  // 제품처럼 저장에 놀이 상태(play)를 함께 싣는다(chapterPlay.ts). ChapterProgress 밖 필드라 변수로 넘긴다
  const opening = { ...initial, facts: [], play: playState(game) };
  let session = playingSession(game, opening, problems,
    async (_: unknown, progress: ChapterProgress, _finishing?: boolean, input?: LifeInput) => {
      if (input) inputs.push(structuredClone(input));
      return { ok: true, progress } as const;
    });
  const startBase = game.account.base;
  const results: { age: number; picked: string[]; client: Account; server: ServerRun }[] = [];
  let run: ServerRun | undefined;
  for (let chapter = 1; chapter <= ages; chapter++) {
    const age = game.life!.age;
    const picked = await playDays(game,
      age === 35 ? list => list.filter(id => NEW.has(id)).length >= 3 || list.length >= 12 : list => list.length >= 2,
      age === 35 ? 160 : 40);
    game.clock.game = game.life!.deadline;
    const settled = await session.finishLife();
    if (!settled.ok) throw Error(settled.reason);
    expect(problems).not.toHaveBeenCalled();
    // 서버 재생: 첫 나이는 새 판, 다음 나이는 앞 나이의 정산 결과에서 잇는다
    const market = markets[chapter - 1]!;
    const opened = openChapterMarket(market, HOLIDAYS).world;
    run = freshLife(chapter, run, market);
    if (chapter === 1) {
      run.account.cash = run.account.base = startBase;
      // 서버의 새 판은 늘 표식을 세운다. 표식 없는 판은 표식 이전에 시작한 저장의 재생이라 표식을 지운다.
      if (!marked) delete run.account.lifeCards35;
      applyLifeInput(run, { kind: 'start', speed: 2 }, opened, 0);
    }
    for (const input of inputs) applyLifeInput(run, input, opened, 0);
    inputs = [];
    const client = settled.stage.progress.account;
    results.push({ age, picked, client: structuredClone(client), server: structuredClone(run) });
    expect(cardLog(run.account.cards), `${age}세 카드`).toEqual(cardLog(client.cards));
    expect(run.account.cash, `${age}세 현금`).toBe(client.cash);
    expect(run.account.lifeCards35, `${age}세 서버 표식`).toBe(marked || undefined);
    expect(client.lifeCards35, `${age}세 화면 표식`).toBe(marked || undefined);
    console.log(`[ages] ${marked ? '표식' : '표식 없음'} ${age}세 고름 ${picked.length}(새 ${picked.filter(id => NEW.has(id)).length}) 카드 ${client.cards.length} 현금 ${client.cash}`);
    if (chapter === ages) break;
    const arrived = await enterNextAge(settled.stage);
    if (!arrived.ok) throw Error(arrived.reason);
    expect(arrived.stage.progress.account.lifeCards35).toBe(marked || undefined);
    const resumed = await arrived.stage.start();
    if (!resumed.ok) throw Error(resumed.reason);
    session = resumed.session;
    game = session.game;
  }
  expect(problems).not.toHaveBeenCalled();
  return results;
}

describe('35세 생활 카드의 나이 전환(#356)', () => {
  it('표식 판은 29→35→45세를 지나며 표식을 지키고, 35세 새 카드를 고른 결과가 서버 재생과 같다', async () => {
    const results = await threeAges(true, 3);
    expect(results.map(r => r.age)).toEqual([29, 35, 45]);
    const [young, mid, late] = results;
    expect(young!.picked.length).toBeGreaterThan(0);
    expect(mid!.picked.filter(id => NEW.has(id)).length).toBeGreaterThanOrEqual(2);
    expect(mid!.client.cards.filter(card => NEW.has(card.card) && card.choice !== undefined).length).toBeGreaterThanOrEqual(2);
    expect(late!.picked.length).toBeGreaterThan(0);
  }, 120_000);

  it('표식 없는 판은 35세에도 새 카드가 없고, 서버 재생과 같다', async () => {
    const results = await threeAges(false, 2);
    expect(results.map(r => r.age)).toEqual([29, 35]);
    expect(results[1]!.client.cards.some(card => NEW.has(card.card))).toBe(false);
    expect(results[1]!.server.account.cards.some(card => NEW.has(card.card))).toBe(false);
  }, 120_000);
});
