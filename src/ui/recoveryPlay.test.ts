import { afterEach, expect, it, vi } from 'vitest';
import { recoveryLifeMarkets } from '../data/lifeMarkets.ts';
import { RECOVERY } from '../data/recovery.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress } from '../engine/chapterProgress.ts';
import { sync } from '../engine/player.ts';
import type { saveChapter } from './chapterStore.ts';

vi.stubGlobal('location', { hash: '' });
const { newGame, now, pendingSideJobScene } = await import('./game.ts');
const { playingSession } = await import('./chapterPlay.ts');
const { recoverySettlementNotice } = await import('./RecoverySettlement.tsx');
const { canChooseRecoveryEvening, recoveryMorning, sameEveningResult, unreadBankruptcyClose } = await import('./recoveryPlay.ts');
const market = recoveryLifeMarkets[4]!;
const { world } = openChapterMarket(market);

afterEach(() => vi.restoreAllMocks());

function recoverySession(cash: number, write = vi.fn<typeof saveChapter>().mockImplementation(async (_cursor, progress) => ({ ok: true, progress }))) {
  vi.spyOn(Date, 'now').mockReturnValue(1_801_000_000_000);
  const game = newGame('검수', market.entryDate, world);
  game.account.retired = true;
  const initial = {
    ...createChapterProgress('recovery-run', { age: 67, target: 0, market }, game.account), facts: [],
  };
  game.account.cash = game.account.base = cash;
  const failed = vi.fn();
  playingSession(game, initial, failed, write);
  const evening = (day: number) => {
    const at = { day, minute: TIME.afterClose };
    game.clock.game = at;
    sync(game.account, world, at);
    return at;
  };
  return { game, write, firstDay: game.account.startDay, evening, failed };
}

it('실제 당일 확인을 한 번만 저장하고 유예 마지막 결산의 정리 예상과 확정을 구분한다', async () => {
  const { game, write, firstDay, evening } = recoverySession(-8_000_000);
  const stock = world.stocks[0]!.id;
  game.account.holdings[stock] = { qty: 1, avg: 1_000 };
  const first = evening(firstDay);
  const firstRecord = game.account.days.at(-1)!;
  expect(recoverySettlementNotice(game, first, firstRecord)).toMatchObject({ phase: 'grace' });
  expect(game.account.recovery!.remaining).toBeNull();
  expect(write).not.toHaveBeenCalled();

  const accepted = game.commands!.confirmRecoveryClose(firstDay);
  const duplicate = game.commands!.confirmRecoveryClose(firstDay);
  expect(await Promise.all([accepted, duplicate])).toEqual([true, false]);
  expect(game.account.recovery!.remaining).toBe(RECOVERY.graceCloses);
  evening(firstDay + 4);
  expect(await game.commands!.confirmRecoveryClose(firstDay)).toBe(false);
  expect(game.account.recovery!.remaining).toBe(RECOVERY.graceCloses);

  for (let day = firstDay + 4; day < firstDay + 8; day++) {
    evening(day);
    expect(await game.commands!.confirmRecoveryClose(day)).toBe(true);
  }
  const last = evening(firstDay + 8);
  const lastRecord = game.account.days.at(-1)!;
  const preview = recoverySettlementNotice(game, last, lastRecord);
  expect(preview?.phase).toBe('preview');
  expect(preview?.line).toBeUndefined();
  expect(game.account.holdings[stock]?.qty).toBe(1);
  expect(await game.commands!.confirmRecoveryClose(last.day)).toBe(true);
  expect(recoverySettlementNotice(game, last, lastRecord)).toMatchObject({
    phase: 'bankrupt', rows: preview!.rows, line: expect.stringContaining('장부에 남은 채무'),
  });
  expect(game.account.holdings).toEqual({});
  expect(game.account.recovery!.events.filter(e => e.kind === 'bankrupt')).toHaveLength(1);
  expect(write.mock.calls.map(call => call[3]?.kind)).toEqual(Array(6).fill('recoveryClose'));

  const next = evening(last.day + 1);
  expect(unreadBankruptcyClose(game, next)?.day).toBe(last.day);
  expect(write.mock.calls.at(-1)![1]).toMatchObject({ play: { unreadRecoveryClose: { day: last.day, date: lastRecord.date } } });
  game.account.days = game.account.days.filter(rec => rec.day > last.day);
  expect(unreadBankruptcyClose(game, next)?.day).toBe(last.day);
  game.seen.push(`settle:${last.day}`);
  expect(unreadBankruptcyClose(game, next)).toBeUndefined();
});

