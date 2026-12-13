// npx tsx src/tools/life-recovery-market.ts [public|A|A4|B|C|recovery] [output directory]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CHAPTER_VOLATILITY, RECOVERY_STOCK_MOOD_HALF_LIFE } from '../data/chapterVolatility.ts';
import { EVENTS, type EventTemplate } from '../data/events.ts';
import { previousRetirementLifeMarkets, lifeMarketSeriesEvents, recoveryLifeMarkets } from '../data/lifeMarkets.ts';
import { chapterDeadline, LIFE_AGES } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createEventSource } from '../engine/events.ts';
import { World } from '../engine/world.ts';

const variants = {
  public: { stockMoodHalfLife: CHAPTER_VOLATILITY.stockMoodHalfLife, confirmedShockShare: 0 },
  A: { stockMoodHalfLife: 6, confirmedShockShare: 0 },
  A4: { stockMoodHalfLife: 4, confirmedShockShare: 0 },
  B: { stockMoodHalfLife: CHAPTER_VOLATILITY.stockMoodHalfLife, confirmedShockShare: 0.55 },
  C: { stockMoodHalfLife: 6, confirmedShockShare: 0.55 },
  recovery: { stockMoodHalfLife: RECOVERY_STOCK_MOOD_HALF_LIFE, confirmedShockShare: 0 },
};
type Variant = keyof typeof variants;
const variant = (process.argv[2] ?? 'public') as Variant;
if (!Object.hasOwn(variants, variant)) throw new Error('Expected public, A, A4, B, C or recovery');
const destination = resolve(process.argv[3] ?? 'out/life-recovery/market');
const config = variants[variant];

// For B, keep part of the same short-lived shock and reflect the rest in company value.
// A material official outcome is a nonzero value stage, excluding rumors, denials and final cleanups.
// The fraction is expressed in the original event table's units. Caps and decisive reactions still apply.
function persistentOutcome(template: EventTemplate): EventTemplate {
  if (!config.confirmedShockShare) return template;
  return {
    ...template,
    stages: Object.fromEntries(Object.entries(template.stages).map(([id, stage]) => {
      if (!stage.shock || !stage.impact || (stage.tag !== '공식 발표' && stage.tag !== '후속 보도')) return [id, stage];
      return [id, {
        ...stage,
        shock: stage.shock * (1 - config.confirmedShockShare),
        impact: stage.impact + Math.sign(stage.impact) * Math.abs(stage.shock) * config.confirmedShockShare,
      }];
    })),
  };
}

const GROUP_SIZE = 10;
const horizons = [1, 3] as const;
type Horizon = typeof horizons[number];
const makeTotals = () => ({ bottom: 0, all: 0, top: 0, days: 0, bottomWins: 0 });
const overall = { 1: makeTotals(), 3: makeTotals() };
const moves = new Map<string, number[]>();
const means = new Map<string, { total: number; days: number; limits: number; largeMoves: number }>();
function summary(totals: ReturnType<typeof makeTotals>) {
  return {
    days: totals.days,
    bottom: totals.bottom / totals.days,
    all: totals.all / totals.days,
    top: totals.top / totals.days,
    gap: (totals.bottom - totals.top) / totals.days,
    bottomWins: totals.bottomWins / totals.days,
  };
}

