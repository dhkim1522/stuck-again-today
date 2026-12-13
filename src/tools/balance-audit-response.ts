import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { canTakeDesignatedDrive, completeDesignatedDrive } from '../engine/designatedDriver.ts';
import { CHAPTER_TRADE_RULES, portfolio, sell, sync, type Account, type GameWorld } from '../engine/player.ts';

export const RESPONSE_POLICIES = ['sell', 'income', 'hold'] as const;
export type ResponsePolicy = typeof RESPONSE_POLICIES[number];

export function responsePolicy(decisionIndex: number): ResponsePolicy {
  return RESPONSE_POLICIES[decisionIndex % RESPONSE_POLICIES.length]!;
}

export function responseStats() {
  return {
    saleOpportunityDays: 0, incomeOpportunityDays: 0,
    saleDays: 0, saleOrders: 0, saleProceeds: 0, saleRealized: 0,
    incomeDays: 0, incomeWon: 0, workMinutes: 0, postponedTrades: 0,
    settlementShortfallDays: 0, insolventSettlementDays: 0,
    insolventEpisodes: 0, resolvedInsolvencyEpisodes: 0, longestInsolvency: 0,
    longestNoOrderStreak: 0,
  };
}

export interface ResponseState {
  policy: ResponsePolicy;
  stats: ReturnType<typeof responseStats>;
  insolventDays: number;
  noOrderStreak: number;
}

export function openingResponse(account: Account, world: GameWorld, at: GameTime, response: ResponseState) {
  if (at.minute !== TIME.preOpen || account.cash >= 0 || !Object.keys(account.holdings).length) return;
  sync(account, world, at);
  if (account.cash >= 0) return;
  const holdings = portfolio(account, world, at).holdings
    .sort((a, b) => b.qty * b.price - a.qty * a.price || a.stock.localeCompare(b.stock));
  if (!holdings.length) return;
  const stats = response.stats;
  stats.saleOpportunityDays++;
  if (response.policy !== 'sell') return;

  let orders = 0, shares = 0, turnover = 0;
  for (const { stock, qty, price } of holdings) {
    // Orders use whole shares. A sale pays outstanding brokerage credit first.
    const deficit = -account.cash + (account.credit?.debt ?? 0);
    const sale = sell(account, world, at, stock, Math.min(qty, Math.ceil(deficit / price)), CHAPTER_TRADE_RULES);
    if (!sale.ok) continue;
    orders++;
    shares += sale.qty;
    turnover += sale.amount;
    stats.saleRealized += sale.pnl ?? 0;
    if (account.cash >= 0) break;
  }
  stats.saleDays += Number(orders > 0);
  stats.saleOrders += orders;
  stats.saleProceeds += turnover;
  return { orders, shares, turnover };
}

export function eveningResponse(account: Account, world: GameWorld, at: GameTime, deadline: GameTime, response: ResponseState) {
  if (account.cash >= 0 || !canTakeDesignatedDrive(account, at, deadline)) return;
  const stats = response.stats;
  stats.incomeOpportunityDays++;
  if (response.policy !== 'income') return;

  sync(account, world, at);
  const receipt = completeDesignatedDrive(account, at, deadline);
  if (!receipt) return;
  sync(account, world, receipt.to);
  stats.incomeDays++;
  stats.incomeWon += receipt.cash;
  stats.workMinutes += receipt.minutes;
  return receipt;
}

export function observeResponseSettlement(response: ResponseState, cash: number, total: number, ordersToday: number) {
  const stats = response.stats;
  stats.settlementShortfallDays += Number(cash < 0);
  if (cash < 0 && total <= 0) {
    stats.insolventSettlementDays++;
    if (response.insolventDays === 0) stats.insolventEpisodes++;
    response.insolventDays++;
    stats.longestInsolvency = Math.max(stats.longestInsolvency, response.insolventDays);
  } else if (response.insolventDays > 0) {
    stats.resolvedInsolvencyEpisodes++;
    response.insolventDays = 0;
  }
  response.noOrderStreak = ordersToday > 0 ? 0 : response.noOrderStreak + 1;
  stats.longestNoOrderStreak = Math.max(stats.longestNoOrderStreak, response.noOrderStreak);
}
