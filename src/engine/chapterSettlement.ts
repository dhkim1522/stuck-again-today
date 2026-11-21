import { TIME } from '../data/time.ts';
import { compareTime, type GameTime } from './clock.ts';
import { debtOf, portfolio, repayCredit, sync, type Account, type GameWorld, type TradeFail, type TradeResult } from './player.ts';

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

type DraftResult =
  | { ok: true; account: Account; quote: ChapterSettlementQuote }
  | { ok: false; reason: 'incompleteSale' }
  | { ok: false; reason: 'tradeFailed'; stock: string; tradeReason: TradeFail }
  | { ok: false; reason: 'remainingDebt'; debt: number }
  | { ok: false; reason: 'belowTarget'; quote: ChapterSettlementQuote };

export type ChapterSettlementResult = DraftResult | { ok: false; reason: 'invalidTarget' | 'invalidTime' | 'staleTime' };

/** 원본은 그대로 두고, 적용 가능한 정산 내역과 계좌 복사본을 계산한다. */
export function prepareChapterSettlement(
  account: Account,
  world: GameWorld,
  at: GameTime,
  target: number,
  executeSale: ChapterSalePolicy,
  life?: { startCash: number; due: boolean },
): ChapterSettlementResult {
  const snapshot = settlementSnapshot(account, world, at, target);
  if (!snapshot.ok) return snapshot;
  return settleDraft(snapshot.draft, world, snapshot.at, target, executeSale, life);
}

function settlementSnapshot(account: Account, world: GameWorld, at: GameTime, target: number) {
  if (!Number.isSafeInteger(target) || target < 0) return { ok: false, reason: 'invalidTarget' } as const;
  if (!Number.isSafeInteger(at.day) || at.day < 0 || !Number.isFinite(at.minute) ||
    at.minute < TIME.wakeMinute || at.minute >= TIME.forcedSleepMinute) {
    return { ok: false, reason: 'invalidTime' } as const;
  }
  if (compareTime(at, account.at) < 0) return { ok: false, reason: 'staleTime' } as const;

  const draft = structuredClone(account);
  const settlementTime = { ...at };
  sync(draft, world, settlementTime);
  return { ok: true, draft, at: settlementTime } as const;
}

/** 같은 계좌 복사본에서 매도 전 시세 평가와 정리 결과를 차례로 읽는다. */
export function chapterSettlementStatus(account: Account, world: GameWorld, at: GameTime, target: number,
  sale: ChapterSalePolicy, life?: { startCash: number; due: boolean }) {
  const snapshot = settlementSnapshot(account, world, at, target);
  if (!snapshot.ok) return snapshot;
  const summary = { target, date: world.calendar.dateOf(at.day), at: { ...at },
    netWorth: portfolio(snapshot.draft, world, snapshot.at).total };
  const result = settleDraft(snapshot.draft, world, snapshot.at, target, sale, life);
  if (result.ok) return { ok: true, ...summary, settlement: { ok: true, cashAfter: result.quote.cashAfter } } as const;
  if (result.reason === 'belowTarget') {
    return { ok: true, ...summary, settlement: { ok: false, reason: result.reason, cashAfter: result.quote.cashAfter } } as const;
  }
  return { ok: true, ...summary, settlement: result } as const;
}

function settleDraft(draft: Account, world: GameWorld, settlementTime: GameTime, target: number,
  executeSale: ChapterSalePolicy, life?: { startCash: number; due: boolean }): DraftResult {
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
  if (debt && life && draft.credit) {
    draft.credit.debt = 0;
    draft.cash -= debt;
    draft.ledger.push({ ...settlementTime, kind: 'repay', amount: -debt, debt: 0 });
  } else if (debt !== 0) return { ok: false, reason: 'remainingDebt', debt };

  const quote: ChapterSettlementQuote = {
    at: { ...settlementTime },
    target,
    cashBefore,
    sales,
    proceeds,
    repaid: debtBefore - debtOf(draft),
    realized,
    cashAfter: draft.cash,
  };
  const profit = (draft.realized ?? 0) - (draft.credit?.interest ?? 0);
  const eligible = life ? life.due || (life.startCash > 0 && profit >= target) : quote.cashAfter >= target;
  if (!eligible) return { ok: false, reason: 'belowTarget', quote };
  return { ok: true, account: draft, quote };
}
