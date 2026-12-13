// npx tsx src/tools/balance-audit-recovery.ts run <seed count> <directory> [seed offset] [legacy | recovery]
// npx tsx src/tools/balance-audit-recovery.ts merge <directory> <shard directories...>
// npx tsx src/tools/balance-audit-recovery.ts compare <directory> <legacy directory> <recovery directory>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { previousRetirementLifeMarkets, recoveryLifeMarkets } from '../data/lifeMarkets.ts';
import { compareAudits } from './balance-audit-comparison.ts';
import { RESPONSE_POLICIES, responseStats } from './balance-audit-response.ts';
import { STRATEGY_IDS } from './balance-audit-strategies.ts';
import { simulateBalance, summarizeBalance, type LifeResult } from './balance-audit.ts';

const SEED_PREFIX = 'balance-audit-v1';
type MarketPath = ReturnType<typeof simulateBalance>['markets'];
type Metadata = { seedOffset: number; decisionSeeds: number; markets: MarketPath; mode?: 'legacy' | 'recovery' };

function readJson<T>(directory: string, name: string): T {
  return JSON.parse(readFileSync(resolve(directory, name), 'utf8')) as T;
}

function summarizeResponses(results: LifeResult[]) {
  const metricNames = Object.keys(responseStats()) as (keyof ReturnType<typeof responseStats>)[];
  const summarize = (lives: LifeResult[]) => {
    const parts = lives.flatMap(run => run.chapters.map(chapter => chapter.response!));
    const metrics = Object.fromEntries(metricNames.map(key => [
      key,
      key === 'longestInsolvency' || key === 'longestNoOrderStreak'
        ? parts.reduce((max, part) => Math.max(max, part[key]), 0)
        : parts.reduce((sum, part) => sum + part[key], 0),
    ]));
    return {
      lives: lives.length,
      netDepletedLives: lives.filter(run => run.wealth.firstNonPositive !== undefined).length,
      insolventSettlementLives: lives.filter(run => run.chapters.some(part => part.response!.insolventEpisodes > 0)).length,
      hadSaleOpportunityLives: lives.filter(run => run.chapters.some(part => part.response!.saleOpportunityDays > 0)).length,
      hadIncomeOpportunityLives: lives.filter(run => run.chapters.some(part => part.response!.incomeOpportunityDays > 0)).length,
      endedWithPositiveCashLives: lives.filter(run => run.finalCash > 0).length,
      endingReachedLives: lives.filter(run => run.endingReached).length,
      ...metrics,
    };
  };
  return {
    all: summarize(results),
    byPolicy: Object.fromEntries(RESPONSE_POLICIES.map(policy => [policy, summarize(results.filter(run => run.responsePolicy === policy))])),
    byStrategy: Object.fromEntries(STRATEGY_IDS.map(strategy => [strategy, summarize(results.filter(run => run.strategy === strategy))])),
    byStrategyAndPolicy: Object.fromEntries(STRATEGY_IDS.map(strategy => [
      strategy, Object.fromEntries(RESPONSE_POLICIES.map(policy => [
        policy, summarize(results.filter(run => run.strategy === strategy && run.responsePolicy === policy)),
      ])),
    ])),
  };
}

