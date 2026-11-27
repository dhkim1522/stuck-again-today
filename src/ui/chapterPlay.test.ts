import { expect, it, vi } from 'vitest';
import { COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE } from '../data/lifeCards.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { TIME } from '../data/time.ts';
import { createChapterProgress, type ChapterProgress } from '../engine/chapterProgress.ts';
import { buy, sell, sync } from '../engine/player.ts';
import type { saveChapter } from './chapterStore.ts';

vi.stubGlobal('location', { hash: '' });
const { newGame, save } = await import('./game.ts');
const { playingSession } = await import('./chapterPlay.ts');

function fixture() {
  const { seed, startDate, entryDate, age, target } = FIRST_CHAPTER;
  const game = newGame('검수', entryDate);
  const initial = createChapterProgress('test-run', { age, target, market: { seed, startDate, entryDate, dataVersion: 'v1' } }, game.account);
  return { game, initial, at: { day: game.account.startDay, minute: 600 } };
}

it('1월 13일 20시에 순자산과 정리금은 모두 애프터 최종가로 평가한다', async () => {
  const { game, initial } = fixture();
  initial.target = 5_050_000;
  game.account.firstDayDinner = true;
  game.account.firstWeekStories = true;
  const first = game.account.startDay;
  expect(buy(game.account, game.world, { day: first, minute: 570 }, 'mirae-chips', 30).ok).toBe(true);
  game.clock.game = { day: first + 1, minute: 1200 };
  game.clock.real = Date.now();
  const write = vi.fn<typeof saveChapter>();
  const session = playingSession(game, initial, vi.fn(), write);
  const original = structuredClone(game.account);
  const status = await session.status();
  expect(status).toMatchObject({
    ok: true, date: '2026-01-13', at: { day: first + 1 }, target: 5_050_000, netWorth: 5_052_000,
    settlement: { ok: true, cashAfter: 5_052_000 },
  });
  expect(status.ok && Math.floor(status.at.minute)).toBe(1200);
  expect(game.account).toEqual(original);
  expect(session.cursor().revision).toBe(0);
  expect(write).not.toHaveBeenCalled();
});

it('20시 하한가 종목의 정리 견적과 저장된 확정 금액이 일치한다', async () => {
  const { game, initial } = fixture();
  initial.target = 0;
  const day = game.world.calendar.indexOf('2026-01-22');
  const at = { day, minute: TIME.afterClose };
  const stock = 'geongangjeup-nara';
  const price = game.world.price(stock, at);
  expect(price).toBe(game.world.day(day).stocks[stock]!.lower);
  game.account.holdings[stock] = { qty: 1, avg: 1_500 };
  game.clock.game = at;
  game.clock.real = Date.now();
  const write = vi.fn<typeof saveChapter>().mockImplementation(async (_cursor, progress) => ({ ok: true, progress }));
  const session = playingSession(game, initial, vi.fn(), write);

  const preview = await session.status();
  expect(preview).toMatchObject({ ok: true, settlement: { ok: true } });
  if (!preview.ok || !preview.settlement.ok) throw new Error('정리 금액을 확인할 수 없어요.');
  expect(write).not.toHaveBeenCalled();
  const confirmed = await session.advance();
  expect(confirmed).toMatchObject({ ok: true, stage: { phase: 'choice', progress: {
    account: { holdings: {}, cash: preview.settlement.cashAfter },
    settlement: { quote: { sales: [{ stock, qty: 1, price }] } },
  } } });
  expect(write).toHaveBeenCalledTimes(1);
});

it('기다리는 동안 계좌가 다시 바뀌어도 주문별 스냅샷과 저장 순번이 일치한다', async () => {
  const { game, initial, at } = fixture();
  const writes: ChapterProgress[] = [];
  const write: typeof saveChapter = async (cursor, next) => {
    expect(cursor?.revision).toBe(writes.length);
    writes.push(next);
    return { ok: true, progress: next };
  };
  const session = playingSession(game, initial, vi.fn(), write);
  const id = 'hanbit-semi';
  expect(buy(game.account, game.world, at, id, 2).ok).toBe(true);
  const first = save(game);
  expect(sell(game.account, game.world, at, id, 1).ok).toBe(true);
  const second = save(game);
  expect(await Promise.all([first, second])).toEqual([true, true]);
  expect(writes.map(p => p.account.holdings[id]?.qty)).toEqual([2, 1]);
  expect(session.cursor().revision).toBe(2);
});

