import { describe, expect, it, vi } from 'vitest';
import { CREDIT, MONEY } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import { chapterSettlementStatus, prepareChapterSettlement, sameChapterSettlementQuote } from './chapterSettlement.ts';
import { createEventSource } from './events.ts';
import { debtOf, newAccount, sell, sellAtRegularClose, sync, type GameWorld } from './player.ts';
import { World } from './world.ts';

const DATE = '2026-01-22';
const HANBIT = 'hanbit-semi';
const GEONGANGJEUP = 'geongangjeup-nara';

function setup(world: GameWorld = new World({ seed: TIME.worldSeed, events: createEventSource() }), date = DATE) {
  const at = { day: world.calendar.indexOf(date), minute: 10 * 60 };
  const account = newAccount(world, date);
  sync(account, world, { ...at, minute: at.minute - 1 });
  account.cash = 5_000_000;
  account.credit = { debt: 300_000, paidThrough: world.calendar.epochDayOf(at.day), interest: 0 };
  return { world, account, at };
}

function fixedPriceSetup() {
  const fixture = setup(new World({ seed: 'chapter-settlement', events: createEventSource() }));
  const price = vi.spyOn(fixture.world, 'price').mockReturnValue(120_000);
  fixture.account.holdings[HANBIT] = { qty: 10, avg: 100_000 };
  return { ...fixture, price };
}