function writeAudit(directory: string, metadata: Metadata, results: LifeResult[]) {
  mkdirSync(directory, { recursive: true });
  writeFileSync(resolve(directory, 'runs.json'), JSON.stringify(results));
  writeFileSync(resolve(directory, 'summary.json'), JSON.stringify({
    ...metadata, seedPrefix: SEED_PREFIX, simulations: results.length,
    strategies: summarizeBalance(results), responses: summarizeResponses(results),
    method: {
      assignment: 'Seed indices 0, 1, 2 modulo 3 receive sell, income, hold across every strategy and market path.',
      sell: 'At 08:00, cover a cash deficit by selling whole shares from the largest position first, using current prices and chapter order rules.',
      income: 'After ordinary evening activities (22:00 or actual completion), complete an eligible designated driving job, or an eligible shop shift in recovery-mode retirement, if cash is negative.',
      hold: 'Pause discretionary trades while cash is negative. Sell and income do this too, and a sale for living costs also blocks discretionary re-entry for that day.',
      settlement: 'An insolvent settlement is a daily 20:00 record with both negative cash and nonpositive net assets. Legacy rules have no formal insolvency or bankruptcy process.',
      recovery: 'An insolvent settlement episode resolves at the first subsequent ordinary settlement without both conditions. This is separate from engine bankruptcy and reinvestment eligibility.',
      retirement: 'In recovery mode, all routes confirm actual qualifying 20:00 settlements. Retired sell routes reduce expenses when cash is short, income routes work when eligible, and hold routes rest.',
    },
  }, null, 2) + '\n');
}

function mergeAudits(directory: string, shards: string[]) {
  if (!shards.length) throw new Error('Provide shard directories to merge');
  const sets = shards.map(path => ({ path, metadata: readJson<Metadata>(path, 'summary.json') }))
    .sort((a, b) => a.metadata.seedOffset - b.metadata.seedOffset);
  const first = sets[0]!.metadata;
  const results = [];
  let expectedOffset = first.seedOffset;
  for (const { path, metadata } of sets) {
    if (metadata.seedOffset !== expectedOffset || metadata.mode !== first.mode ||
        JSON.stringify(metadata.markets) !== JSON.stringify(first.markets)) {
      throw new Error(`Unpaired seed range or market metadata in ${path}`);
    }
    const lives = readJson<LifeResult[]>(path, 'runs.json');
    if (lives.length !== metadata.decisionSeeds * STRATEGY_IDS.length) throw new Error(`Wrong number of runs in ${path}`);
    for (const [index, life] of lives.entries()) {
      const offset = expectedOffset + Math.floor(index / STRATEGY_IDS.length);
      if (life.decisionSeed !== `${SEED_PREFIX}/${offset}` ||
          life.strategy !== STRATEGY_IDS[index % STRATEGY_IDS.length] ||
          life.responsePolicy !== RESPONSE_POLICIES[offset % RESPONSE_POLICIES.length] ||
          Boolean(life.recovery) !== (metadata.mode === 'recovery')) {
        throw new Error(`Invalid seed, strategy or response policy in ${path}`);
      }
      results.push(life);
    }
    expectedOffset += metadata.decisionSeeds;
  }
  writeAudit(directory, { ...first, decisionSeeds: expectedOffset - first.seedOffset }, results);
}

function main() {
  const [, , command, ...args] = process.argv;
  if (command === 'run') {
    const [count, directory, offset, mode = 'legacy'] = args;
    if (!directory) throw new Error('Provide an output directory');
    if (mode !== 'legacy' && mode !== 'recovery') throw new Error('Provide legacy or recovery as market mode');
    const decisionSeeds = Number(count);
    const seedOffset = Number(offset ?? 0);
    const firstMarket = (mode === 'recovery' ? recoveryLifeMarkets : previousRetirementLifeMarkets)[0]!;
    const { markets, results } = simulateBalance(decisionSeeds, SEED_PREFIX, console.log, { firstMarket, seedOffset, responses: true });
    writeAudit(directory, { seedOffset, decisionSeeds, markets, mode }, results);
  } else if (command === 'merge') {
    const [directory, ...shards] = args;
    if (!directory) throw new Error('Provide an output directory');
    mergeAudits(directory, shards);
  } else if (command === 'compare') {
    const [directory, legacyDirectory, recoveryDirectory] = args;
    if (!directory || !legacyDirectory || !recoveryDirectory) {
      throw new Error('Provide output, legacy and recovery directories');
    }
    compareAudits(directory, legacyDirectory, recoveryDirectory);
  } else {
    throw new Error('Expected run, merge or compare');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
