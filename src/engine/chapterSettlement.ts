import { TIME } from '../data/time.ts';
import { compareTime, type GameTime } from './clock.ts';
import { debtOf, repayCredit, sync, type Account, type GameWorld, type TradeFail, type TradeResult } from './player.ts';

/** 전달받은 임시 계좌에 매도를 적용한다. 체결 시각과 거래 제한은 호출부가 정한다. */
export type ChapterSalePolicy = (account: Account, world: GameWorld, at: GameTime, stock: string, qty: number) => TradeResult;

interface ChapterSettlementSale {
  stock: string;
  qty: number;
  price: number;
  amount: number;
}

export interface ChapterSettlementQuote {
  at: GameTime;
  target: number;
  cashBefore: number;
  sales: ChapterSettlementSale[];
  proceeds: number;
  repaid: number;
  realized: number;
  cashAfter: number;
}

export type ChapterSettlementResult =
  | { ok: true; account: Account; quote: ChapterSettlementQuote }
  | { ok: false; reason: 'invalidTarget' | 'invalidTime' | 'staleTime' | 'incompleteSale' }
  | { ok: false; reason: 'tradeFailed'; stock: string; tradeReason: TradeFail }
  | { ok: false; reason: 'remainingDebt'; debt: number }
  | { ok: false; reason: 'belowTarget'; quote: ChapterSettlementQuote };

/** 원본은 그대로 두고, 적용 가능한 정산 내역과 계좌 복사본을 계산한다. */
export function prepareChapterSettlement(
  account: Account,
  world: GameWorld,
  at: GameTime,
  target: number,
  executeSale: ChapterSalePolicy,
): ChapterSettlementResult {
  if (!Number.isSafeInteger(target) || target < 0) return { ok: false, reason: 'invalidTarget' };
  if (!Number.isSafeInteger(at.day) || at.day < 0 || !Number.isFinite(at.minute) ||
    at.minute < TIME.wakeMinute || at.minute >= TIME.forcedSleepMinute) {
    return { ok: false, reason: 'invalidTime' };
  }
  if (compareTime(at, account.at) < 0) return { ok: false, reason: 'staleTime' };

  const draft = structuredClone(account);
  const settlementTime = { ...at };
  sync(draft, world, settlementTime);
  const cashBefore = draft.cash;
  const debtBefore = debtOf(draft);
  const holdings = Object.entries(draft.holdings).map(([stock, { qty, avg }]) => ({ stock, qty, avg }));
  const sales: ChapterSettlementSale[] = [];
  let proceeds = 0;
  let realized = 0;

  for (const { stock, qty, avg } of holdings) {
    const result = executeSale(draft, world, settlementTime, stock, qty);
    if (!result.ok) return { ok: false, reason: 'tradeFailed', stock, tradeReason: result.reason };
    if (result.qty !== qty) return { ok: false, reason: 'incompleteSale' };
    sales.push({ stock, qty, price: result.price, amount: result.amount });
    proceeds += result.amount;
    realized += result.pnl ?? (result.price - avg) * qty;
  }
  if (Object.values(draft.holdings).some(({ qty }) => qty !== 0)) return { ok: false, reason: 'incompleteSale' };

  // 매도 대금으로 이미 상환한 뒤에 남은 빚만 현금에서 갚는다.
  if (debtOf(draft) > 0) repayCredit(draft, world, settlementTime);
  const debt = debtOf(draft);
  if (debt !== 0) return { ok: false, reason: 'remainingDebt', debt };

  const quote: ChapterSettlementQuote = {
    at: { ...settlementTime },
    target,
    cashBefore,
    sales,
    proceeds,
    repaid: debtBefore - debt,
    realized,
    cashAfter: draft.cash,
  };
  if (!(quote.cashAfter >= target)) return { ok: false, reason: 'belowTarget', quote };
  return { ok: true, account: draft, quote };
}

/** 같은 거래일의 견적인지 확인하고 금액과 종목별 체결 내역을 비교한다. */
export function sameChapterSettlementQuote(previous: ChapterSettlementQuote, current: ChapterSettlementQuote): boolean {
  return previous.at.day === current.at.day &&
    previous.target === current.target &&
    previous.cashBefore === current.cashBefore &&
    previous.proceeds === current.proceeds &&
    previous.repaid === current.repaid &&
    previous.realized === current.realized &&
    previous.cashAfter === current.cashAfter &&
    previous.sales.length === current.sales.length &&
    previous.sales.every(({ stock, qty, price, amount }, i) => {
      const sale = current.sales[i];
      return sale?.stock === stock && sale.qty === qty && sale.price === price && sale.amount === amount;
    });
}
