import { describe, expect, it } from 'vitest';
import { lifeMarkets, recoveryLifeMarkets } from '../data/lifeMarkets.ts';
import { RECOVERY } from '../data/recovery.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { createChapterProgress, restoreChapterProgress } from './chapterProgress.ts';
import { chapterDeadline } from './chapterLife.ts';
import { completeDesignatedDrive } from './designatedDriver.ts';
import { buy, CHAPTER_TRADE_RULES, investProfit, newAccount, sync } from './player.ts';
import { canConfirmRecoveryClose, completeRecoveryEvening, confirmRecoveryClose, initializeRecovery, validRecoveryState } from './recovery.ts';
import { settleWeekendRace } from './weekendRace.ts';

const market = recoveryLifeMarkets[4]!;
const { world } = openChapterMarket(market);
function setup(age = 67) {
  const a = newAccount(world, market.entryDate);
  a.retired = age === 67;
  a.lifeEventAge = age;
  initializeRecovery(a, market);
  return a;
}
const close = (day: number) => ({ day, minute: TIME.afterClose });

describe('재기 시장의 계좌와 검증 서버', () => {
  it('오프라인 경과, 복원, 중복 확인, 5번의 후속 결산, 단 한 번의 매각과 조정', () => {
    const a = setup();
    const stock = world.stocks[0]!.id;
    a.cash = a.base = -5_000_001;
    a.holdings[stock] = { qty: 1, avg: 1_000 };
    let d = a.startDay;
    sync(a, world, close(d));
    expect(confirmRecoveryClose(a, world, close(d))).toBe(true);
    expect(confirmRecoveryClose(a, world, close(d))).toBe(false);
    sync(a, world, close(d += 7));
    expect(a.recovery!.remaining).toBe(5);
    const restored = structuredClone(a);
    for (let i = 0; i < 4; i++) {
      sync(restored, world, close(d));
      expect(confirmRecoveryClose(restored, world, close(d++))).toBe(true);
    }
    expect(restored.recovery!.remaining).toBe(1);
    sync(restored, world, close(d));
    const pnl = investProfit(restored, world, close(d)).amount;
    const residual = -restored.cash - world.day(d).stocks[stock]!.close;
    expect(confirmRecoveryClose(restored, world, close(d))).toBe(true);
    expect(restored.cash).toBe(-residual + Math.floor(residual / 2));
    expect(investProfit(restored, world, close(d)).amount).toBe(pnl);
    expect(restored.recovery!.phase).toBe('repaying');
    expect(restored.holdings).toEqual({});
    expect(confirmRecoveryClose(restored, world, close(d))).toBe(false);
    expect(restored.ledger.filter(e => e.kind === 'recoveryAdjustment')).toHaveLength(1);
    expect(validRecoveryState(restored.recovery)).toBe(true);
    const next = setup();
    initializeRecovery(next, market, restored);
    expect(next.recovery!.phase).toBe('repaying');
    expect(next.recovery!.lastConfirmed).toBeUndefined();
    next.cash = next.base = 2_000_000;
    const at = { day: next.startDay, minute: TIME.regularOpen };
    expect(buy(next, world, at, stock, 1, 'cash', CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'repaying' });
    sync(next, world, close(at.day));
    expect(next.recovery!.phase).toBe('recovered');
    expect(next.recovery!.firstRebuy).toBe(false);
    expect(buy(next, world, { ...at, day: at.day + 1 }, stock, 1, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    expect(next.recovery!.firstRebuy).toBe(true);
    next.cash = -5_000_000;
    for (let i = 1; i <= 6; i++) {
      const t = close(at.day + i);
      sync(next, world, t);
      expect(confirmRecoveryClose(next, world, t)).toBe(true);
    }
    expect(next.recovery!.events.filter(e => e.kind === 'bankrupt').map(e => e.adjusted)).toEqual([Math.floor(residual / 2), 0]);
  });

  it('재투자 자격 회복 후 유예 중 첫 매수만 재매수로 기록하고 JSON 복원에서도 유지한다', () => {
    const account = setup();
    const stock = world.stocks[0]!.id;
    const firstClose = account.startDay;
    const firstBuyAt = { day: firstClose + 1, minute: TIME.regularOpen };
    account.cash = account.base = -5_000_000;
    sync(account, world, close(firstClose));
    expect(confirmRecoveryClose(account, world, close(firstClose))).toBe(true);
    sync(account, world, firstBuyAt);
    account.cash = 2_000_000;
    expect(buy(account, world, firstBuyAt, stock, 1, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    expect(account.recovery!.phase).toBe('grace');
    expect(account.recovery!.firstRebuy).toBe(false);
    expect(account.recovery!.events.some(event => event.kind === 'rebuy')).toBe(false);

    account.cash = -5_000_000;
    const bankruptcyDay = firstClose + RECOVERY.graceCloses;
    for (let day = firstClose + 1; day <= bankruptcyDay; day++) {
      sync(account, world, close(day));
      expect(confirmRecoveryClose(account, world, close(day))).toBe(true);
    }
    expect(account.recovery!.phase).toBe('repaying');
    account.cash = 2_000_000;
    sync(account, world, close(bankruptcyDay + 1));
    expect(account.recovery!.phase).toBe('recovered');
    expect(account.recovery!.firstRebuy).toBe(false);

    const newGraceDay = bankruptcyDay + 2;
    account.cash = -5_000_000;
    sync(account, world, close(newGraceDay));
    expect(confirmRecoveryClose(account, world, close(newGraceDay))).toBe(true);
    const rebuyAt = { day: newGraceDay + 1, minute: TIME.regularOpen };
    sync(account, world, rebuyAt);
    account.cash = 2_000_000;
    const first = buy(account, world, rebuyAt, stock, 1, 'cash', CHAPTER_TRADE_RULES);
    expect(first.ok).toBe(true);
    expect(buy(account, world, { ...rebuyAt, minute: rebuyAt.minute + 1 }, stock, 1, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);

    const restored: unknown = JSON.parse(JSON.stringify(account.recovery));
    expect(validRecoveryState(restored)).toBe(true);
    expect(restored).toMatchObject({ phase: 'grace', firstRebuy: true });
    expect(account.recovery!.events.filter(event => event.kind === 'rebuy')).toEqual([
      { kind: 'rebuy', age: 67, date: world.calendar.dateOf(rebuyAt.day), minute: rebuyAt.minute,
        amount: first.ok ? first.amount : 0 },
    ]);
  });

  it('시장과 일치하고 결제 기록에서 재구성 가능한 재기 저장만 이어 간다', () => {
    const a = setup();
    const progress = createChapterProgress('restore-budget', { market, target: 0, age: 67 }, a);
    const at = close(a.startDay);
    sync(a, world, at);
    const end = chapterDeadline(world.calendar, a.startDay);
    const receipt = completeRecoveryEvening(a, world, at, end, 'budgetWeek')!;
    sync(a, world, receipt.to);
    sync(a, world, close(at.day + 5));
    const saved = { ...progress, account: a };
    const state = a.recovery!;
    expect(state.events.filter(e => e.kind === 'saving').reduce((sum, e) => sum + e.amount, 0)).toBe(state.saved);
    expect(restoreChapterProgress(JSON.parse(JSON.stringify(saved)))).toBeDefined();
    for (const invalid of [
      undefined,
      { ...state, saved: state.saved + 1 },
      { ...state, budgetStart: state.budgetStart! - 1 },
      { ...state, remaining: 1 },
      { ...state, lastConfirmed: a.at.day + 1 },
      { ...state, events: state.events.slice(1) },
      { ...state, events: [state.events[0], ...state.events] },
    ]) {
      expect(restoreChapterProgress({ ...saved, account: { ...a, recovery: invalid } })).toBeUndefined();
    }
    expect(restoreChapterProgress({ ...saved, market: lifeMarkets[4] })).toBeUndefined();
    expect(restoreChapterProgress({ ...saved, market: lifeMarkets[4], account: { ...a, recovery: undefined } })).toBeUndefined();
  });

  it('현금만 부족한 날과 유예 도중 정상 결산', () => {
    const a = setup();
    let d = a.startDay;
    a.cash = -100_000;
    a.holdings[world.stocks[0]!.id] = {qty: 10000, avg: 100};
    sync(a, world, close(d));
    expect(canConfirmRecoveryClose(a, close(d))).toBe(false);
    a.holdings = {};
    sync(a, world, close(++d));
    confirmRecoveryClose(a, world, close(d));
    const next = setup();
    initializeRecovery(next, market, a);
    expect(next.recovery!.remaining).toBe(5);
    const cutoff = structuredClone(a);
    cutoff.lifeEventDays = d - a.startDay + 1;
    delete cutoff.recovery!.lastConfirmed;
    expect(canConfirmRecoveryClose(cutoff, close(d))).toBe(false);
    a.cash = 5_000_000;
    sync(a, world, close(++d));
    expect(a.recovery!.remaining).toBeNull();
    expect(a.recovery!.phase).toBe('normal');
  });

  it('승인한 저녁에 한 건만, 20시 결산 보존, 7일간 실제 일일 절약액 반영', () => {
    const a = setup();
    const end = chapterDeadline(world.calendar, a.startDay);
    const t = close(a.startDay);
    sync(a, world, t);
    const baseline = structuredClone(a);
    const receipt = completeRecoveryEvening(a, world, t, end, 'budgetWeek')!;
    expect(receipt.to.minute).toBe(1230);
    expect(completeRecoveryEvening(a, world, receipt.to, end, 'shopShift')).toBeUndefined();
    expect(settleWeekendRace(a, world, t, {horse: 1, stake: 20_000})).toBeUndefined();
    expect(settleWeekendRace(structuredClone(a), world, t, {horse: null, stake: 0})).toBeDefined();
    const next = close(t.day + 7);
    sync(a, world, next);
    sync(baseline, world, next);
    expect(a.recovery!.saved).toBe(70_000);
    expect(a.cash - baseline.cash).toBe(70_000);
    expect(a.ledger.reduce((sum, e) => sum + (e.saved ?? 0), 0)).toBe(70_000);
    const cash = a.cash;
    const shift = completeRecoveryEvening(a, world, next, end, 'shopShift')!;
    expect(shift).toEqual({ to: {day: next.day, minute: 1320}, cash: 80_000 });
    expect(a.days.at(-1)!.cash).toBe(cash);
    expect(a.cash).toBe(cash + 80_000);
    expect(completeRecoveryEvening(a, world, shift.to, end, 'shopShift')).toBeUndefined();
    const young = setup(35);
    sync(young, world, t);
    expect(completeRecoveryEvening(young, world, t, end, 'shopShift')).toBeUndefined();
    completeRecoveryEvening(young, world, t, end, 'budgetWeek');
    expect(completeDesignatedDrive(young, t, end)).toBeUndefined();
    sync(young, world, close(t.day + 1));
    expect(completeDesignatedDrive(young, close(t.day + 1), end)).toBeDefined();
    expect(completeRecoveryEvening(young, world, close(t.day + 1), end, 'budgetWeek')).toBeUndefined();
  });

});
