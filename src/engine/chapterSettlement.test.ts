import { describe, expect, it, vi } from 'vitest';
import { CREDIT, MONEY } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import { chapterSettlementStatus, prepareChapterSettlement } from './chapterSettlement.ts';
import { createEventSource } from './events.ts';
import { debtOf, newAccount, sell, sellForChapterTransition, sync, type GameWorld } from './player.ts';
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
  it.each([480, 481, 539, 540, 929, 930, 1199, 1200, 1250])('%i분 정리 가격은 같은 시각에 표시되는 시세다', minute => {
    const { world, account, at } = setup();
    const time = { day: at.day + 1, minute };
    account.holdings[HANBIT] = { qty: 1, avg: 60_000 };
    const result = prepareChapterSettlement(account, world, time, 0, sellForChapterTransition);
    expect(result).toMatchObject({ ok: true, quote: { sales: [{ stock: HANBIT, price: world.price(HANBIT, time) }] } });
  });

  it('07:59에는 전날 애프터 종가와 전날의 매도 제한이 함께 적용되고 08:00부터 오늘 제한을 따른다', () => {
    const { world, account, at } = setup();
    const before = { day: at.day + 1, minute: TIME.preOpen - 1 };
    const opened = { ...before, minute: TIME.preOpen };
    const closing = { ...at, minute: TIME.afterClose };
    const price = world.price(GEONGANGJEUP, closing);
    expect(price).toBe(world.day(at.day).stocks[GEONGANGJEUP]!.lower);
    expect(price).toBeGreaterThan(world.day(opened.day).stocks[GEONGANGJEUP]!.lower);
    account.holdings[HANBIT] = { qty: 1, avg: 60_000 };
    expect(prepareChapterSettlement(account, world, before, 0, sellForChapterTransition)).toMatchObject({
      ok: true, quote: { at: before, sales: [{ price: world.price(HANBIT, closing) }] },
    });
    account.holdings[GEONGANGJEUP] = { qty: 1, avg: 1000 };
    const original = structuredClone(account);
    expect(prepareChapterSettlement(account, world, before, 0, sellForChapterTransition)).toEqual({
      ok: false, reason: 'tradeFailed', stock: GEONGANGJEUP, tradeReason: 'lowerLimit',
    });
    expect(account).toEqual(original);
    expect(prepareChapterSettlement(account, world, opened, 0, sellForChapterTransition).ok).toBe(true);
  });

  it('19:59 일반 매도, 20시 일일 결산, 챕터 정리에 시각을 구분하고 챕터 매도에는 20시 최종가를 쓴다', () => {
    const { world, account, at } = setup();
    account.holdings[HANBIT] = { qty: 10, avg: 60_000 };
    const closed = { ...at, minute: TIME.afterClose };
    expect(sell(structuredClone(account), world, { ...at, minute: TIME.afterClose - 1 }, HANBIT, 10))
      .toMatchObject({ ok: true, price: 64_900 });
    expect(sell(structuredClone(account), world, closed, HANBIT, 10)).toEqual({ ok: false, reason: 'closed' });

    const result = prepareChapterSettlement(account, world, closed, 0, sellForChapterTransition);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.account.days.at(-1)?.holdings).toMatchObject([{ stock: HANBIT, close: 65_000 }]);
    expect(result.quote).toMatchObject({ proceeds: 650_000, realized: 50_000, repaid: 300_000 });
    expect(result.quote.cashAfter).toBe(result.quote.cashBefore + 350_000);
    expect(result.account.holdings).toEqual({});
    expect(debtOf(result.account)).toBe(0);
    expect(result.account.ledger.slice(-2)).toEqual([
      expect.objectContaining({ ...closed, kind: 'sell', stock: HANBIT, qty: 10, price: 65_000, amount: 650_000, pnl: 50_000 }),
      expect.objectContaining({ ...closed, kind: 'repay', amount: -300_000 }),
    ]);
  });

  it('정규장 하한가에서 애프터장에 풀린 종목은 현재가로 정리할 수 있다', () => {
    const { world, account, at } = setup(undefined, '2026-01-29');
    const stock = 'manbyeong-bio';
    expect(world.day(at.day).stocks[stock]).toMatchObject({ lower: 1_335, regularClose: 1_335, close: 1_338 });
    account.holdings[HANBIT] = { qty: 10, avg: 60_000 };
    account.holdings[stock] = { qty: 1, avg: 10_000 };
    const original = structuredClone(account);
    const regular = prepareChapterSettlement(account, world, { ...at, minute: TIME.regularClose }, 0, sellForChapterTransition);
    expect(regular).toEqual({ ok: false, reason: 'tradeFailed', stock, tradeReason: 'lowerLimit' });
    const result = prepareChapterSettlement(account, world, { ...at, minute: TIME.afterClose }, 0, sellForChapterTransition);
    expect(result.ok && result.quote.sales.find(sale => sale.stock === stock)?.price).toBe(1_338);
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
    price.mockReturnValue(115_000);
    const changed = prepareChapterSettlement(account, world, later, target, sell);
    price.mockReturnValue(105_000);
    const missed = prepareChapterSettlement(account, world, later, target, sell);

    expect(preview.ok && changed.ok).toBe(true);
    if (!preview.ok || !changed.ok) return;
    expect(changed.quote.cashAfter).toBe(5_850_000);
    expect(missed).toEqual({ ok: false, reason: 'belowTarget', quote: expect.objectContaining({ at: later, target, cashAfter: 5_750_000 }) });
    expect(account).toEqual(original);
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
    expect(chapterSettlementStatus(account, world, tomorrow, 4_600_000, sellForChapterTransition)).toEqual({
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
    const status = chapterSettlementStatus(account, world, at, 0, sellForChapterTransition);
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
