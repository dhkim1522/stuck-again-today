// npx tsx src/tools/balance-audit.ts [결정 시드 수] [출력 경로] [결정 시드 접두사]
import { carryLifeCardLog } from '../engine/account/lifeCardLog.ts';
import { datingNow } from '../engine/datingNow.ts';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { scheduledCardStep } from '../engine/account/lifeCards.ts';
import { lifeMarkets, nextLifeMarket } from '../data/lifeMarkets.ts';
import { MONEY } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import { wardrobeShopItems, type WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { chapterDeadline, completedLife, LIFE_AGES } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { advanceChapter, chooseChapterLife, createChapterProgress, startArrivedChapter,
  type ChapterMarket, type ChapterProgress } from '../engine/chapterProgress.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { newAccount, portfolio, sync, type Account, type GameWorld, type LedgerKind } from '../engine/player.ts';
import { Rng } from '../engine/rng.ts';
import { chapterDayNews } from '../engine/shareholderStory.ts';
import { purchaseWardrobeItem } from '../engine/wardrobePurchase.ts';
import { confirmAuditRecoveryClose, finishRecoveryChapter, observeRecoveryLedgerEntry, recoveryChapterStats,
  recoveryEveningResponse, type RecoveryAudit } from './balance-audit-engine-recovery.ts';
import type { RecoveryAuditOutcome } from './balance-audit-comparison.ts';
import { eveningResponse, observeResponseSettlement, openingResponse, responsePolicy, responseStats,
  type ResponsePolicy, type ResponseState } from './balance-audit-response.ts';
import { chooseAuditCard, endAuditStories, nextStory, payForBlindDate, playStory, type StoryState } from './balance-audit-stories.ts';
import { dayQuotes, startStrategy, STRATEGIES, STRATEGY_IDS, TRADE_MINUTES, tradeStrategy,
  type Strategy, type StrategyState } from './balance-audit-strategies.ts';

const LATE_CHECK = 22 * 60;
const TENSION_DRAWDOWN = 0.20;

interface Wealth {
  minNet: number;
  minCash: number;
  peak: number;
  maxDrawdown: number;
  firstNonPositive?: string;
  firstCashNegative?: string;
  tensionStart?: number;
  tensionPeak?: number;
  tensionEpisodes: number;
  recoveries: number;
  longestRecovery: number;
}

function wealthFrom(cash: number): Wealth {
  return { minNet: cash, minCash: cash, peak: cash, maxDrawdown: 0,
    tensionEpisodes: 0, recoveries: 0, longestRecovery: 0 };
}

function observeWealth(wealth: Wealth, net: number, cash: number, date: string, day: number) {
  wealth.minNet = Math.min(wealth.minNet, net);
  wealth.minCash = Math.min(wealth.minCash, cash);
  if (net <= 0) wealth.firstNonPositive ??= date;
  if (cash < 0) wealth.firstCashNegative ??= date;
  wealth.peak = Math.max(wealth.peak, net);
  const drawdown = wealth.peak > 0 ? (wealth.peak - net) / wealth.peak : 0;
  wealth.maxDrawdown = Math.max(wealth.maxDrawdown, drawdown);
  if (wealth.tensionStart === undefined && drawdown >= TENSION_DRAWDOWN) {
    wealth.tensionStart = day;
    wealth.tensionPeak = wealth.peak;
    wealth.tensionEpisodes++;
  }
  if (wealth.tensionStart !== undefined && net >= wealth.tensionPeak!) {
    wealth.recoveries++;
    wealth.longestRecovery = Math.max(wealth.longestRecovery, day - wealth.tensionStart);
    delete wealth.tensionStart;
    delete wealth.tensionPeak;
  }
}

type CardMonth = { income: number; expense: number };
function chapterStats(startCash: number) {
  return {
    wealth: wealthFrom(startCash), tradeDays: 0, orders: 0, shares: 0, turnover: 0, rejectedOrders: 0,
    wantedCashBlocked: 0, sameDayNewsOrders: 0, missedTradingWindows: 0,
    days: 0, holdingDays: 0, negativeCashDays: 0, nonPositiveNetDays: 0, noBuyingPowerDays: 0,
    negativeCashSettlements: 0, nonPositiveNetSettlements: 0,
    winningDays: 0, losingDays: 0, daysUp5Pct: 0, daysDown5Pct: 0, maxWinStreak: 0, maxLossStreak: 0,
    upperLimitHeldDays: 0, lowerLimitHeldDays: 0, cardsSeen: 0, cardsChosen: 0, cardsAutoChosen: 0,
    storyChoices: 0, skippedStoryWindows: 0, activityMinutes: 0, wardrobePurchases: 0,
    flows: {} as Partial<Record<LedgerKind, number>>, cardMonths: {} as Record<string, CardMonth>,
  };
}

type ChapterStats = ReturnType<typeof chapterStats>;
interface ChapterResult extends ChapterStats {
  age: number;
  marketVersion: string;
  startDate: string;
  endDate: string;
  startCash: number;
  endCash: number;
  growth: number | null;
  investmentProfit: number;
  lifeCashFlow: number;
  cashBeforeLiquidation: number;
  liquidationOrders: number;
  liquidationShares: number;
  liquidationProceeds: number;
  cardOffsetMonths: number;
  cardOffsetWon: number;
  selectedStoryIds: string[];
  cashControlEndCash?: number;
  cashControlDifference?: number;
  response?: ReturnType<typeof responseStats>;
  recovery?: RecoveryAuditOutcome;
}

interface Run {
  strategy: Strategy;
  decisionSeed: string;
  chapters: ChapterResult[];
  wealth: Wealth;
  progress: ChapterProgress;
  stats: ChapterStats;
  tradeState: StrategyState;
  stories: StoryState;
  storyPlan?: ReturnType<typeof nextStory>;
  storyPlanDirty: boolean;
  ownedWardrobe: WardrobeShopItemId[];
  response?: ResponseState;
  recovery?: RecoveryAudit;
}

function openAuditMarket(settings: ChapterMarket) {
  const opened = openChapterMarket(settings);
  const { world } = opened;
  const dateOf = world.calendar.dateOf.bind(world.calendar);
  const dates: string[] = [];
  world.calendar.dateOf = day => dates[day] ??= dateOf(day);
  // The simulator only reads storyAt through todayConditions. Share its immutable
  // opening snapshot among the accounts processed at the same market day.
  const storyAt = world.storyAt.bind(world);
  const stories: ReturnType<typeof storyAt>[] = [];
  world.storyAt = day => stories[day] ??= storyAt(day);
  return opened;
}

function accountFor(market: ChapterMarket, world: GameWorld, age: number, cash: number, before?: Account, storyIds: readonly string[] = []) {
  const account = newAccount(world, market.entryDate);
  account.cash = account.base = cash;
  account.lifeEventAge = age;
  account.lifeEventDays = chapterDeadline(world.calendar, account.startDay).day - account.startDay + 1;
  if (before) {
    account.retired = age === 67;
    account.watch = [...before.watch];
    account.forks = before.forks?.filter(f => !f.pending && f.choice).map(f => ({ ...f, day: account.startDay }));
    carryLifeCardLog(before, account, world.calendar, datingNow(storyIds));
  } else {
    account.firstDayDinner = account.firstWeekStories = true; account.soldStockMates = []; account.lifeCards35 = true;
  }
  return account;
}

function rngFor(run: Run, key: string, time: number | string = '') {
  const mode = key === 'trade' ? run.strategy : STRATEGIES[run.strategy].cashControl;
  return Rng.of(run.decisionSeed, mode, run.progress.age, key, time);
}

function freshRun(strategy: Strategy, decisionSeed: string, market: ChapterMarket, world: GameWorld, policy?: ResponsePolicy): Run {
  const age = LIFE_AGES[0];
  const account = accountFor(market, world, age, MONEY.startCash);
  const progress = createChapterProgress(`${strategy}/${decisionSeed}`, { market, age, target: 0 }, account);
  progress.facts = [];
  return {
    strategy, decisionSeed, progress, wealth: wealthFrom(account.cash), stats: chapterStats(account.cash), chapters: [],
    tradeState: startStrategy(strategy, Rng.of(decisionSeed, STRATEGIES[strategy].cashControl, age, 'allocation'),
      world.listedOn(market.entryDate), account.startDay),
    stories: { ids: [], facts: [], offered: new Set() }, storyPlanDirty: true, ownedWardrobe: [],
    response: policy ? { policy, stats: responseStats(), insolventDays: 0, noOrderStreak: 0 } : undefined,
    recovery: policy && progress.account.recovery
      ? { chapter: recoveryChapterStats(), qualifyingSinceEntry: 0 } : undefined,
  };
}

function playDay(run: Run, world: GameWorld, day: number, date: string, deadline: GameTime,
  stocks: ReturnType<GameWorld['listedOn']>, quotes: ReturnType<typeof dayQuotes>, lifeDay: number) {
  const { account, chapter, age } = run.progress;
  const { stats, stories, response, recovery } = run;
  const spend = STRATEGIES[run.strategy].spend;
  const wake = { day, minute: TIME.wakeMinute };
  const bedtime = day === deadline.day ? deadline.minute : LATE_CHECK;
  let cashNegative = false;
  let noBuyingPower = false;
  let netNonPositive = false;
  const ordersBefore = stats.orders;
  let soldForLiving = false;
  const observe = (at: GameTime) => {
    const net = portfolio(account, world, at).total;
    cashNegative ||= account.cash < 0;
    noBuyingPower ||= account.cash <= 0;
    netNonPositive ||= net <= 0;
    observeWealth(stats.wealth, net, account.cash, date, day);
    observeWealth(run.wealth, net, account.cash, date, lifeDay);
  };
  const syncAndObserve = (at: GameTime) => {
    sync(account, world, at);
    observe(at);
    if (recovery && at.day < deadline.day && confirmAuditRecoveryClose(account, world, at, recovery)) observe(at);
  };

  sync(account, world, wake);
  observe(wake);
  if (stories.pendingWeekendPay) {
    payForBlindDate(account, stories.pendingWeekendPay);
    delete stories.pendingWeekendPay;
    observe(wake);
  }

  const cardMinute = scheduledCardStep(account, world, day).minute;
  const tradeRng = day >= run.tradeState.nextTrade ? rngFor(run, 'trade', day) : undefined;
  const tradeMinute = tradeRng ? TRADE_MINUTES[tradeRng.int(0, TRADE_MINUTES.length - 1)]! : Infinity;
  const wardrobeRng = spend && age >= 35 && day === account.startDay + 8 ? rngFor(run, 'wardrobe') : undefined;
  const wardrobeMinute = wardrobeRng?.chance(0.80) ? 12 * 60 : Infinity;
  const canShowCard = cardMinute < bedtime;
  const scheduled = [
    { minute: canShowCard ? cardMinute : Infinity, kind: 'card' as const },
    { minute: tradeMinute, kind: 'trade' as const },
    { minute: wardrobeMinute, kind: 'wardrobe' as const },
    { minute: bedtime, kind: 'bed' as const },
    ...(response && Object.keys(account.holdings).length ? [{ minute: TIME.preOpen, kind: 'response' as const }] : []),
    ...(recovery && bedtime > TIME.afterClose ? [{ minute: TIME.afterClose, kind: 'close' as const }] : []),
  ].sort((a, b) => a.minute - b.minute);
  let at = wake;
  let slot = 0;
  while (at.day === day && slot < scheduled.length) {
    if (run.storyPlanDirty) {
      run.storyPlan = nextStory(account, world, stories, deadline, at);
      run.storyPlanDirty = false;
    }
    const action = scheduled[slot]!;
    const story = run.storyPlan;
    if (story && story.at.day === day && story.at.minute <= action.minute && story.at.minute <= bedtime) {
      const from = compareTime(story.at, at) < 0 ? at : story.at;
      syncAndObserve(from);
      const result = playStory(account, world, stories, deadline, { ...story, at: from }, chapter, spend,
        rngFor(run, 'story', story.key));
      run.storyPlanDirty = true;
      if (result) {
        stats.storyChoices++;
        stats.activityMinutes += result.minutes;
        observe(from);
      } else stats.skippedStoryWindows++;
      at = result?.to ?? from;
      // Weekend commitments land next morning. The next daily pass observes that morning
      // after the actual living costs and before posting a weekend blind-date debit.
      if (at.day === day && compareTime(at, from) > 0) {
        syncAndObserve(at);
      }
      continue;
    }
    slot++;
    if (action.minute > bedtime) break;
    if (action.minute < at.minute && action.kind !== 'card') {
      if (action.kind === 'trade') {
        stats.missedTradingWindows++;
        run.tradeState.nextTrade = day + 1;
      }
      if (action.kind === 'bed') break;
      continue;
    }
    if (action.kind === 'response' && account.cash >= 0) continue;
    at = { day, minute: Math.max(at.minute, action.minute) };
    syncAndObserve(at);
    if (action.kind === 'card') {
      const shown = account.cards.at(-1);
      if (shown?.day === day && shown.pending) {
        const to = chooseAuditCard(account, world, stories, shown, at, chapter, spend, rngFor(run, 'card', shown.key), deadline);
        if (to) {
          stats.cardsChosen++;
          stats.activityMinutes += Math.max(0, to.minute - at.minute);
          run.storyPlanDirty ||= day === account.startDay;
          observe(at);
          if (to.day === day) {
            at = to;
            syncAndObserve(at);
          }
        }
      }
    } else if (action.kind === 'response') {
      const sale = openingResponse(account, world, at, response!);
      if (sale?.orders) {
        soldForLiving = true;
        stats.tradeDays++;
        stats.orders += sale.orders;
        stats.turnover += sale.turnover;
        stats.shares += sale.shares;
        observe(at);
      }
    } else if (action.kind === 'trade') {
      if (response && (soldForLiving || account.cash < 0)) {
        response.stats.postponedTrades++;
        run.tradeState.nextTrade = day + 1;
        continue;
      }
      const activity = tradeStrategy(run.strategy, run.tradeState, tradeRng!, account, world, at, stocks, quotes(at.minute));
      stats.tradeDays += Number(activity.count > 0);
      stats.orders += activity.count;
      stats.turnover += activity.value;
      stats.shares += activity.shares;
      stats.rejectedOrders += activity.rejected;
      stats.wantedCashBlocked += activity.wantedCashBlocked;
      stats.sameDayNewsOrders += activity.recentNewsOrders;
      observe(at);
    } else if (action.kind === 'wardrobe') {
      const items = wardrobeShopItems(age).filter(item => item.age === age && !run.ownedWardrobe.includes(item.id));
      if (items.length) {
        const item = items[wardrobeRng!.int(0, items.length - 1)]!;
        if (purchaseWardrobeItem(account, world, at, age, run.ownedWardrobe, item.id).ok) {
          run.ownedWardrobe.push(item.id);
          stats.wardrobePurchases++;
          observe(at);
        }
      }
    }
  }

  // Even on a weekend activity the account has its ordinary 20:00 daily record.
  if (account.at.minute < TIME.afterClose) {
    const close = { day, minute: TIME.afterClose };
    syncAndObserve(close);
  }
  const record = account.days.at(-1);
  if (!record || record.day !== day) throw new Error(`Missing daily record for ${date}`);
  if (response) {
    observeResponseSettlement(response, record.cash, record.total, stats.orders - ordersBefore);
    // Use the evening once planned activities have finished. A weekend commitment
    // that already carried the player into the next morning leaves no call tonight.
    if (at.day === day) {
      const from = { day, minute: Math.max(at.minute, bedtime) };
      const receipt = recovery ? recoveryEveningResponse(account, world, from, deadline, response)
        : eveningResponse(account, world, from, deadline, response);
      if (receipt) {
        stats.activityMinutes += receipt.minutes;
        observe(receipt.to);
      }
    }
  }
  stats.days++;
  stats.holdingDays += Number(record.holdings.length > 0);
  stats.negativeCashDays += Number(cashNegative);
  stats.noBuyingPowerDays += Number(noBuyingPower);
  stats.nonPositiveNetDays += Number(netNonPositive);
  stats.negativeCashSettlements += Number(record.cash < 0);
  stats.nonPositiveNetSettlements += Number(record.total <= 0);
  stats.winningDays += Number(record.pnl > 0);
  stats.losingDays += Number(record.pnl < 0);
  stats.daysUp5Pct += Number(record.pnlRate >= 0.05);
  stats.daysDown5Pct += Number(record.pnlRate <= -0.05);
  stats.maxWinStreak = Math.max(stats.maxWinStreak, record.winStreak);
  stats.maxLossStreak = Math.max(stats.maxLossStreak, record.lossStreak);
  stats.upperLimitHeldDays += Number(record.flags.includes('upperHeld'));
  stats.lowerLimitHeldDays += Number(record.flags.includes('lowerHeld'));
  for (const card of account.cards) {
    if (card.day === day) stats.cardsSeen++;
    if (card.day === day - 1 && card.missed) stats.cardsAutoChosen++;
  }
  for (let i = account.ledger.length - 1; i >= 0; i--) {
    const entry = account.ledger[i]!;
    if (entry.day !== day) break;
    if (entry.kind === 'buy' || entry.kind === 'sell') continue;
    if (recovery) observeRecoveryLedgerEntry(account, entry, recovery.chapter);
    stats.flows[entry.kind] = (stats.flows[entry.kind] ?? 0) + entry.amount;
    if (entry.kind !== 'card') continue;
    const month = date.slice(0, 7);
    const flow = stats.cardMonths[month] ??= { income: 0, expense: 0 };
    flow.income += Math.max(0, entry.amount);
    flow.expense += Math.max(0, -entry.amount);
  }
}

function finishChapter(run: Run, market: ReturnType<typeof openChapterMarket>, deadline: GameTime) {
  const { progress, stats, stories } = run;
  const { account, age, chapter } = progress;
  const { world } = market;
  endAuditStories(account, world, stories, chapter, deadline);
  const result = advanceChapter({ ...progress, facts: stories.facts, ownedWardrobe: run.ownedWardrobe }, market, deadline);
  if (!result.ok || result.next.phase !== 'choice') {
    throw new Error(`Settlement failed at ${age} for ${progress.runId} ${JSON.stringify(result)}`);
  }
  const { next } = result;
  const { quote, date } = next.settlement;
  const offsets = Object.values(stats.cardMonths).map(month => Math.min(month.income, month.expense));
  const investmentProfit = (next.account.realized ?? 0) - (next.account.credit?.interest ?? 0);
  const recovery = run.recovery ? finishRecoveryChapter(next.account, world, quote.at, run.recovery.chapter) : undefined;
  const adjusted = recovery?.adjusted ?? 0;
  const lifeCashFlow = Object.values(stats.flows).reduce((sum, amount) => sum + amount, 0) - adjusted;
  if (Math.abs(progress.startCash + investmentProfit + lifeCashFlow + adjusted - quote.cashAfter) > 0.01) {
    throw new Error(`Unbalanced cash replay for ${progress.runId} at ${age}`);
  }
  run.chapters.push({
    ...stats, age, marketVersion: progress.market.dataVersion, startDate: progress.market.entryDate, endDate: date,
    startCash: progress.startCash, endCash: quote.cashAfter,
    growth: progress.startCash > 0 ? quote.cashAfter / progress.startCash - 1 : null,
    investmentProfit, lifeCashFlow,
    cashBeforeLiquidation: quote.cashBefore, liquidationOrders: quote.sales.length,
    liquidationShares: quote.sales.reduce((sum, sale) => sum + sale.qty, 0), liquidationProceeds: quote.proceeds,
    cardOffsetMonths: offsets.filter(amount => amount > 0).length, cardOffsetWon: offsets.reduce((sum, amount) => sum + amount, 0),
    selectedStoryIds: stories.facts.filter(fact => fact.chapter === chapter && !fact.id.startsWith('life-card-')).map(fact => fact.id),
    ...(run.response && { response: run.response.stats }),
    ...(recovery && { recovery }),
  });
  run.progress = next;
}

function enterAge(run: Run, market: ChapterMarket, opened: ReturnType<typeof openChapterMarket>, age: number) {
  const before = run.progress;
  const arrival = chooseChapterLife(before, { id: 'years-pass', cost: 0 }, cash => ({
    ...opened, account: accountFor(market, opened.world, age, cash, before.account, run.stories.ids), market, age, target: 0,
  }));
  if (!arrival.ok) throw new Error(`Arrival failed at ${age} for ${before.runId} ${arrival.reason}`);
  const started = startArrivedChapter(arrival.next);
  if (!started.ok) throw new Error(`Start failed at ${age} for ${before.runId} ${started.reason}`);
  run.progress = started.next;
  run.stats = chapterStats(run.progress.startCash);
  if (run.response) run.response.stats = responseStats();
  if (run.recovery) run.recovery.chapter = recoveryChapterStats();
  run.tradeState = startStrategy(run.strategy, rngFor(run, 'allocation'), opened.world.listedOn(market.entryDate), opened.entryDay);
  run.stories.offered = new Set();
  run.storyPlanDirty = true;
}

function complete(run: Run) {
  const ending = completedLife(run.progress, run.progress.runId);
  if (!ending) throw new Error(`Missing ending for ${run.progress.runId}`);
  let recovery: RecoveryAuditOutcome | undefined;
  if (run.recovery) {
    const totals = recoveryChapterStats();
    for (const part of run.chapters) {
      for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += part.recovery![key];
    }
    recovery = { ...totals, finalPhase: run.chapters.at(-1)!.recovery!.finalPhase };
  }
  return {
    strategy: run.strategy, decisionSeed: run.decisionSeed, endingReached: true,
    finalCash: ending.finalCash, growthFromStart: ending.finalCash / MONEY.startCash - 1, wealth: run.wealth,
    totalInvestmentProfit: ending.chapters.reduce((sum, part) => sum + part.investmentProfit, 0),
    totalLifeCashFlow: run.chapters.reduce((sum, part) => sum + part.lifeCashFlow, 0),
    chapters: run.chapters,
    ...(run.response && { responsePolicy: run.response.policy }),
    ...(recovery && { recovery }),
  };
}

export function simulateBalance(decisionSeeds: number, seedPrefix = 'balance-audit-v1', log: (message: string) => void = () => {},
  options: { firstMarket?: ChapterMarket; seedOffset?: number; responses?: boolean } = {}) {
  if (!Number.isSafeInteger(decisionSeeds) || decisionSeeds < 1) throw new Error('Decision seed count must be a positive integer');
  const { firstMarket = lifeMarkets[0]!, seedOffset = 0, responses = false } = options;
  if (!Number.isSafeInteger(seedOffset) || seedOffset < 0 || !Number.isSafeInteger(seedOffset + decisionSeeds)) {
    throw new Error('Decision seed range must use nonnegative safe integers');
  }
  let market = firstMarket;
  let opened = openAuditMarket(market);
  const runs = Array.from({ length: decisionSeeds }, (_, index) => {
    const seedIndex = index + seedOffset;
    const policy = responses ? responsePolicy(seedIndex) : undefined;
    return STRATEGY_IDS.map(strategy => freshRun(strategy, `${seedPrefix}/${seedIndex}`, market, opened.world, policy));
  }).flat();
  let priorDays = 0;
  const markets = [];
  for (const [index, age] of LIFE_AGES.entries()) {
    if (index > 0) {
      market = nextLifeMarket(market, index)!;
      opened = openAuditMarket(market);
      for (const run of runs) enterAge(run, market, opened, age);
    }
    const { world, entryDay } = opened;
    const deadline = chapterDeadline(world.calendar, entryDay);
    const ageStart = performance.now();
    for (let day = entryDay; day <= deadline.day; day++) {
      const date = world.calendar.dateOf(day);
      const stocks = world.listedOn(date);
      const news = chapterDayNews(world, day);
      const quotes = dayQuotes(world, stocks, news, day);
      for (const run of runs) playDay(run, world, day, date, deadline, stocks, quotes, priorDays + day - entryDay);
    }
    for (const run of runs) finishChapter(run, opened, deadline);
    const days = deadline.day - entryDay + 1;
    markets.push({ ...market, age, days, endDate: world.calendar.dateOf(deadline.day) });
    priorDays += days;
    log(`${age}세 ${days}거래일, ${runs.length}판, ${((performance.now() - ageStart) / 1000).toFixed(1)}초`);
  }
  const results = runs.map(complete);
  const controls = new Map(results.map(run => [`${run.decisionSeed}/${run.strategy}`, run]));
  for (const run of results) {
    const control = controls.get(`${run.decisionSeed}/${STRATEGIES[run.strategy].cashControl}`)!;
    for (const [index, part] of run.chapters.entries()) {
      part.cashControlEndCash = control.chapters[index]!.endCash;
      part.cashControlDifference = part.endCash - part.cashControlEndCash;
    }
  }
  return { markets, results };
}

export type LifeResult = ReturnType<typeof complete>;

function proportion(count: number, total: number) {
  return count / total;
}

function distribution(values: number[]) {
  values.sort((a, b) => a - b);
  const at = (quantile: number) => {
    const index = (values.length - 1) * quantile;
    const lower = Math.floor(index);
    return values[lower]! + (values[Math.ceil(index)]! - values[lower]!) * (index - lower);
  };
  return { min: at(0), p05: at(0.05), p25: at(0.25), p50: at(0.50), p75: at(0.75), p95: at(0.95), max: at(1) };
}

const sum = (runs: LifeResult[], value: (run: LifeResult) => number) => runs.reduce((total, run) => total + value(run), 0);
const count = (runs: LifeResult[], predicate: (run: LifeResult) => boolean) => runs.filter(predicate).length;

export function summarizeBalance(results: LifeResult[]) {
  return Object.fromEntries(STRATEGY_IDS.map(strategy => {
    const lives = results.filter(run => run.strategy === strategy);
    const n = lives.length;
    const totalDays = sum(lives, run => run.chapters.reduce((days, part) => days + part.days, 0));
    const partSummary = LIFE_AGES.map((age, index) => {
      const parts = lives.map(run => run.chapters[index]!);
      return {
        age, nonPositiveNetLives: parts.filter(part => part.wealth.firstNonPositive !== undefined).length,
        negativeCashLives: parts.filter(part => part.wealth.firstCashNegative !== undefined).length,
        negativeEndCashLives: parts.filter(part => part.endCash < 0).length,
        monthlyCardOffsets: parts.reduce((total, part) => total + part.cardOffsetMonths, 0),
        monthlyCardOffsetWon: parts.reduce((total, part) => total + part.cardOffsetWon, 0),
        endCash: distribution(parts.map(part => part.endCash)),
        investmentProfit: distribution(parts.map(part => part.investmentProfit)),
        lifeCashFlow: distribution(parts.map(part => part.lifeCashFlow)),
        maxDrawdown: distribution(parts.map(part => part.wealth.maxDrawdown)),
        cashControlDifference: distribution(parts.map(part => part.cashControlDifference!)),
      };
    });
    return [strategy, {
      n,
      nonPositiveNetLives: count(lives, run => run.wealth.firstNonPositive !== undefined),
      negativeCashLives: count(lives, run => run.wealth.firstCashNegative !== undefined),
      nonPositiveEndLives: count(lives, run => run.finalCash <= 0),
      belowStartAtEnd: count(lives, run => run.finalCash < MONEY.startCash),
      beatCashControl: count(lives, run => run.chapters.at(-1)!.cashControlDifference! > 0),
      lostMoneyTrading: count(lives, run => run.totalInvestmentProfit < -0.01),
      finalCash: distribution(lives.map(run => run.finalCash)),
      growthFromStart: distribution(lives.map(run => run.growthFromStart)),
      cashControlDifference: distribution(lives.map(run => run.chapters.at(-1)!.cashControlDifference!)),
      investmentProfit: distribution(lives.map(run => run.totalInvestmentProfit)),
      lifeCashFlow: distribution(lives.map(run => run.totalLifeCashFlow)),
      maxDrawdown: distribution(lives.map(run => run.wealth.maxDrawdown)),
      cashNegativeDayFraction: proportion(sum(lives, run => run.chapters.reduce((total, part) => total + part.negativeCashDays, 0)), totalDays),
      netNonPositiveDayFraction: proportion(sum(lives, run => run.chapters.reduce((total, part) => total + part.nonPositiveNetDays, 0)), totalDays),
      tradeDays: distribution(lives.map(run => run.chapters.reduce((total, part) => total + part.tradeDays, 0))),
      orders: distribution(lives.map(run => run.chapters.reduce((total, part) => total + part.orders, 0))),
      turnover: distribution(lives.map(run => run.chapters.reduce((total, part) => total + part.turnover, 0))),
      tensAndRecovery: {
        episodes: sum(lives, run => run.wealth.tensionEpisodes),
        recoveredEpisodes: sum(lives, run => run.wealth.recoveries),
        maxRecoveryDays: Math.max(...lives.map(run => run.wealth.longestRecovery)),
        upFivePercentDays: sum(lives, run => run.chapters.reduce((total, part) => total + part.daysUp5Pct, 0)),
        downFivePercentDays: sum(lives, run => run.chapters.reduce((total, part) => total + part.daysDown5Pct, 0)),
      },
      lifestyle: {
        chosenCards: sum(lives, run => run.chapters.reduce((total, part) => total + part.cardsChosen, 0)),
        storyChoices: sum(lives, run => run.chapters.reduce((total, part) => total + part.storyChoices, 0)),
        activityMinutes: sum(lives, run => run.chapters.reduce((total, part) => total + part.activityMinutes, 0)),
        wardrobePurchases: sum(lives, run => run.chapters.reduce((total, part) => total + part.wardrobePurchases, 0)),
      },
      chapters: partSummary,
    }];
  }));
}

function main() {
  const decisionSeeds = Number(process.argv[2] ?? 200);
  const output = resolve(process.argv[3] ?? 'out/balance-audit/baseline');
  const seedPrefix = process.argv[4] ?? 'balance-audit-v1';
  const { markets, results } = simulateBalance(decisionSeeds, seedPrefix, console.log);
  const summary = summarizeBalance(results);
  mkdirSync(output, { recursive: true });
  writeFileSync(resolve(output, 'runs.json'), JSON.stringify(results));
  writeFileSync(resolve(output, 'summary.json'), JSON.stringify({
    decisionSeeds, seedPrefix, simulations: results.length, marketPaths: 1, startingCash: MONEY.startCash,
    markets, strategies: STRATEGIES, tensionDrawdown: TENSION_DRAWDOWN, summary,
    method: {
      cashControl: 'Same decision seed and lifestyle policy. Account-dependent cards and choices can differ between paths. Investment profit isolates buy/sell P&L.',
      wealth: 'Net worth is sampled at wake, card/story/order checkpoints, and late evening. Daily close stats use the engine 20:00 daily record. Drawdown may exceed 100% when net worth becomes negative.',
      markets: 'Single versioned public 2.0 price/news path. Quotes are shared by age, day and observation minute. Rankings use only then-available prices and news.',
      lifestyle: 'Lifestyle policies choose costly cards and story options more often and optionally use the actual wardrobe shop. Optional betting, driving, and generic weekend travel are omitted.',
      timing: 'No browser interruptions, price or execution delays. One seeded scheduled trading minute per trading day. A story or card commitment can consume it.',
      cardOffsets: 'For each age and calendar month, offset is the lesser of total positive card flows and the absolute negative card flows. The same amount is hidden on each side if the UI only shows the net.',
    },
  }, null, 2) + '\n');
  console.table(Object.entries(summary).map(([strategy, row]) => ({
    strategy, n: row.n, netNonPositive: row.nonPositiveNetLives, cashNegative: row.negativeCashLives,
    finalCashMedian: Math.round(row.finalCash.p50), investmentProfitMedian: Math.round(row.investmentProfit.p50),
    beatCash: row.beatCashControl,
  })));
  console.log(output);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
