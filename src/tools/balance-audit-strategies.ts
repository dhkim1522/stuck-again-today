import type { StockDef } from '../data/stocks.ts';
import type { GameTime } from '../engine/clock.ts';
import type { NewsItem } from '../engine/events.ts';
import type { Account, GameWorld } from '../engine/player.ts';
import { CHAPTER_TRADE_RULES, buy, portfolio, sell } from '../engine/player.ts';
import { Rng } from '../engine/rng.ts';

export const TRADE_MINUTES = [9 * 60 + 21, 12 * 60 + 31, 14 * 60 + 41, 16 * 60 + 11] as const;

export const STRATEGIES = {
  cash: { trade: 'none', spend: false, cashControl: 'cash', label: '현금 저축' },
  diversified: { trade: 'diversified', spend: false, cashControl: 'cash', label: '업종 분산' },
  concentrated: { trade: 'concentrated', spend: false, cashControl: 'cash', label: '고변동 종목 집중' },
  chase: { trade: 'chase', spend: false, cashControl: 'cash', label: '상승 추격' },
  contrarian: { trade: 'contrarian', spend: false, cashControl: 'cash', label: '하락 역추세' },
  lifestyle: { trade: 'diversified', spend: true, cashControl: 'lifestyleCash', label: '생활 소비와 업종 분산' },
  lifestyleCash: { trade: 'none', spend: true, cashControl: 'lifestyleCash', label: '생활 소비와 현금 저축' },
} as const;

export type Strategy = keyof typeof STRATEGIES;
export const STRATEGY_IDS = Object.keys(STRATEGIES) as Strategy[];

const riskier = (stock: StockDef) =>
  stock.character === 'growth' || stock.character === 'theme' || stock.character === 'dream' || stock.character === 'penny';

export interface StrategyState {
  basket: string[];
  nextTrade: number;
  replace: number;
  position?: string;
  allocation: number;
}

export function startStrategy(strategy: Strategy, rng: Rng, stocks: readonly StockDef[], start: number): StrategyState {
  const sectors = new Map<string, StockDef[]>();
  for (const stock of stocks) {
    const group = sectors.get(stock.sector) ?? [];
    group.push(stock);
    sectors.set(stock.sector, group);
  }
  const groups = [...sectors.values()];
  const basket = [];
  while (groups.length > 0 && basket.length < 8) {
    const group = groups.splice(rng.int(0, groups.length - 1), 1)[0]!;
    basket.push(group[rng.int(0, group.length - 1)]!.id);
  }
  const kind = STRATEGIES[strategy].trade;
  return {
    basket,
    nextTrade: kind === 'none' ? Infinity : start + rng.int(0, 4),
    replace: start,
    allocation: kind === 'diversified' ? rng.range(0.58, 0.84) :
      kind === 'concentrated' ? rng.range(0.94, 1) : rng.range(0.70, 0.99),
  };
}

interface Quotes {
  prices: Map<string, number>;
  winners: readonly string[];
  losers: readonly string[];
  currentCompanyNews: ReadonlySet<string>;
}

export function dayQuotes(world: GameWorld, stocks: readonly StockDef[], news: readonly NewsItem[], day: number) {
  const cache = new Map<number, Quotes>();
  return (minute: number) => {
    const hit = cache.get(minute);
    if (hit) return hit;
    const at = { day, minute };
    const date = world.calendar.dateOf(day);
    const view = world.day(day);
    const prices = new Map(stocks.map(stock => [stock.id, world.price(stock.id, at)]));
    const ranks = stocks.map(stock => ({
      id: stock.id, change: prices.get(stock.id)! / view.stocks[stock.id]!.base - 1,
    })).sort((a, b) => b.change - a.change || a.id.localeCompare(b.id));
    const currentCompanyNews = new Set(news.flatMap(item =>
      item.stock && item.date === date && item.minute <= minute ? [item.stock] : []));
    const quotes = { prices, winners: ranks.slice(0, 15).map(x => x.id),
      losers: ranks.slice(-15).reverse().map(x => x.id), currentCompanyNews };
    cache.set(minute, quotes);
    return quotes;
  };
}

interface OrderActivity {
  count: number;
  value: number;
  shares: number;
  rejected: number;
  wantedCashBlocked: number;
  recentNewsOrders: number;
}

export function tradeStrategy(strategy: Strategy, state: StrategyState, rng: Rng, account: Account, world: GameWorld,
  at: GameTime, stocks: readonly StockDef[], quotes: Quotes): OrderActivity {
  const activity: OrderActivity = { count: 0, value: 0, shares: 0, rejected: 0, wantedCashBlocked: 0, recentNewsOrders: 0 };
  const kind = STRATEGIES[strategy].trade;
  if (kind === 'none') return activity;

  let targets: string[];
  if (kind === 'diversified') {
    targets = state.basket;
    state.nextTrade = at.day + rng.int(8, 15);
  } else if (kind === 'concentrated') {
    if (state.position === undefined || at.day >= state.replace) {
      const universe = stocks.filter(riskier);
      state.position = universe[rng.int(0, universe.length - 1)]!.id;
      state.replace = at.day + rng.int(8, 45);
    }
    targets = [state.position];
    state.nextTrade = Math.min(state.replace, at.day + rng.int(3, 9));
  } else {
    const ranked = kind === 'chase' ? quotes.winners : quotes.losers;
    const visibleNews = ranked.filter(id => quotes.currentCompanyNews.has(id));
    const candidates = visibleNews.length && rng.chance(0.55) ? visibleNews : ranked;
    const pool = [...candidates];
    targets = [];
    const targetCount = kind === 'chase' ? rng.int(1, 4) : rng.int(2, 5);
    while (targets.length < targetCount && pool.length) targets.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]!);
    state.nextTrade = at.day + (kind === 'chase' ? rng.int(2, 6) : rng.int(3, 9));
  }

  const record = (result: ReturnType<typeof buy>, stock: string) => {
    if (!result.ok) {
      activity.rejected++;
      return;
    }
    activity.count++;
    activity.value += Math.abs(result.amount);
    activity.shares += result.qty;
    if (quotes.currentCompanyNews.has(stock)) activity.recentNewsOrders++;
  };

  const total = portfolio(account, world, at).total;
  const budget = Math.max(0, Math.floor(total * state.allocation / targets.length));
  for (const [stock, holding] of Object.entries(account.holdings)) {
    if (!targets.includes(stock)) record(sell(account, world, at, stock, holding.qty, CHAPTER_TRADE_RULES), stock);
    else if (kind === 'diversified' && holding.qty * quotes.prices.get(stock)! > 1.4 * budget) {
      const surplus = holding.qty - Math.floor(budget / quotes.prices.get(stock)!);
      if (surplus > 0) record(sell(account, world, at, stock, surplus, CHAPTER_TRADE_RULES), stock);
    }
  }
  for (const stock of targets) {
    const price = quotes.prices.get(stock)!;
    const targetQty = Math.floor(budget / price);
    const needed = targetQty - (account.holdings[stock]?.qty ?? 0);
    if (needed <= 0) continue;
    const qty = Math.min(needed, Math.floor(Math.max(0, account.cash) / price));
    if (qty > 0) record(buy(account, world, at, stock, qty, 'cash', CHAPTER_TRADE_RULES), stock);
    else activity.wantedCashBlocked++;
  }
  return activity;
}