const markets = variant === 'recovery' ? recoveryLifeMarkets : previousRetirementLifeMarkets;
const chapters = markets.map((market, index) => {
  const { world: current, entryDay } = openChapterMarket(market);
  const series = lifeMarketSeriesEvents(market)!;
  const world = variant === 'public' || variant === 'recovery' ? current : new World({
    seed: market.seed,
    calendar: current.calendar,
    events: createEventSource([...EVENTS, ...series.templates].map(persistentOutcome), 'barClose', true, series.schedule),
    balance: { ...CHAPTER_VOLATILITY, stockMoodHalfLife: config.stockMoodHalfLife },
  });
  const cutoff = chapterDeadline(world.calendar, entryDay).day;
  const byHorizon = { 1: makeTotals(), 3: makeTotals() };
  const eventDates = new Map<string, { date: string; minute: number; stage: string; moves: Record<string, number> }[]>();
  const selectedTemplates = new Set(series.templates.map(template => template.id));
  const headlineDays = new Set<number>();
  const generalHeadlines = new Set<number>();
  for (let day = entryDay; day <= cutoff; day++) {
    const today = world.day(day);
    for (const item of today.news) {
      if (item.headline && item.date === today.date) generalHeadlines.add(day);
      if (!selectedTemplates.has(item.template)) continue;
      if (item.headline && item.date === today.date) headlineDays.add(day);
      const events = eventDates.get(item.template) ?? [];
      const changes = Object.fromEntries(Object.keys(item.impact?.stocks ?? {}).map(stock => {
        const before = world.price(stock, { day, minute: item.minute - 1 });
        const after = world.price(stock, { day, minute: item.minute });
        return [stock, after / before - 1];
      }));
      events.push({ date: item.date, minute: item.minute, stage: item.stage, moves: changes });
      eventDates.set(item.template, events);
    }
    if (day === entryDay) continue;
    const previous = world.day(day - 1);
    const ranked = world.listedOn(today.date).flatMap(stock => {
      const bar = today.stocks[stock.id]!;
      const last = previous.stocks[stock.id];
      if (!last) return [];
      const change = bar.regularClose / last.regularClose - 1;
      const absChanges = moves.get(stock.character) ?? [];
      absChanges.push(Math.abs(change));
      moves.set(stock.character, absChanges);
      const running = means.get(stock.character) ?? { total: 0, days: 0, limits: 0, largeMoves: 0 };
      running.total += change;
      running.days++;
      running.limits += Number(bar.hitUpper || bar.hitLower);
      running.largeMoves += Number(Math.abs(change) >= 0.2 - 1e-10);
      means.set(stock.character, running);
      return [{ stock: stock.id, change, price: bar.regularClose }];
    }).sort((a, b) => a.change - b.change || a.stock.localeCompare(b.stock));
    if (ranked.length < GROUP_SIZE * 2) continue;
    for (const horizon of horizons) {
      if (day + horizon > cutoff) continue;
      const later = world.day(day + horizon);
      const groupMean = (rows: typeof ranked) => rows.reduce((sum, row) =>
        sum + (later.stocks[row.stock]!.regularClose / row.price - 1), 0) / rows.length;
      const bottom = groupMean(ranked.slice(0, GROUP_SIZE));
      const top = groupMean(ranked.slice(-GROUP_SIZE));
      const all = groupMean(ranked);
      for (const totals of [byHorizon[horizon], overall[horizon]]) {
        totals.days++;
        totals.bottom += bottom;
        totals.all += all;
        totals.top += top;
        totals.bottomWins += Number(bottom > top);
      }
    }
  }
  function gaps(days: Set<number>) {
    let previous = entryDay - 1;
    let longestBeforeLast = 0;
    for (const day of days) {
      longestBeforeLast = Math.max(longestBeforeLast, day - previous - 1);
      previous = day;
    }
    return { longestBeforeLast, afterLast: cutoff - previous };
  }
  return {
    age: LIFE_AGES[index],
    days: cutoff - entryDay + 1, close: world.calendar.dateOf(cutoff),
    reversal: { 1: summary(byHorizon[1]), 3: summary(byHorizon[3]) },
    gap: gaps(headlineDays), generalHeadlineGap: gaps(generalHeadlines),
    events: Object.fromEntries(eventDates),
  };
});
const risk = Object.fromEntries([...moves].map(([character, values]) => {
  const ordered = values.sort((a, b) => a - b);
  const running = means.get(character)!;
  return [character, {
    samples: ordered.length,
    medianAbsoluteMove: (ordered[Math.floor((ordered.length - 1) / 2)]! + ordered[Math.ceil((ordered.length - 1) / 2)]!) / 2,
    meanMove: running.total / running.days,
    limitDays: running.limits,
    movesOfAtLeastTwentyPercent: running.largeMoves,
  }];
}));
const reversal = Object.fromEntries(horizons.map((horizon: Horizon) => [horizon, summary(overall[horizon])]));
if (variant === 'recovery') {
  for (const { age, gap } of chapters) {
    assert.ok(gap.longestBeforeLast <= 125 && gap.afterLast >= 30 && gap.afterLast <= 60, `${age}세 기사 간격`);
  }
}
mkdirSync(destination, { recursive: true });
writeFileSync(join(destination, variant + '.json'), JSON.stringify({ variant, config, reversal, risk, chapters }, null, 2) + '\n');
console.log(variant, JSON.stringify(reversal));
