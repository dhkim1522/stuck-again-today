import { expect, it, vi } from 'vitest';
import { DEFAULT_WARDROBE } from '../data/characterAppearance.ts';
import { wardrobeShopItems } from '../data/wardrobeShop.ts';
import type { LifeInput } from '../engine/lifeVerification.ts';
import { ARRIVAL_TEST_MARKET } from '../data/chapterMarkets.ts';
import { HOUSEHOLD_FINAL } from '../data/lifeStoryBundle.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { TIME } from '../data/time.ts';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { advanceChapter, chooseChapterLife, createChapterProgress, isChapterProgress, sameChapterCursor,
  startArrivedChapter, type ChapterProgress } from '../engine/chapterProgress.ts';
import { chapterMarketVersion } from '../engine/checkpoints.ts';
import { monthBudget } from './budget.ts';
import { CHAPTER_TRADE_RULES, buy, investProfit, sell, sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { newGame, now, playState, skipMinutes, tick } = await import('./game.ts');
const { firstMarket } = await import('./chapterMarketFiles.ts');
const { playingSession, enterNextAge, endingFor, resumeChapterStage } = await import('./chapterPlay.ts');
const chapterStore = await import('./chapterStore.ts');

function start(cash: number, appearance?: ChapterProgress['appearance'], age = 29) {
  const game = newGame('봄', firstMarket.entryDate);
  game.account.cash = game.account.base = cash;
  const initial = createChapterProgress('five-ages', { market: firstMarket, age, target: Math.max(0, Math.ceil(cash / 5)) },
    { ...game.account, cash: Math.max(0, cash) });
  const writes: ChapterProgress[] = [];
  const inputs: (LifeInput | undefined)[] = [];
  const session = playingSession(game, { ...initial, facts: [], startCash: cash, account: game.account, appearance }, vi.fn(),
    async (_expected, next, _restart, input) => {
      writes.push(next);
      inputs.push(input);
      return { ok: true, progress: next };
    });
  return { session, writes, inputs };
}

it('다섯 나이를 실제 계좌로 시작해 1년 뒤 최종가에 정리하고, 은퇴 뒤 월급 없이 완주한다', async () => {
  const appearance = { hair: 'short', face: 'rounded' } as const;
  let { session } = start(5_000_000, appearance);
  let wardrobe: typeof DEFAULT_WARDROBE = { hair: 'brown', outfit: 'suit', bottom: 'jeans', accessory: 'scarf' };
  const paidOutfit = 'sage-sweatshirt';
  const owned = [paidOutfit];
  expect(await session.game.commands!.wear(wardrobe)).toBe(true);
  session.game.clock.speed = 2;
  const dates = [
    ['2026-01-12', '2027-01-11'], ['2032-01-12', '2033-01-11'], ['2042-01-13', '2043-01-12'],
    ['2052-01-08', '2053-01-07'], ['2064-01-14', '2065-01-13'],
  ] as const;
  for (const [index, age] of LIFE_AGES.entries()) {
    const [entryDate, lastDate] = dates[index]!;
    const { game } = session;
    expect(game.life?.age).toBe(age);
    expect(game.appearance).toEqual(appearance);
    expect(game.wardrobe).toEqual(wardrobe);
    expect(game.ownedWardrobe).toEqual(age > 35 ? owned : []);
    if (age === 35) {
      const purchased = await game.commands!.buyWardrobeItem(paidOutfit);
      expect(purchased).toMatchObject({ ok: true });
      wardrobe = { ...wardrobe, outfit: paidOutfit };
      expect(await game.commands!.wear(wardrobe)).toBe(true);
    }
    expect(game.clock.speed).toBe(2);
    expect(game.world.calendar.dateOf(game.account.startDay)).toBe(entryDate);
    const bought = buy(game.account, game.world, { day: game.account.startDay, minute: 600 }, 'mirae-chips', 1, 'cash', CHAPTER_TRADE_RULES);
    expect(bought.ok).toBe(true);
    skipMinutes(game, (TIME.forcedSleepMinute - TIME.wakeMinute) * 265);
    const at = tick(game);
    expect(game.world.calendar.dateOf(at.day)).toBe(lastDate);
    expect(at.minute).toBe(TIME.afterClose);
    const finalPrice = game.world.price('mirae-chips', at);
    const result = await session.finishLife();
    if (!result.ok) throw Error(String(session.game.life?.age) + result.reason);
    expect(isChapterProgress(result.stage.progress)).toBe(true);
    expect(result.stage.progress.appearance).toEqual(appearance);
    expect(result.stage.progress.wardrobe).toEqual(wardrobe);
    expect(result.stage.progress.ownedWardrobe ?? []).toEqual(age >= 35 ? owned : []);
    if (age === 35) {
      expect(result.stage.progress.account.ledger).toContainEqual(expect.objectContaining({
        kind: 'wardrobePurchase', wardrobeItem: 'sage-sweatshirt', amount: -25_000,
      }));
    }
    expect(result.stage.progress).toMatchObject({ settlement: { annual: true, date: lastDate,
      quote: { at, sales: [{ price: finalPrice }] } } });
    expect(game.account.ledger.some(e => e.kind === 'salary')).toBe(age !== 67);
    if (age === 67) {
      const ending = endingFor(result.stage)!;
      expect(ending.chapters.map(c => c.age)).toEqual(LIFE_AGES);
      expect(ending.facts.map(f => f.id).sort()).toEqual([
        'blind-date-offer-missed', 'career.retired', HOUSEHOLD_FINAL, 'reunion-offer:missed', 'running-offer:missed',
      ]);
      expect(ending.facts.at(-1)?.text).toContain('마지막 주에 직접 체결한 주문은 없었다.');
      expect(ending.chapters.map(c => c.date)).toEqual(dates.map(([, lastDate]) => lastDate));
      return;
    }
    const arrived = await enterNextAge(result.stage);
    if (!arrived.ok) throw Error(arrived.reason);
    expect(arrived.stage.progress.appearance).toEqual(appearance);
    expect(arrived.stage.progress.ownedWardrobe ?? []).toEqual(age >= 35 ? owned : []);
    expect(arrived.stage.progress.startCash).toBe(result.stage.progress.account.cash);
    const started = await arrived.stage.start();
    if (!started.ok) throw Error(started.reason);
    session = started.session;
  }
}, 180_000);

it('적자로 시작한 판도 기한에 정산한 잔액으로 다음 장에 간다', async () => {
  const { session } = start(-30_000_000);
  const { game } = session;
  expect(game.appearance).toBeUndefined();
  expect(game.wardrobe).toEqual(DEFAULT_WARDROBE);
  expect(await session.finishLife()).toEqual({ ok: false, reason: 'beforeDeadline' });
  game.clock.game = game.life!.deadline;
  const result = await session.finishLife();
  if (!result.ok) throw Error(String(session.game.life?.age) + result.reason);
  expect(result.stage.progress.account.cash).toBeLessThan(0);
  const arrival = await enterNextAge(result.stage);
  if (!arrival.ok) throw Error(arrival.reason);
  expect(arrival.stage.progress.startCash).toBe(result.stage.progress.account.cash);
});

it('착용과 일반 저장을 연달아 해도 옷과 실제 계좌 기록을 각각 한 번 저장한다', async () => {
  const { session, writes } = start(5_000_000);
  const { game } = session;
  const wardrobe = { hair: 'brown', outfit: 'cardigan', bottom: 'chinos', accessory: 'none' } as const;
  const at = { day: game.account.startDay, minute: TIME.preOpen + 15 };
  const order = game.commands!.trade({ stock: 'mirae-chips', side: 'buy', qty: 1, pay: 'cash', at });
  const dress = game.commands!.wear(wardrobe);
  const repeat = game.commands!.wear(wardrobe);
  const save = game.persist!();
  expect(await order).toMatchObject({ ok: true });
  expect(await Promise.all([dress, repeat, save])).toEqual([true, true, true]);
  expect(writes.map(({ revision, wardrobe: clothes }) => [revision, clothes])).toEqual([
    [1, undefined], [2, wardrobe], [3, wardrobe],
  ]);
  expect(writes[1]!.account).toEqual(writes[0]!.account);
  expect(game.account.ledger.filter(entry => entry.kind === 'buy')).toHaveLength(1);
  expect(game.wardrobe).toEqual(wardrobe);

  const hairChanged = { ...wardrobe, hair: 'black' } as const;
  const bottomChanged = { ...hairChanged, bottom: 'slacks' } as const;
  expect(await game.commands!.wear(hairChanged)).toBe(true);
  expect(await game.commands!.wear(bottomChanged)).toBe(true);
  expect(writes.slice(3).map(({ wardrobe: clothes }) => clothes)).toEqual([hairChanged, bottomChanged]);
  expect(game.wardrobe).toEqual(bottomChanged);
});

it('상점은 나이별로 누적되고 잔액·구매 조건·착용 소유권을 검사한다', async () => {
  expect(LIFE_AGES.map(age => wardrobeShopItems(age).length)).toEqual([0, 3, 6, 9, 12]);
  const item = 'sage-sweatshirt';
  const wardrobe = { ...DEFAULT_WARDROBE, outfit: item } as const;
  const early = start(100_000);
  expect(await early.session.game.commands!.buyWardrobeItem(item)).toEqual({ ok: false, reason: 'locked' });
  expect(early.writes).toHaveLength(0);

  const { session, writes, inputs } = start(100_000, undefined, 35);
  const { game } = session;
  const commands = game.commands!;
  const at = now(game);
  sync(game.account, game.world, at);
  expect(await commands.buyWardrobeItem('olive-windbreaker')).toEqual({ ok: false, reason: 'locked' });
  expect(await commands.wear(wardrobe)).toBe(false);
  game.account.cash = 24_999;
  const before = structuredClone(game.account);
  expect(await commands.buyWardrobeItem(item)).toEqual({ ok: false, reason: 'insufficientCash' });
  expect(game.account).toEqual(before);
  expect(writes).toHaveLength(0);

  game.account.cash = 25_000;
  const clock = structuredClone(game.clock);
  const purchase = commands.buyWardrobeItem(item);
  const duplicate = commands.buyWardrobeItem(item);
  expect(game.ownedWardrobe).toEqual([]);
  expect(await purchase).toMatchObject({ ok: true, item: { id: item, price: 25_000 } });
  expect(await duplicate).toEqual({ ok: false, reason: 'alreadyOwned' });
  expect(game.clock).toEqual(clock);
  expect(game.account.cash).toBe(0);
  expect(game.ownedWardrobe).toEqual([item]);
  expect(game.wardrobe).toEqual(DEFAULT_WARDROBE);
  expect(inputs).toEqual([{ kind: 'wardrobePurchase', at: game.account.at, item }]);
  expect(writes).toHaveLength(1);
  expect(monthBudget(game.account, game.world.calendar, at).wardrobePurchases).toEqual([
    { item, label: '세이지 맨투맨', date: firstMarket.entryDate, amount: -25_000 },
  ]);

  expect(await commands.wear(wardrobe)).toBe(true);
  expect(game.wardrobe).toEqual(wardrobe);
  expect(writes.at(-1)).toMatchObject({ wardrobe, ownedWardrobe: [item], account: { cash: 0 } });
  expect(writes.at(-1)!.account.ledger.filter(entry => entry.kind === 'wardrobePurchase')).toHaveLength(1);
  expect(game.account.flow).toBe(before.flow - 25_000);
  expect(investProfit(game.account, game.world, at).amount).toBe(0);
});

it.each(['conflict', 'storageFailure'] as const)('구매 저장 실패(%s)는 확정 보유나 추가 차감을 남기지 않는다', async reason => {
  const makeGame = () => newGame('봄', firstMarket.entryDate);
  const baseline = makeGame();
  // 실제로 흐른 시간에 맞추면 느린 컴퓨터에서 계좌 시각이 구매 시각을 앞지를 수 있다.
  sync(baseline.account, baseline.world, baseline.clock.game);
  const initial = createChapterProgress('shop-test', { market: firstMarket, age: 35, target: 0 }, baseline.account);
  let saved = initial;
  const onProblem = vi.fn();
  const write: typeof chapterStore.saveChapter = async (expected, next) => {
    if (!expected || !sameChapterCursor(saved, expected)) return { ok: false, reason: 'conflict' };
    saved = next;
    return { ok: true, progress: next };
  };
  const player = playingSession({ ...makeGame(), account: structuredClone(baseline.account) }, initial, vi.fn(), write);
  const otherGame = { ...makeGame(), account: structuredClone(baseline.account) };
  const other = playingSession(otherGame, initial, onProblem,
    reason === 'conflict' ? write : async () => ({ ok: false, reason }));
  const item = 'beige-cap';
  if (reason === 'conflict') expect(await player.game.commands!.buyWardrobeItem(item)).toMatchObject({ ok: true });

  expect(await other.game.commands!.buyWardrobeItem(item)).toEqual({ ok: false, reason });
  expect(onProblem).toHaveBeenCalledWith(reason);
  expect(otherGame.account).toEqual(baseline.account);
  expect(otherGame.ownedWardrobe).toEqual([]);
  expect(saved.ownedWardrobe ?? []).toEqual(reason === 'conflict' ? [item] : []);
  expect(saved.account.ledger.filter(entry => entry.kind === 'wardrobePurchase')).toHaveLength(reason === 'conflict' ? 1 : 0);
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

it('실제 매매 수익이 20%를 넘어도 마지막 거래일 19:59까지 기존 장을 유지하고 20시에 한 번만 정산한다', async () => {
  const { session, writes } = start(5_000_000);
  const { game } = session;
  const firstTrade = { day: game.account.startDay, minute: 600 };
  const price = vi.spyOn(game.world, 'price').mockReturnValue(2_000_000);
  try {
    expect(buy(game.account, game.world, firstTrade, 'mirae-chips', 1, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    price.mockReturnValue(3_100_000);
    expect(sell(game.account, game.world, { ...firstTrade, minute: 601 }, 'mirae-chips', 1, CHAPTER_TRADE_RULES).ok).toBe(true);
  } finally { price.mockRestore(); }
  expect(investProfit(game.account, game.world, firstTrade).amount).toBe(1_100_000);

  const deadline = game.life!.deadline;
  game.clock.game = { ...deadline, minute: deadline.minute - 1 };
  game.clock.real = Date.now();
  const account = structuredClone(game.account);
  const early = { ok: false, reason: 'beforeDeadline' };
  expect(await session.status()).toEqual(early);
  expect(await session.advance()).toEqual(early);
  expect(await session.finishLife()).toEqual(early);
  expect(session.cursor()).toMatchObject({ phase: 'playing', revision: 0 });
  expect(game.account).toEqual(account);
  expect(writes).toHaveLength(0);

  game.clock.game = deadline;
  game.clock.real = Date.now();
  expect(await session.finishLife()).toMatchObject({
    ok: true, stage: { phase: 'choice', progress: { account: { realized: 1_100_000 },
      settlement: { annual: true, reason: 'deadline', quote: { at: deadline } } } },
  });
  expect(await session.finishLife()).toEqual({ ok: false, reason: 'wrongPhase' });
  expect(writes).toHaveLength(1);
}, 120_000);

it.each(['goal', 'deadline'] as const)('과거 %s 정산의 선택과 도착을 이어 열어 다시 정산하지 않는다', async reason => {
  const game = newGame('이전 저장', firstMarket.entryDate);
  const initial = createChapterProgress('early-save', { market: firstMarket, age: 29, target: 1_000_000 }, game.account);
  const legacy = playingSession(game, initial, vi.fn(), async (_expected, next) => ({ ok: true, progress: next }));
  if (reason === 'deadline') {
    game.clock.game = { day: game.account.startDay + 9, minute: TIME.afterClose };
    game.clock.real = Date.now();
  }
  const settled = await legacy.advance();
  if (!settled.ok || settled.stage.progress.phase !== 'choice') throw Error('과거 정산 자료 생성 실패');
  const savedChoice = { ...settled.stage.progress, facts: [], settlement: { ...settled.stage.progress.settlement, reason } };
  expect(isChapterProgress(savedChoice)).toBe(true);
  const load = vi.spyOn(chapterStore, 'loadChapter').mockResolvedValue({ ok: true, progress: savedChoice });
  const write = vi.spyOn(chapterStore, 'saveChapter').mockImplementation(async (_expected, next) => ({ ok: true, progress: next }));
  try {
    const resumedChoice = await resumeChapterStage(vi.fn(), undefined, true);
    if (!resumedChoice.ok || resumedChoice.stage?.phase !== 'choice') throw Error('과거 선택 복귀 실패');
    expect(resumedChoice.stage.progress).toEqual(savedChoice);
    expect(write).not.toHaveBeenCalled();

    const arrived = await enterNextAge(resumedChoice.stage);
    if (!arrived.ok) throw Error(arrived.reason);
    expect(arrived.stage.progress.history[0]).toMatchObject(savedChoice.settlement);
    expect(arrived.stage.progress.startCash).toBe(savedChoice.settlement.quote.cashAfter);
    expect(write).toHaveBeenCalledTimes(1);
    load.mockResolvedValue({ ok: true, progress: arrived.stage.progress });

    const resumedArrival = await resumeChapterStage(vi.fn(), undefined, true);
    if (!resumedArrival.ok || resumedArrival.stage?.phase !== 'arrival') throw Error('과거 도착 복귀 실패');
    expect(write).toHaveBeenCalledTimes(1);
    expect(resumedArrival.stage.progress.history[0]).toMatchObject(savedChoice.settlement);
    expect(await resumedArrival.stage.start()).toMatchObject({ ok: true, session: { game: { life: { age: 35 } } } });
    expect(write).toHaveBeenCalledTimes(2);
  } finally {
    load.mockRestore();
    write.mockRestore();
  }
});

it('2029년 검수용 저장의 두 번째 장을 복구해 구 시세 규격으로 45세를 시작한다', async () => {
  const original = openChapterMarket(firstMarket, HOLIDAYS);
  const firstGame = newGame('이전 검수 저장', firstMarket.entryDate, original.world);
  const first = createChapterProgress('old-review', { market: firstMarket, age: 29, target: 0 }, firstGame.account);
  const firstSettlement = advanceChapter(first, original, firstGame.clock.game);
  if (!firstSettlement.ok) throw Error(firstSettlement.reason);

  const { seed, startDate, entryDate } = ARRIVAL_TEST_MARKET;
  const candidateMarket = { seed, startDate, entryDate, dataVersion: chapterMarketVersion(seed, startDate, HOLIDAYS) };
  const candidate = openChapterMarket(candidateMarket, HOLIDAYS);
  const oldGame = newGame(firstGame.name, entryDate, candidate.world);
  oldGame.clock.speed = 4;
  const oldArrival = chooseChapterLife(firstSettlement.next, { id: 'one', cost: 0 }, cash => {
    oldGame.account.cash = oldGame.account.base = cash;
    return { ...candidate, market: candidateMarket, age: 32, target: 0, account: oldGame.account };
  });
  if (!oldArrival.ok) throw Error(oldArrival.reason);
  const oldPlaying = startArrivedChapter(oldArrival.next);
  if (!oldPlaying.ok) throw Error(oldPlaying.reason);
  const oldSettlement = advanceChapter(oldPlaying.next, candidate, oldGame.clock.game);
  if (!oldSettlement.ok) throw Error(oldSettlement.reason);

  const savedChoice = { ...oldSettlement.next, play: playState(oldGame) };
  const load = vi.spyOn(chapterStore, 'loadChapter').mockResolvedValue({ ok: true, progress: savedChoice });
  const write = vi.spyOn(chapterStore, 'saveChapter').mockImplementation(async (_cursor, next) => ({ ok: true, progress: next }));
  try {
    const resumed = await resumeChapterStage(vi.fn(), undefined, true);
    if (!resumed.ok || resumed.stage?.phase !== 'choice') throw Error('검수용 정산 복구 실패');
    expect(resumed.stage.progress.age).toBe(35);
    const arrived = await enterNextAge(resumed.stage);
    if (!arrived.ok) throw Error(arrived.reason);
    const next = arrived.stage.progress as ChapterProgress & { play: ReturnType<typeof playState> };
    expect(next).toMatchObject({ age: 45, chapter: 3, startCash: oldSettlement.next.account.cash,
      market: { entryDate: '2042-01-13' }, play: { clock: { speed: 2 } } });
    expect(next.market.dataVersion).toBe(chapterMarketVersion(next.market.seed, next.market.startDate, HOLIDAYS));
    expect(next.history[1]?.market).toEqual(candidateMarket);
    const oldNext = { ...next, play: { ...next.play, clock: { ...next.play.clock, speed: 5 } } };
    load.mockResolvedValue({ ok: true, progress: oldNext });
    const restored = await resumeChapterStage(vi.fn(), undefined, true);
    if (!restored.ok || restored.stage?.phase !== 'arrival') throw Error('이전 장 도착 복구 실패');
    expect(await restored.stage.start()).toMatchObject({ ok: true, session: { game: { life: { age: 45 }, clock: { speed: 2 } } } });
    expect(write.mock.calls[1]![3]).toMatchObject({ kind: 'start', speed: 2 });
    expect(write).toHaveBeenCalledTimes(2);
  } finally {
    load.mockRestore();
    write.mockRestore();
  }
});

it('기한 전 계좌로 오래 비운 판은 1주년 직전 거래일 20시까지만 장부를 반영한다', async () => {
  const { session } = start(5_000_000);
  const { game } = session;
  game.clock.real -= 365 * 24 * 60 * 60_000;
  const result = await session.finishLife();
  if (!result.ok) throw Error(result.reason);
  const p = result.stage.progress;
  expect(p).toMatchObject({ settlement: { annual: true, reason: 'deadline', date: '2027-01-11',
    quote: { at: game.life!.deadline } } });
  expect(p.account.days.at(-1)).toMatchObject({ date: '2027-01-11', day: game.life!.deadline.day });
  expect(p.account.livingPaidThrough).toBe(game.world.calendar.epochDayOf(game.life!.deadline.day));
});

it('기한 도입 전에 이미 저장된 이후 거래는 마지막 실제 계좌 시점에서 정리한다', async () => {
  const { game } = start(5_000_000).session;
  const initial = createChapterProgress('legacy-late', { market: firstMarket, age: 29, target: 5_020_000 }, game.account);
  const actual = { day: game.life!.deadline.day + 1, minute: 10 * 60 };
  delete game.life;
  expect(buy(game.account, game.world, actual, 'mirae-chips', 2, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
  const session = playingSession(game, { ...initial, account: game.account, facts: [], target: 1_000_000 }, vi.fn(),
    async (_expected, next) => ({ ok: true, progress: next }));
  const result = await session.finishLife();
  if (!result.ok) throw Error(result.reason);
  expect(result.stage.progress).toMatchObject({ settlement: { reason: 'deadline', quote: { at: actual, sales: [{ qty: 2 }] } } });
});

it('열흘 기한 전에 저장한 진행 중 계좌를 1년으로 연장하고 기존 거래를 보존한다', async () => {
  const game = newGame('이전 저장', firstMarket.entryDate);
  const tradeAt = { day: game.account.startDay, minute: TIME.regularOpen };
  expect(buy(game.account, game.world, tradeAt, 'mirae-chips', 2, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
  game.clock.game = { day: game.account.startDay + 9, minute: TIME.afterClose };
  game.clock.speed = 4;
  game.clock.real = Date.now() - 30 * 60_000;
  const initial = createChapterProgress('old-playing', { market: firstMarket, age: 29, target: 0 }, game.account);
  const old = { ...initial, facts: [], play: playState(game) };
  const load = vi.spyOn(chapterStore, 'loadChapter').mockResolvedValue({ ok: true, progress: old });
  const write = vi.spyOn(chapterStore, 'saveChapter').mockImplementation(async (_cursor, next) => ({ ok: true, progress: next }));
  try {
    const resumed = await resumeChapterStage(vi.fn(), undefined, true);
    if (!resumed.ok || resumed.stage?.phase !== 'playing') throw Error('이전 진행 복귀 실패');
    const restored = resumed.stage.game;
    expect(restored.world.calendar.dateOf(restored.life!.deadline.day)).toBe('2027-01-11');
    expect(restored.clock.game.day).toBe(game.clock.game.day);
    expect(restored.clock.game.minute - game.clock.game.minute).toBeCloseTo(120, 0);
    expect(now(restored, restored.clock.real + 1_000).minute - restored.clock.game.minute).toBeCloseTo(2);
    expect(restored.account.holdings).toEqual(old.account.holdings);
    expect(restored.account.ledger.filter(e => e.kind === 'buy')).toEqual(old.account.ledger.filter(e => e.kind === 'buy'));
    expect(restored.account).toMatchObject({ at: restored.clock.game, lifeEventAge: 29, lifeEventDays: 245 });
    expect(await resumed.stage.finishLife()).toEqual({ ok: false, reason: 'beforeDeadline' });
    expect(write).toHaveBeenCalledTimes(2);
    const upgraded = write.mock.calls[0]![1];
    expect(upgraded).toMatchObject({ account: old.account, revision: old.revision + 1 });
    expect(write.mock.calls[0]![3]).toMatchObject({ kind: 'clockUpgrade', at: restored.clock.game });
    const migrated = write.mock.calls[1]![1];
    expect(migrated).toMatchObject({ account: restored.account, revision: old.revision + 2 });
    expect(write.mock.calls[1]![3]).toEqual({ kind: 'speed', at: restored.clock.game, speed: 2, migration: true });
    load.mockResolvedValue({ ok: true, progress: migrated });
    const again = await resumeChapterStage(vi.fn(), undefined, true);
    if (!again.ok || again.stage?.phase !== 'playing') throw Error('전환된 시계 복귀 실패');
    expect(again.stage.game.clock).toEqual(restored.clock);
    expect(write).toHaveBeenCalledTimes(2);
  } finally {
    load.mockRestore();
    write.mockRestore();
  }
});

it.each([3, 4, 5])('%i배로 지난 장 마감과 밤을 정산한 다음 2배로 이어간다', async speed => {
  const market = openChapterMarket(firstMarket, HOLIDAYS);
  const game = newGame('이전 배속', firstMarket.entryDate, market.world);
  const startDay = game.account.startDay;
  const trade = buy(game.account, game.world, { day: startDay, minute: TIME.regularOpen }, 'mirae-chips', 1, 'cash', CHAPTER_TRADE_RULES);
  expect(trade.ok).toBe(true);
  const before = { day: startDay, minute: TIME.afterClose - 20 };
  const at = { day: startDay + 1, minute: TIME.preOpen };
  const real = 1_800_000_000_000;
  const elapsed = TIME.forcedSleepMinute - before.minute + at.minute - TIME.wakeMinute;
  game.clock = { game: before, real: real - elapsed * 1_000 / speed, speed, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
  const progress = createChapterProgress('old-speed', { market: firstMarket, age: 29, target: 0 }, game.account);
  const old = { ...progress, facts: [], play: playState(game) };
  const expected = structuredClone(game.account);
  expected.lifeEventAge = 29;
  expected.lifeEventDays = 245;
  sync(expected, market.world, at);
  const date = vi.spyOn(Date, 'now').mockReturnValue(real);
  const load = vi.spyOn(chapterStore, 'loadChapter').mockResolvedValue({ ok: true, progress: old });
  const write = vi.spyOn(chapterStore, 'saveChapter').mockImplementation(async (_cursor, next) => ({ ok: true, progress: next }));
  try {
    const resumed = await resumeChapterStage(vi.fn(), undefined, true);
    if (!resumed.ok || resumed.stage?.phase !== 'playing') throw Error('이전 배속 복구 실패');
    const restored = resumed.stage.game;
    expect(restored.clock.speed).toBe(2);
    expect(restored.clock.game.day).toBe(at.day);
    expect(restored.clock.game.minute).toBeCloseTo(at.minute, 6);
    expect(now(restored, real + 3_000).minute).toBeCloseTo(at.minute + 6, 6);
    expect(restored.account.cash).toBe(expected.cash);
    expect(restored.account.ledger).toEqual(expected.ledger);
    expect(restored.account.days).toEqual(expected.days);
    expect(restored.account.holdings).toEqual(expected.holdings);
    expect(restored.world.price('mirae-chips', at)).toEqual(market.world.price('mirae-chips', at));
    expect(write).toHaveBeenCalledTimes(1);
    expect(write.mock.calls[0]![3]).toMatchObject({ kind: 'speed', at: restored.clock.game, speed: 2, migration: true });
  } finally {
    date.mockRestore();
    load.mockRestore();
    write.mockRestore();
  }
});

it('나가기 저장이 일시적으로 실패하면 같은 판에서 다시 저장한다', async () => {
  const market = openChapterMarket(firstMarket, HOLIDAYS);
  const game = newGame('재시도', firstMarket.entryDate, market.world);
  game.clock = { ...game.clock, game: { day: game.account.startDay, minute: TIME.afterClose }, real: Date.now(), speed: 2 };
  const progress = createChapterProgress('exit-retry', { market: firstMarket, age: 29, target: 0 }, game.account);
  const onProblem = vi.fn();
  const write = vi.spyOn(chapterStore, 'saveChapter').mockResolvedValueOnce({ ok: false, reason: 'storageFailure' })
    .mockImplementation(async (_cursor, next) => ({ ok: true, progress: next }));
  try {
    const initial = { ...progress, facts: [], play: playState(game) };
    const session = playingSession(game, initial, onProblem);
    expect(await session.flush()).toBe(false);
    expect(onProblem).not.toHaveBeenCalled();
    expect(session.cursor().revision).toBe(progress.revision);
    expect(await session.flush()).toBe(true);
    expect(session.cursor().revision).toBe(progress.revision + 1);
    expect(write.mock.calls[1]![1]).toMatchObject({ account: { days: game.account.days, cash: game.account.cash } });
    expect(game.account.days).toHaveLength(1);
    expect(game.clock.speed).toBe(2);
  } finally {
    write.mockRestore();
  }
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