it.each(['conflict', 'storageFailure'] as const)('%s 뒤에는 대기 중이던 변경과 후속 쓰기를 중단한다', async reason => {
  const { game, initial } = fixture();
  const failed = vi.fn();
  const write = vi.fn<typeof saveChapter>().mockResolvedValue({ ok: false, reason });
  const session = playingSession(game, initial, failed, write);
  expect(await Promise.all([save(game), save(game), session.status()])).toEqual([false, false, { ok: false, reason }]);
  expect(await save(game)).toBe(false);
  expect(write).toHaveBeenCalledTimes(1);
  expect(failed).toHaveBeenCalledExactlyOnceWith(reason);
  expect(session.cursor().revision).toBe(0);
});

it.each([true, false])('표시 뒤 시세가 바뀌면 클릭 당시 목표 충족 여부(%s)로 한 번에 전환한다', async meetsTarget => {
  const { initial, game, at } = fixture();
  const stock = 'hanbit-semi';
  game.clock.game = at;
  game.clock.real = Date.now();
  expect(buy(game.account, game.world, at, stock, 1).ok).toBe(true);
  const price = game.world.price(stock, at);
  initial.target = game.account.cash + price - 1;
  const writes: ChapterProgress[] = [];
  const session = playingSession(game, initial, vi.fn(), async (cursor, next) => {
    expect(cursor?.revision).toBe(writes.length);
    writes.push(next);
    return { ok: true, progress: next };
  });
  const mock = vi.spyOn(game.world, 'price').mockReturnValue(price);
  try {
    expect(await session.status()).toMatchObject({ settlement: { ok: true } });
    const selectedPrice = price + (meetsTarget ? 100 : -100);
    mock.mockRestore();
    const selected = { ...at, minute: at.minute + 10 };
    game.clock.game = selected;
    game.clock.real = Date.now();
    // 시장은 시각별로 불변이다. 저장을 기다리는 사이에는 플레이 시계와 계좌가 움직일 수 있다.
    vi.spyOn(game.world, 'price').mockImplementation((_stock, t) => Math.floor(t.minute) === selected.minute ? selectedPrice : price);
    const original = structuredClone(game.account);
    const saving = save(game);
    const advancing = session.advance();
    const repeated = session.advance();
    game.clock.game = { ...at, minute: at.minute + 20 };
    game.account.cash += 10_000;
    expect(await saving).toBe(true);
    if (meetsTarget) {
      expect(await advancing).toMatchObject({ ok: true, stage: { phase: 'choice', progress: {
        account: { cash: original.cash + selectedPrice, holdings: {} }, settlement: { quote: { sales: [{ price: selectedPrice }] } },
      } } });
      expect(await repeated).toMatchObject({ reason: 'wrongPhase' });
      expect(writes.map(p => p.phase)).toEqual(['playing', 'choice']);
    } else {
      expect(await advancing).toMatchObject({ reason: 'belowTarget', quote: { cashAfter: original.cash + selectedPrice } });
      expect(await repeated).toMatchObject({ reason: 'belowTarget' });
      expect(writes).toHaveLength(1);
      expect(writes[0]!.account).toEqual(original);
      expect(game.account.holdings).toEqual(original.holdings);
    }
  } finally {
    vi.restoreAllMocks();
  }
});