it('미납 결산은 다음 거래일의 매도와 결산을 닫은 뒤 가능한 저녁 활동만 안내한다', () => {
  const { game, write, firstDay, evening } = recoverySession(-100_000);
  const stock = world.stocks[0]!.id;
  const holding = { qty: 100, avg: 1_000 };
  game.account.holdings[stock] = holding;
  const at = evening(firstDay);
  const record = game.account.days.at(-1)!;
  expect(record.cash).toBeLessThan(0);
  expect(record.total).toBeGreaterThan(0);
  const notice = (when = at) => recoverySettlementNotice(game, when, record);
  const cutoff = { ...at, minute: RECOVERY.eveningCutoff };
  expect(canChooseRecoveryEvening(game, at, 'shopShift')).toBe(false);
  expect(notice()).toMatchObject({ phase: 'shortfall', detail: '다음 거래일에 주식을 팔거나 오늘 저녁 활동을 살펴보세요.' });
  expect(notice({ ...cutoff, minute: cutoff.minute - 1 })?.detail).toBe('다음 거래일에 주식을 팔거나 오늘 저녁 활동을 살펴보세요.');
  expect(notice(cutoff)?.detail).toBe('다음 거래일에 주식을 팔 수 있어요.');

  game.pendingShopDay = at.day;
  expect(notice()?.detail).toBe('다음 거래일에 주식을 팔 수 있어요.');
  game.pendingShopDay = undefined;
  // The completed close remains a snapshot. Sale advice must reflect current holdings.
  delete game.account.holdings[stock];
  expect(notice()?.detail).toBe('오늘 저녁 활동을 살펴보세요.');
  expect(notice(cutoff)?.detail).toBeUndefined();

  game.account.holdings[stock] = holding;
  game.life!.deadline = at;
  expect(notice()).toMatchObject({ phase: 'shortfall', detail: '오늘 결산에 미납 생활비가 남았어요.' });
  expect(game.seen).toEqual([]);
  expect(write).not.toHaveBeenCalled();
});

it('직장인 미납 결산은 기존 절약 기간을 지키고 대리운전이 가능한 날은 안내한다', () => {
  const earlierMarket = recoveryLifeMarkets[0]!;
  const { world } = openChapterMarket(earlierMarket);
  const game = newGame('검수', earlierMarket.entryDate, world);
  const progress = createChapterProgress('shortfall-run', { age: 29, target: 0, market: earlierMarket }, game.account);
  const write = vi.fn<typeof saveChapter>();
  playingSession(game, { ...progress, facts: [] }, vi.fn(), write);
  const first = { day: game.account.startDay, minute: TIME.afterClose };
  const stock = world.stocks[0]!.id;
  game.account.holdings[stock] = { qty: 100, avg: 1_000 };
  game.account.cash = game.account.base = -1_000;
  game.account.recovery!.budgetStart = world.calendar.epochDayOf(first.day) + 1;
  sync(game.account, world, first);
  expect(recoverySettlementNotice(game, first, game.account.days.at(-1)!)?.detail).toBe('다음 거래일에 주식을 팔 수 있어요.');

  const next = { ...first, day: first.day + 1 };
  sync(game.account, world, next);
  expect(recoverySettlementNotice(game, next, game.account.days.at(-1)!)?.detail)
    .toBe('다음 거래일에 주식을 팔거나 오늘 저녁 활동을 살펴보세요.');
  expect(game.seen).toEqual([]);
  expect(write).not.toHaveBeenCalled();
});

it('저장 충돌로 확정하지 못한 유예는 적용하거나 읽음으로 남기지 않는다', async () => {
  const fallback = vi.fn<typeof saveChapter>().mockResolvedValue({ ok: false, reason: 'conflict' });
  const { game, firstDay, evening, failed } = recoverySession(-8_000_000, fallback);
  evening(firstDay);
  expect(await game.commands!.confirmRecoveryClose(firstDay)).toBe(false);
  expect(game.account.recovery).toMatchObject({ phase: 'normal', remaining: null, events: [] });
  expect(game.seen).toEqual([]);
  expect(failed).toHaveBeenCalledExactlyOnceWith('conflict');
});

it.each(['shopShift', 'budgetWeek'] as const)('저장에 충돌한 저녁 행동 %s의 시간과 결과를 반영하지 않는다', async action => {
  const write = vi.fn<typeof saveChapter>()
    .mockImplementationOnce(async (_cursor, progress) => ({ ok: true, progress }))
    .mockResolvedValue({ ok: false, reason: 'conflict' });
  const { game, firstDay, evening, failed } = recoverySession(1_000_000, write);
  const at = evening(firstDay);
  game.seen.push(`settle:${firstDay}`);
  expect(await game.persist!()).toBe(true);
  const account = structuredClone(game.account);
  const clock = structuredClone(game.clock);

  expect(canChooseRecoveryEvening(game, at, action)).toBe(true);
  expect(await game.commands!.recoveryEvening(firstDay, action)).toBeUndefined();
  expect(write).toHaveBeenCalledTimes(2);
  expect(write.mock.calls[1]![3]).toEqual({ kind: action, at });
  expect(game.clock).toEqual(clock);
  expect(game.account.cash).toBe(account.cash);
  expect(game.account.ledger).toEqual(account.ledger);
  expect(game.account.recovery).toEqual(account.recovery);
  expect(sameEveningResult(game, at)).toBeUndefined();
  expect(failed).toHaveBeenCalledExactlyOnceWith('conflict');
});

