import { expect, it } from 'vitest';
import { seededLifeMarketsV2 } from '../../data/lifeMarkets.ts';
import { RECOVERY } from '../../data/recovery.ts';
import { TIME } from '../../data/time.ts';
import { openChapterMarket } from '../chapterMarket.ts';
import { prepareChapterSettlement } from '../chapterSettlement.ts';
import { delistedAt } from '../delisting.ts';
import { buy, CHAPTER_TRADE_RULES, dailyRecord, investProfit, loadAccount, maxBuy, newAccount,
  portfolio, realizedFromLedger, receiveStock, saveAccount, sell, sellForChapterTransition, sync } from '../player.ts';
import { confirmRecoveryClose, initializeRecovery } from '../recovery.ts';

const stock = 'audition-king';
const [market, nextMarket] = seededLifeMarketsV2('00000000000000000000000000000009');
const opened = openChapterMarket(market!);
const { world } = opened;
const close = delistedAt(world.seed, stock)!;
const lastTrade = { ...close, minute: TIME.afterClose - 1 };

function fundedAccount() {
  return newAccount(world, market!.entryDate);
}

it('19:59의 거래 뒤 남은 보유분만 20:00에 0원으로 확정한다', () => {
  const a = fundedAccount();
  expect(close).toEqual({ day: 23, minute: TIME.afterClose });
  const order = buy(a, world, lastTrade, stock, 3, 'cash', CHAPTER_TRADE_RULES);
  expect(order).toMatchObject({ ok: true, qty: 3, price: expect.any(Number) });
  if (!order.ok) throw new Error(order.reason);
  expect(order.price).toBeGreaterThan(0);
  expect(sell(a, world, lastTrade, stock, 1, CHAPTER_TRADE_RULES)).toMatchObject({ ok: true, pnl: 0 });
  expect(dailyRecord(a, close.day)).toBeUndefined();
  const cash = a.cash;
  const position = portfolio(a, world, lastTrade).holdings[0]!;
  expect(position.value).toBe(order.price * 2);

  expect(buy(a, world, close, stock, 1, 'cash', CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'delisted' });
  expect(a.holdings).toEqual({});
  expect(a.cash).toBe(cash);
  expect(a.realized).toBe(-position.value);
  expect(realizedFromLedger(a)).toBe(-position.value);
  expect(investProfit(a, world, close)).toMatchObject({ realized: -position.value, held: 0 });
  expect(dailyRecord(a, close.day)).toMatchObject({ total: cash, cash, pnl: -position.value, holdings: [] });
  const entry = { ...close, kind: 'delisting', stock, qty: 2, amount: 0, price: 0, pnl: -position.value };
  const resumed = loadAccount(saveAccount(a));
  expect(sell(resumed, world, close, stock, 1, CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'delisted' });
  expect(sellForChapterTransition(resumed, world, close, stock, 1)).toEqual({ ok: false, reason: 'delisted' });
  expect(maxBuy(resumed, world, lastTrade, stock, 'cash', CHAPTER_TRADE_RULES)).toBe(0);
  expect(receiveStock(resumed, world, lastTrade, stock)).toBe(0);
  const tomorrow = { day: close.day + 1, minute: TIME.preOpen };
  expect(receiveStock(resumed, world, tomorrow, stock)).toBe(0);
  expect(buy(resumed, world, tomorrow, stock, 1, 'cash', CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'delisted' });
  expect(resumed.ledger.filter(e => e.kind === 'delisting')).toEqual([entry]);
});

it('미접속 시간 점프와 장 마감 정리에서도 체결가 없이 손실을 한 번만 남긴다', () => {
  const a = fundedAccount();
  const at = { day: close.day - 2, minute: TIME.preOpen + 1 };
  const order = buy(a, world, at, stock, 1, 'cash', CHAPTER_TRADE_RULES);
  if (!order.ok) throw new Error(order.reason);
  const exact = prepareChapterSettlement(a, world, close, 0, sellForChapterTransition, true);
  expect(exact).toMatchObject({ ok: true, quote: { proceeds: 0, sales: [] }, account: { realized: -order.price } });
  expect(a.holdings[stock]?.qty).toBe(1);

  const resumed = loadAccount(saveAccount(a));
  const after = { day: close.day + 4, minute: TIME.wakeMinute };
  sync(resumed, world, after);
  sync(a, world, close);
  sync(a, world, after);
  sync(resumed, world, after);
  expect(resumed).toEqual(a);
  expect(resumed.ledger.filter(e => e.kind === 'delisting')).toEqual([
    { ...close, kind: 'delisting', stock, qty: 1, amount: 0, price: 0, pnl: -order.price },
  ]);
  expect(dailyRecord(resumed, close.day)?.holdings).toEqual([]);

  const next = openChapterMarket(nextMarket!);
  const nextAccount = newAccount(next.world, nextMarket!.entryDate);
  const nextOpen = { day: next.entryDay, minute: TIME.preOpen + 1 };
  expect(buy(nextAccount, next.world, nextOpen, stock, 1, 'cash', CHAPTER_TRADE_RULES)).toEqual({ ok: false, reason: 'delisted' });
  expect(receiveStock(nextAccount, next.world, nextOpen, stock)).toBe(0);
  expect(nextAccount.ledger.some(e => e.kind === 'delisting')).toBe(false);
});

it('같은 20시 파산 정산에 상장폐지 종목의 마지막 체결가를 더하지 않는다', () => {
  const a = fundedAccount();
  initializeRecovery(a, market!);
  a.lifeEventAge = 29;
  expect(buy(a, world, lastTrade, stock, 3, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
  a.cash = -101;
  a.recovery!.phase = 'grace';
  a.recovery!.remaining = 1;
  sync(a, world, close);
  expect(confirmRecoveryClose(a, world, close)).toBe(true);
  expect(a.recovery).toMatchObject({ phase: 'repaying', adjusted: Math.floor(101 / RECOVERY.adjustmentDivisor),
    events: [expect.objectContaining({ kind: 'bankrupt', before: 101, liquidated: 0 })] });
  expect(a.ledger.filter(e => e.stock === stock).map(e => e.kind)).toEqual(['buy', 'delisting']);
  expect(confirmRecoveryClose(a, world, close)).toBe(false);
});
