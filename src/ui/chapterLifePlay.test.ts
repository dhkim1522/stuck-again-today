import { expect, it, vi } from 'vitest';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import { createChapterProgress, isChapterProgress, type ChapterProgress } from '../engine/chapterProgress.ts';
import { TIME } from '../data/time.ts';
import { CHAPTER_TRADE_RULES, buy } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { newGame, now, skipMinutes, tick } = await import('./game.ts');
const { firstMarket } = await import('./chapterMarketFiles.ts');
const { playingSession, enterNextAge, endingFor } = await import('./chapterPlay.ts');

function start(cash: number, appearance?: ChapterProgress['appearance']) {
  const game = newGame('봄', firstMarket.entryDate);
  game.account.cash = game.account.base = cash;
  const initial = createChapterProgress('five-ages', { market: firstMarket, age: 29, target: Math.max(0, Math.ceil(cash / 5)) },
    { ...game.account, cash: Math.max(0, cash) });
  const writes: ChapterProgress[] = [];
  const session = playingSession(game, { ...initial, facts: [], startCash: cash, account: game.account, appearance }, vi.fn(),
    async (_expected, next) => { writes.push(next); return { ok: true, progress: next }; });
  return { session, writes };
}

it('다섯 나이를 실제 계좌로 시작해 열흘째 최종가에 정리하고, 은퇴 뒤 월급 없이 완주한다', async () => {
  const appearance = { hair: 'short', face: 'glasses' } as const;
  let { session } = start(5_000_000, appearance);
  for (const age of LIFE_AGES) {
    const { game } = session;
    expect(game.life?.age).toBe(age);
    expect(game.appearance).toEqual(appearance);
    const bought = buy(game.account, game.world, { day: game.account.startDay, minute: 600 }, 'mirae-chips', 1, 'cash', CHAPTER_TRADE_RULES);
    expect(bought.ok).toBe(true);
    skipMinutes(game, 1140 * 14);
    const at = tick(game);
    expect(at).toEqual({ day: game.account.startDay + 9, minute: TIME.afterClose });
    const finalPrice = game.world.price('mirae-chips', at);
    const result = await session.finishLife();
    if (!result.ok) throw Error(String(session.game.life?.age) + result.reason);
    expect(isChapterProgress(result.stage.progress)).toBe(true);
    expect(result.stage.progress.appearance).toEqual(appearance);
    expect(result.stage.progress).toMatchObject({ settlement: { quote: { at, sales: [{ price: finalPrice }] } } });
    if (age === 67) {
      const ending = endingFor(result.stage)!;
      expect(ending.chapters.map(c => c.age)).toEqual(LIFE_AGES);
      expect(ending.facts.map(f => f.id)).toEqual(['blind-date-offer-missed', 'career.retired']);
      expect(game.account.ledger.some(e => e.kind === 'salary')).toBe(false);
      return;
    }
    const arrived = await enterNextAge(result.stage);
    if (!arrived.ok) throw Error(arrived.reason);
    expect(arrived.stage.progress.appearance).toEqual(appearance);
    expect(arrived.stage.progress.startCash).toBe(result.stage.progress.account.cash);
    const started = await arrived.stage.start();
    if (!started.ok) throw Error(started.reason);
    session = started.session;
  }
});

it('적자 시작은 이익 목표가 열리지 않고 같은 적자 잔액으로 다음 장에 간다', async () => {
  const { session } = start(-8_000_000);
  const { game } = session;
  expect(game.appearance).toBeUndefined();
  expect(await session.finishLife()).toMatchObject({ reason: 'belowTarget' });
  skipMinutes(game, 1140 * 10);
  const result = await session.finishLife();
  if (!result.ok) throw Error(String(session.game.life?.age) + result.reason);
  expect(result.stage.progress.account.cash).toBeLessThan(0);
  const arrival = await enterNextAge(result.stage);
  if (!arrival.ok) throw Error(arrival.reason);
  expect(arrival.stage.progress.startCash).toBe(result.stage.progress.account.cash);
});

it('같은 사건을 두 번 눌러도 선택, 지출과 장부가 한 번의 쓰기에 남는다', async () => {
  const { session, writes } = start(5_000_000);
  const g = session.game;
  const fact = { id: 'chosen', storyId: 'test', date: firstMarket.entryDate, kind: 'choice', text: '커피를 샀다.' } as const;
  const charge = vi.fn((draft: typeof g) => { draft.account.cash -= 1000; });
  expect(await Promise.all([g.life!.commit(fact, charge), g.life!.commit(fact, charge)])).toEqual([true, true]);
  expect(charge).toHaveBeenCalledTimes(1);
  expect(writes).toHaveLength(1);
  expect(writes[0]).toMatchObject({ facts: [{ ...fact, age: 29, chapter: 1 }], account: { cash: 4_999_000 } });
  expect(now(g).day).toBe(g.account.startDay);
});

it('월급이나 선물은 조기 전환을 열지 않고 매매 손익 20%만 인정한다', async () => {
  const { session } = start(5_000_000);
  session.game.account.cash += 5_000_000;
  expect(await session.finishLife()).toMatchObject({ reason: 'belowTarget' });
  session.game.account.realized = 1_000_000;
  expect(await session.finishLife()).toMatchObject({ ok: true, stage: { phase: 'choice' } });
});

it('기한 전 계좌로 오래 비운 판은 10일째 20시까지만 장부를 반영한다', async () => {
  const { session } = start(5_000_000);
  const { game } = session;
  game.clock.real -= 80 * 24 * 60 * 60_000;
  const result = await session.finishLife();
  if (!result.ok) throw Error(result.reason);
  const p = result.stage.progress;
  expect(p).toMatchObject({ settlement: { reason: 'deadline', date: '2026-01-23', quote: { at: game.life!.deadline } } });
  expect(p.account.days).toHaveLength(10);
});

it('기한 도입 전에 이미 저장된 이후 거래는 마지막 실제 계좌 시점에서 정리한다', async () => {
  const { game } = start(5_000_000).session;
  const initial = createChapterProgress('legacy-late', { market: firstMarket, age: 29, target: 5_020_000 }, game.account);
  delete game.life;
  const actual = { day: game.account.startDay + 11, minute: 10 * 60 };
  expect(buy(game.account, game.world, actual, 'mirae-chips', 2, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
  const session = playingSession(game, { ...initial, account: game.account, facts: [], target: 1_000_000 }, vi.fn(),
    async (_expected, next) => ({ ok: true, progress: next }));
  const result = await session.finishLife();
  if (!result.ok) throw Error(result.reason);
  expect(result.stage.progress).toMatchObject({ settlement: { reason: 'deadline', quote: { at: actual, sales: [{ qty: 2 }] } } });
});

it('이동 취소 시 임시 계좌와 시계, 사건을 모두 버리고 같은 선택을 다시 받을 수 있다', async () => {
  const { session, writes } = start(5_000_000);
  const game = session.game;
  const before = structuredClone({ account: game.account, clock: game.clock });
  const fact = { id: 'weekend-meet', storyId: 'weekend', date: firstMarket.entryDate, kind: 'activity', text: '약속 장소에 갔다.' } as const;
  expect(await game.life!.commit(fact, draft => {
    draft.clock.game.day++;
    draft.account.cash -= 18_000;
    return false;
  })).toBe(false);
  expect({ account: game.account, clock: game.clock }).toEqual(before);
  expect(game.life!.facts).toEqual([]);
  expect(writes).toHaveLength(0);
  expect(await game.life!.commit(fact)).toBe(true);
  expect(writes).toHaveLength(1);
});