it('속보 주문은 판단과 장부를 한 번 쓰고 저장 대기 중 바뀐 계좌와 열람 기록을 유지한다', async () => {
  const { game, initial, at } = fixture();
  const write = vi.fn<typeof saveChapter>().mockImplementation(async (_cursor, progress) => ({ ok: true, progress }));
  const session = playingSession(game, initial, vi.fn(), write);
  const item = game.world.day(at.day).news.find(n => n.stock)!;
  const stock = item.stock!;
  const order = { side: 'buy', stock, qty: 1, pay: 'cash', at, news: { day: at.day, item } } as const;
  expect(await game.commands!.trade({ ...order, qty: 0 })).toEqual({ ok: false, reason: 'badQty' });
  expect(write).not.toHaveBeenCalled();

  const bought = game.commands!.trade(order);
  game.seen.push(item.id);
  const sold = game.commands!.trade({ ...order, side: 'sell', at: { ...at, minute: at.minute + 1 } });
  expect(await bought).toMatchObject({ ok: true, qty: 1, price: game.world.price(stock, at) });
  expect(await sold).toMatchObject({ ok: true, qty: 1 });
  expect(write).toHaveBeenCalledTimes(2);
  expect(write.mock.calls.map(call => call[3])).toEqual([
    { kind: 'buy', at, stock, qty: 1 }, { kind: 'sell', at: { ...at, minute: at.minute + 1 }, stock, qty: 1 },
  ]);
  const [first, second] = write.mock.calls.map(([, next]) => next);
  expect(first).toMatchObject({ account: { holdings: { [stock]: { qty: 1 } } },
    play: { calls: [{ news: item.id, kind: 'buy', done: true }], seen: [] } });
  expect(second).toMatchObject({ account: { holdings: {} },
    play: { calls: [{ news: item.id, kind: 'sell', done: true }], seen: [item.id] } });
  expect(game.account.ledger.filter(e => e.stock === stock).map(e => e.kind)).toEqual(['buy', 'sell']);
  expect(session.cursor().revision).toBe(2);
});

it.each(['storageFailure', 'conflict'] as const)('생활 선택 저장 %s 시 비용·시각·사실을 마지막 확정 상태로 복구한다', async reason => {
  const { initial, game } = fixture();
  game.account.firstDayDinner = true;
  const day = game.account.startDay;
  game.clock.game = { day, minute: COWORKER_DINNER_MINUTE };
  game.clock.real = Date.now();
  sync(game.account, game.world, game.clock.game);
  const card = game.account.cards.find(c => c.card === COWORKER_DINNER_ID)!;
  const failed = vi.fn();
  const write = vi.fn<typeof saveChapter>()
    .mockImplementationOnce(async (_cursor, progress) => ({ ok: true, progress }))
    .mockResolvedValue({ ok: false, reason });
  playingSession(game, { ...initial, facts: [] }, failed, write);
  expect(await save(game)).toBe(true);
  const account = structuredClone(game.account);
  const clock = structuredClone(game.clock);
  const decision = { kind: 'card', key: card.key, pick: 0 } as const;
  const receipt = game.commands!.decide(decision);
  const duplicate = game.commands!.decide(decision);
  expect(await Promise.all([receipt, duplicate])).toEqual([undefined, undefined]);
  expect(write).toHaveBeenCalledTimes(2);
  const attempted = write.mock.calls[1]![1];
  expect(attempted.account.ledger.filter(e => e.card === COWORKER_DINNER_ID && e.amount === -28_000)).toHaveLength(1);
  expect(attempted).toMatchObject({ facts: [{ id: 'life-card-' + card.key }], play: { clock: { game: { day, minute: expect.closeTo(TIME.afterClose, 1) } } } });
  expect(game.account).toEqual(account);
  expect(game.clock).toEqual(clock);
  expect(game.life!.facts).toEqual([]);
  expect(failed).toHaveBeenCalledExactlyOnceWith(reason);
  expect(await game.commands!.decide(decision)).toBeUndefined();
  expect(write).toHaveBeenCalledTimes(2);
});

it('기한 직전 주문은 정산에 한 번만 포함하고 정산을 시작한 뒤에는 새 주문을 받지 않는다', async () => {
  const { game, initial } = fixture();
  const write = vi.fn<typeof saveChapter>().mockImplementation(async (_cursor, progress) => ({ ok: true, progress }));
  const session = playingSession(game, { ...initial, facts: [], target: 0 }, vi.fn(), write);
  const deadline = game.life!.deadline;
  const at = { ...deadline, minute: deadline.minute - 1 };
  game.clock.game = at;
  game.clock.real = Date.now();
  const order = { side: 'buy', stock: 'mirae-chips', qty: 1, pay: 'cash', at } as const;
  const bought = game.commands!.trade(order);
  game.clock.game = deadline;
  const finishing = session.finishLife();
  expect(await game.commands!.trade(order)).toBeUndefined();
  expect(await bought).toMatchObject({ ok: true, qty: 1 });
  expect(await finishing).toMatchObject({ ok: true, stage: { progress: { phase: 'choice',
    settlement: { quote: { sales: [{ stock: order.stock, qty: 1 }] } } } } });
  expect(await game.commands!.trade(order)).toBeUndefined();
  expect(write.mock.calls.map(([, next]) => next.phase)).toEqual(['playing', 'choice']);
});