describe('장 전량 정산', () => {
  it('보유 주식은 15:29까지 정산할 수 없고 15:30부터 그날 종가로 정리한다', () => {
    const { world, account, at } = setup();
    account.holdings[HANBIT] = { qty: 1, avg: 60_000 };
    const original = structuredClone(account);
    const before = { ...at, minute: TIME.regularClose - 1 };
    const close = { ...at, minute: TIME.regularClose };
    expect(prepareChapterSettlement(account, world, before, 0, sellAtRegularClose)).toEqual({
      ok: false, reason: 'tradeFailed', stock: HANBIT, tradeReason: 'awaitingRegularClose',
    });
    const status = chapterSettlementStatus(account, world, before, 0, sellAtRegularClose);
    expect(status.ok && status.settlement).toEqual({ ok: false, reason: 'tradeFailed', stock: HANBIT, tradeReason: 'awaitingRegularClose' });
    expect(chapterSettlementStatus(account, world, close, 9_000_000, sellAtRegularClose)).toEqual({
      ok: true, date: DATE, at: close, target: 9_000_000, netWorth: 4_764_400,
      settlement: { ok: false, reason: 'belowTarget', cashAfter: 4_764_400 },
    });
    expect(prepareChapterSettlement(account, world, close, 0, sellAtRegularClose)).toMatchObject({
      ok: true, quote: { sales: [{ stock: HANBIT, price: 64_400 }] },
    });
    expect(account).toEqual(original);
  });

  it('19:59 일반 매도, 20시 일일 결산, 챕터 정리에 각각 맞는 가격을 쓴다', () => {
    const { world, account, at } = setup();
    account.holdings[HANBIT] = { qty: 10, avg: 60_000 };
    const closed = { ...at, minute: TIME.afterClose };
    expect(sell(structuredClone(account), world, { ...at, minute: TIME.afterClose - 1 }, HANBIT, 10))
      .toMatchObject({ ok: true, price: 64_900 });
    expect(sell(structuredClone(account), world, closed, HANBIT, 10)).toEqual({ ok: false, reason: 'closed' });

    const result = prepareChapterSettlement(account, world, closed, 0, sellAtRegularClose);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.account.days.at(-1)?.holdings).toMatchObject([{ stock: HANBIT, close: 65_000 }]);
    expect(result.quote).toMatchObject({ proceeds: 644_000, realized: 44_000, repaid: 300_000 });
    expect(result.quote.cashAfter).toBe(result.quote.cashBefore + 344_000);
    expect(result.account.holdings).toEqual({});
    expect(debtOf(result.account)).toBe(0);
    expect(result.account.ledger.slice(-2)).toEqual([
      expect.objectContaining({ ...closed, kind: 'sell', stock: HANBIT, qty: 10, price: 64_400, amount: 644_000, pnl: 44_000 }),
      expect.objectContaining({ ...closed, kind: 'repay', amount: -300_000 }),
    ]);
  });

  it('애프터장에서 하한가가 풀려도 정규장 하한가였으면 앞선 매도와 신용 상환까지 취소한다', () => {
    const { world, account, at } = setup(undefined, '2026-01-29');
    const stock = 'manbyeong-bio';
    expect(world.day(at.day).stocks[stock]).toMatchObject({ lower: 1_335, regularClose: 1_335, close: 1_338 });
    account.holdings[HANBIT] = { qty: 10, avg: 60_000 };
    account.holdings[stock] = { qty: 1, avg: 10_000 };
    const original = structuredClone(account);
    const result = prepareChapterSettlement(account, world, { ...at, minute: TIME.afterClose }, 0, sellAtRegularClose);
    expect(result).toEqual({ ok: false, reason: 'tradeFailed', stock, tradeReason: 'lowerLimit' });
    const status = chapterSettlementStatus(account, world, { ...at, minute: TIME.afterClose }, 0, sellAtRegularClose);
    expect(status.ok && status.settlement).toEqual(result);
    expect(account).toEqual(original);
  });

  it('공개 시드 1월 22일 10시에 한빛반도체를 기존 체결 기준으로 판다', () => {
    const { world, account, at } = setup();
    account.holdings[HANBIT] = { qty: 1, avg: 60_000 };
    const original = structuredClone(account);

    const result = prepareChapterSettlement(account, world, at, 4_700_000, sell);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quote.proceeds).toBe(65_900);
    expect(result.quote.realized).toBe(5_900);
    expect(result.quote.cashAfter).toBe(4_765_900);
    expect(result.account.holdings).toEqual({});
    expect(debtOf(result.account)).toBe(0);
    expect(account).toEqual(original);
  });

  it('한빛반도체가 먼저 팔려도 건강즙나라가 하한가면 원본 계좌를 보존한다', () => {
    const { world, account, at } = setup();
    account.holdings[HANBIT] = { qty: 1, avg: 60_000 };
    account.holdings[GEONGANGJEUP] = { qty: 1, avg: 10_000 };
    const executeSale = vi.fn(sell);
    const original = structuredClone(account);

    const result = prepareChapterSettlement(account, world, at, 4_700_000, executeSale);

    expect(executeSale.mock.results.map(({ value }) => value.ok)).toEqual([true, false]);
    expect(result).toEqual({ ok: false, reason: 'tradeFailed', stock: GEONGANGJEUP, tradeReason: 'lowerLimit' });
    expect(account).toEqual(original);
  });

  it('현금 500만 원에서 120만 원을 매도하고 신용 30만 원을 한 번 갚아 590만 원이 남는다', () => {
    const { world, account, at } = fixedPriceSetup();
    const original = structuredClone(account);

    const result = prepareChapterSettlement(account, world, at, 5_900_000, sell);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quote).toEqual({
      at, target: 5_900_000, cashBefore: 5_000_000, proceeds: 1_200_000,
      repaid: 300_000, realized: 200_000, cashAfter: 5_900_000,
      sales: [{ stock: HANBIT, qty: 10, price: 120_000, amount: 1_200_000 }],
    });
    expect(result.account).toMatchObject({ at, cash: 5_900_000, realized: 200_000 });
    expect(result.account.holdings).toEqual({});
    expect(debtOf(result.account)).toBe(0);
    expect(result.account.ledger.slice(original.ledger.length)).toEqual([
      expect.objectContaining({ kind: 'sell', stock: HANBIT, qty: 10, amount: 1_200_000 }),
      expect.objectContaining({ kind: 'repay', amount: -300_000 }),
    ]);
    expect(account).toEqual(original);
  });

  it('매도금으로 일부를 갚으면 현금에서 잔액만 갚고 두 상환액을 합산한다', () => {
    const { world, account, at } = fixedPriceSetup();
    account.holdings[HANBIT] = { qty: 1, avg: 100_000 };

    const result = prepareChapterSettlement(account, world, at, 4_820_000, sell);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quote).toMatchObject({ proceeds: 120_000, repaid: 300_000, cashAfter: 4_820_000 });
    expect(result.account.ledger.filter(({ kind }) => kind === 'repay').map(({ amount }) => amount)).toEqual([-120_000, -180_000]);
  });

  it('새 가격에서 정산금을 다시 확인하고 목표를 밑돌면 계좌를 적용할 수 없다', () => {
    const { world, account, at, price } = fixedPriceSetup();
    const original = structuredClone(account);
    const target = 5_800_000;
    const later = { ...at, minute: at.minute + 1 };
    const preview = prepareChapterSettlement(account, world, at, target, sell);
    const samePrices = prepareChapterSettlement(account, world, later, target, sell);
    price.mockReturnValue(115_000);
    const changed = prepareChapterSettlement(account, world, later, target, sell);
    price.mockReturnValue(105_000);
    const missed = prepareChapterSettlement(account, world, later, target, sell);

    expect(preview.ok && samePrices.ok && changed.ok).toBe(true);
    if (!preview.ok || !samePrices.ok || !changed.ok) return;
    expect(sameChapterSettlementQuote(preview.quote, samePrices.quote)).toBe(true);
    expect(sameChapterSettlementQuote(preview.quote, changed.quote)).toBe(false);
    expect(changed.quote.cashAfter).toBe(5_850_000);
    expect(missed).toEqual({ ok: false, reason: 'belowTarget', quote: expect.objectContaining({ at: later, target, cashAfter: 5_750_000 }) });
    expect(account).toEqual(original);
  });

  it('종가 견적 내용이 같아도 거래일이 바뀌면 다시 확인한다', () => {
    const { world, account, at } = setup();
    account.holdings[HANBIT] = { qty: 1, avg: 60_000 };
    const close = { ...at, minute: TIME.regularClose };
    const preview = prepareChapterSettlement(account, world, close, 0, sellAtRegularClose);
    expect(preview.ok).toBe(true);
    if (!preview.ok) return;
    const quote = preview.quote;
    const sameDay = { ...close, minute: TIME.afterClose };
    const nextDay = { ...close, day: world.calendar.indexOf('2026-01-23') };
    expect(sameChapterSettlementQuote(quote, { ...quote, at: sameDay })).toBe(true);
    expect(sameChapterSettlementQuote(quote, { ...quote, at: nextDay })).toBe(false);
  });

  it('정산 합계가 그대로여도 종목별 체결가가 다르면 다시 확인한다', () => {
    const { world, account, at, price } = fixedPriceSetup();
    account.holdings[HANBIT] = { qty: 1, avg: 100_000 };
    account.holdings[GEONGANGJEUP] = { qty: 1, avg: 80_000 };
    price.mockImplementation((stock) => stock === HANBIT ? 120_000 : 80_000);
    const preview = prepareChapterSettlement(account, world, at, 4_900_000, sell);
    price.mockImplementation((stock) => stock === HANBIT ? 110_000 : 90_000);
    const changed = prepareChapterSettlement(account, world, at, 4_900_000, sell);

    expect(preview.ok && changed.ok).toBe(true);
    if (!preview.ok || !changed.ok) return;
    expect(changed.quote).toMatchObject({ proceeds: preview.quote.proceeds, realized: preview.quote.realized, cashAfter: preview.quote.cashAfter });
    expect(changed.quote.sales).toEqual([
      { stock: HANBIT, qty: 1, price: 110_000, amount: 110_000 },
      { stock: GEONGANGJEUP, qty: 1, price: 90_000, amount: 90_000 },
    ]);
    expect(sameChapterSettlementQuote(preview.quote, changed.quote)).toBe(false);
  });

  it('정산 전에 그 시각까지 아침 지출을 동기화한다', () => {
    const { world, at } = setup();
    const account = newAccount(world, DATE);
    const original = structuredClone(account);
    const target = MONEY.startCash - MONEY.livingPerDay;

    const result = prepareChapterSettlement(account, world, at, target, sell);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quote).toMatchObject({ cashBefore: target, cashAfter: target });
    expect(result.account.ledger).toContainEqual(expect.objectContaining({ kind: 'living', amount: -MONEY.livingPerDay }));
    expect(account).toEqual(original);
  });

  it('아침에 붙은 신용 이자를 실제 상환액에 포함한다', () => {
    const { world, account, at } = setup();
    const tomorrow = { ...at, day: at.day + 1 };
    const debt = debtOf(account);
    const days = world.calendar.epochDayOf(tomorrow.day) - world.calendar.epochDayOf(at.day);
    const interest = Math.round(debt * CREDIT.rate * days / 365);
    const original = structuredClone(account);

    const result = prepareChapterSettlement(account, world, tomorrow, 4_600_000, sell);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quote.repaid).toBe(debt + interest);
    expect(chapterSettlementStatus(account, world, tomorrow, 4_600_000, sellAtRegularClose)).toEqual({
      ok: true, at: tomorrow, target: 4_600_000, date: world.calendar.dateOf(tomorrow.day),
      netWorth: result.quote.cashAfter, settlement: { ok: true, cashAfter: result.quote.cashAfter },
    });
    expect(result.account.credit?.interest).toBe(interest);
    expect(debtOf(result.account)).toBe(0);
    expect(account).toEqual(original);
  });

  it('20시 장 마감에 주식이 없으면 현금으로 상환할 수 있다', () => {
    const { world, account, at } = setup();
    const closed = { ...at, minute: TIME.afterClose };
    const executeSale = vi.fn(sell);
    const original = structuredClone(account);

    const result = prepareChapterSettlement(account, world, closed, 4_700_000, executeSale);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(executeSale).not.toHaveBeenCalled();
    expect(result.quote).toMatchObject({ at: closed, proceeds: 0, repaid: 300_000, cashAfter: 4_700_000 });
    expect(debtOf(result.account)).toBe(0);
    expect(account).toEqual(original);
  });

  it('매도 정책이 장 마감에 체결을 거부하면 그대로 돌려준다', () => {
    const { world, account, at } = fixedPriceSetup();
    const original = structuredClone(account);

    const result = prepareChapterSettlement(account, world, { ...at, minute: TIME.afterClose }, 4_700_000, sell);

    expect(result).toEqual({ ok: false, reason: 'tradeFailed', stock: HANBIT, tradeReason: 'closed' });
    expect(account).toEqual(original);
  });

  it('현금으로 갚고도 신용이 남으면 상환과 동기화를 적용하지 않는다', () => {
    const { world, account, at } = setup();
    account.cash = 100_000;
    const original = structuredClone(account);

    const result = prepareChapterSettlement(account, world, at, 0, sell);

    expect(result).toEqual({ ok: false, reason: 'remainingDebt', debt: 200_000 });
    const status = chapterSettlementStatus(account, world, at, 0, sellAtRegularClose);
    expect(status).toMatchObject({ netWorth: -200_000 });
    expect(status.ok && status.settlement).toEqual(result);
    expect(account).toEqual(original);
  });

  it('매도가 성공을 반환해도 계좌에 보유 주식이 남았다면 정산할 수 없다', () => {
    const { world, account, at } = fixedPriceSetup();
    const original = structuredClone(account);

    const result = prepareChapterSettlement(account, world, at, 0, () => ({ ok: true, qty: 10, price: 120_000, amount: 1_200_000 }));

    expect(result).toEqual({ ok: false, reason: 'incompleteSale' });
    expect(account).toEqual(original);
  });

  it('계좌가 이미 지나간 시각의 가격으로 정산하지 않는다', () => {
    const { world, account, at } = fixedPriceSetup();
    sync(account, world, { ...at, minute: at.minute + 1 });
    const original = structuredClone(account);
    const executeSale = vi.fn(sell);

    expect(prepareChapterSettlement(account, world, at, 0, executeSale)).toEqual({ ok: false, reason: 'staleTime' });
    expect(executeSale).not.toHaveBeenCalled();
    expect(account).toEqual(original);
  });
});