it('가게 마감은 결산 뒤에 선택하며 완료 시각의 보수와 다음 아침 이야기만 남긴다', async () => {
  const { game, write, firstDay, evening } = recoverySession(1_000_000);
  const at = evening(firstDay);
  const closingCash = game.account.cash;
  expect(await game.commands!.recoveryEvening(firstDay, 'shopShift')).toBeUndefined();
  expect(write).not.toHaveBeenCalled();
  game.seen.push(`settle:${firstDay}`);

  const work = game.commands!.recoveryEvening(firstDay, 'shopShift');
  const duplicate = game.commands!.recoveryEvening(firstDay, 'budgetWeek');
  const to = { day: firstDay, minute: at.minute + RECOVERY.shiftMinutes };
  expect(await work).toEqual({ from: at, to, minutes: RECOVERY.shiftMinutes, cash: RECOVERY.shiftPay });
  expect(await duplicate).toBeUndefined();
  expect(write).toHaveBeenCalledTimes(1);
  expect(write.mock.calls[0]![3]).toEqual({ kind: 'shopShift', at });
  expect(game.account.days.at(-1)!.cash).toBe(closingCash);
  expect(game.account.cash).toBe(closingCash + RECOVERY.shiftPay);
  expect(game.account.ledger.filter(e => e.kind === 'shopShift')).toEqual([{ ...to, kind: 'shopShift', amount: RECOVERY.shiftPay }]);
  expect(sameEveningResult(game, to)).toMatchObject({ kind: 'shopShift', amount: RECOVERY.shiftPay });
  expect(canChooseRecoveryEvening(game, to, 'shopShift')).toBe(false);
  expect(recoveryMorning(game, { day: firstDay + 1, minute: TIME.wakeMinute })).toContain('가게 마감');
  expect(recoveryMorning(game, { day: firstDay + 2, minute: TIME.wakeMinute })).toBeUndefined();
});

it('가게 장면의 미래 시계만 재접속에 이어지고, 절약은 같은 기록 방식으로 즉시 도착한다', async () => {
  const { game, write, firstDay, evening } = recoverySession(1_000_000);
  const at = evening(firstDay);
  game.clock.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
  game.clock.speed = 2;
  game.seen.push(`settle:${firstDay}`);
  const real = Date.now();
  const receipt = await game.commands!.recoveryEvening(firstDay, 'shopShift', true);
  expect(receipt).toBeDefined();
  expect(write.mock.calls[0]![3]).toEqual({ kind: 'shopShift', at, animated: true });
  expect(game.clock.real).toBe(real + 30_000);
  expect(pendingSideJobScene(game, real + 5_000)).toEqual({ kind: 'shopShift', receipt, elapsedMs: 5_000 });
  expect(now(game, real + 30_000)).toEqual(receipt!.to);
  expect(game.account.ledger.filter(entry => entry.kind === 'shopShift')).toHaveLength(1);
  const next = evening(firstDay + 1);
  game.clock.real = real;
  game.seen.push(`settle:${next.day}`);
  expect(await game.commands!.recoveryEvening(next.day, 'budgetWeek', true)).toMatchObject({ cash: 0 });
  expect(write.mock.calls[1]![3]).toEqual({ kind: 'budgetWeek', at: next });
  expect(game.clock.real).toBe(real);
  expect(pendingSideJobScene(game)).toBeUndefined();
});

it.each([[59, 0], [119, 20_000], [120, 40_000], [239, 60_000]])('가게에서 %i분 일한 날짜와 %i원만 저장하고 확인을 복구한다', async (minutes, cash) => {
  const { game, write, evening, firstDay } = recoverySession(2_000_000);
  const at = evening(firstDay);
  at.minute += 1.9;
  game.seen.push(`settle:${firstDay}`);
  expect(await game.commands!.beginSideJob('shopShift', firstDay)).toBe(true);
  const receipt = await game.commands!.finishSideJob(minutes * 125);
  expect(receipt).toMatchObject({ minutes, cash, to: { day: firstDay, minute: 1201 + minutes } });
  expect(game.account.recovery!.shifts).toBe(1);
  expect(game.pendingShopDay).toBe(firstDay);
  const { isChapterProgress } = await import('../engine/chapterProgress.ts');
  expect(isChapterProgress(write.mock.lastCall![1])).toBe(true);
  expect(sameEveningResult(game, receipt!.to)).toMatchObject({ kind: 'shopShift', amount: cash, elapsedMs: minutes * 125 });
  if (!cash) {
    const { recoveryMorning } = await import('./recoveryPlay.ts');
    expect(recoveryMorning(game, { day: firstDay + 1, minute: 420 })).toBeUndefined();
  }
  expect(await game.commands!.confirmShop()).toBe(true);
  expect(game.pendingShopDay).toBeUndefined();
  expect(await game.commands!.beginSideJob('shopShift', firstDay)).toBe(false);
});
