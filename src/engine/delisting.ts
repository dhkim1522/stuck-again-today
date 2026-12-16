import { DELISTING_RULES } from '../data/delistingRules.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV2, lifeMarketSeriesEvents, SEEDED_LIFE_MARKET_SEED } from '../data/lifeMarkets.ts';
import { COMPARISON_STOCK, SHAREHOLDER_STOCK, shareholderDates } from '../data/shareholderStory.ts';
import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { Calendar } from './calendar.ts';
import { compareTime, type GameTime } from './clock.ts';
import { Rng } from './rng.ts';

interface Delisting {
  warningDay: number;
  decisionDay: number;
  exitDay: number;
  outcome: 'exit' | 'revive' | 'clear';
}

interface ChapterDelisting extends Delisting {
  stock: string;
}

const plannedRuns = new Map<string, Array<ChapterDelisting | undefined>>();

function planRun(runSeed: string) {
  const cached = plannedRuns.get(runSeed);
  if (cached) return cached;
  const rules = DELISTING_RULES;
  const rng = Rng.of(runSeed, 'life-delisting');
  const markets = seededLifeMarketsV2(runSeed);
  const seriesByChapter = markets.map(market => lifeMarketSeriesEvents(market)!);
  const reservations = seriesByChapter.map(series => ({
    protagonists: series.schedule.flatMap(item => item.stock ? [item.stock] : []),
    namedTargets: series.templates.flatMap(template => [template.impact, ...Object.values(template.stages).map(stage => stage.impactOverride)]
      .flatMap(impact => Object.keys(impact?.stocks ?? {}))),
  }));
  const available = markets.map((_, index) => index);
  const counts = rules.exitCounts.map((weight, count) => ({ weight, count }));
  const exitCount = rng.pick(counts, item => item.weight).count;
  const exitChapters = new Set<number>();
  for (let i = 0; i < exitCount; i++) exitChapters.add(available.splice(rng.int(0, available.length - 1), 1)[0]!);

  const retired = new Set<string>();
  const plans = markets.map((market, index): ChapterDelisting | undefined => {
    const chapterRng = Rng.of(market.seed, 'delisting');
    const exit = exitChapters.has(index);
    if (!exit && !chapterRng.chance(rules.reviewChance)) return;
    const outcome = exit ? 'exit' : chapterRng.chance(rules.reviveChance) ? 'revive' : 'clear';
    const series = seriesByChapter[index]!;
    const calendar = new Calendar(market.startDate, [...HOLIDAYS, ...series.closures]);
    const entry = calendar.indexOf(market.entryDate);
    const warningDay = entry + chapterRng.int(...rules.warningOffset);
    const decisionDay = warningDay + chapterRng.int(...rules.reviewDays);
    const exitDay = decisionDay + rules.exitDelay;
    const warningDate = calendar.dateOf(warningDay);
    // 거래가 끊기면 다음 장의 예정 공시도 같은 종목을 대상으로 삼을 수 없다.
    const later = reservations.slice(index + 1);
    const reserved = new Set([
      ...reservations[index]!.protagonists,
      ...(exit ? later.flatMap(r => [...r.protagonists, ...r.namedTargets]) : []),
    ]);
    // 공시·주주 활동이 예정된 종목은 해당 활동이 끝나기 전까지 거래할 수 있어야 한다.
    if (warningDate <= shareholderDates.resultCloses.date) reserved.add(SHAREHOLDER_STOCK);
    if (warningDate <= shareholderDates.comparisonCloses.date) reserved.add(COMPARISON_STOCK);
    const fixedTargets = new Set(reservations[index]!.namedTargets);
    const candidates = STOCKS.filter(s => !retired.has(s.id) && !reserved.has(s.id) && (!s.since || s.since <= warningDate));
    const weight = (s: typeof STOCKS[number]) => outcome === 'exit' ? rules.risk[s.character] : Math.sqrt(rules.risk[s.character]);
    // 다른 예약 기사의 실명 등장 기업도 해당 장에서는 보존한다.
    const first = chapterRng.pick(candidates, weight);
    const stock = (fixedTargets.has(first.id) ? chapterRng.pick(candidates.filter(s => !fixedTargets.has(s.id)), weight) : first).id;
    if (exit) retired.add(stock);
    return { stock, warningDay, decisionDay, exitDay, outcome };
  });
  if (plannedRuns.size >= 16) plannedRuns.delete(plannedRuns.keys().next().value!);
  plannedRuns.set(runSeed, plans);
  return plans;
}

export function isDelistingMarketSeed(seed: string): boolean {
  return seed.startsWith('life-v2:') && SEEDED_LIFE_MARKET_SEED.test(seed);
}

function plansFor(seed: string) {
  if (!seed.startsWith('life-v2:')) return;
  const match = SEEDED_LIFE_MARKET_SEED.exec(seed);
  if (match) return { plans: planRun(match[2]!), chapter: Number(match[3]) - 1 };
}

export function chapterDelisting(seed: string): Readonly<ChapterDelisting> | undefined {
  const run = plansFor(seed);
  return run?.plans[run.chapter];
}

export function delistingFor(seed: string, stockId: string): Readonly<Delisting> | undefined {
  const plan = chapterDelisting(seed);
  if (plan?.stock === stockId) {
    const { warningDay, decisionDay, exitDay, outcome } = plan;
    return { warningDay, decisionDay, exitDay, outcome };
  }
}

export function delistedAt(seed: string, stockId: string): GameTime | undefined {
  const run = plansFor(seed);
  if (!run) return;
  const chapter = run.plans.findIndex(plan => plan?.stock === stockId && plan.outcome === 'exit');
  if (chapter === -1 || chapter > run.chapter) return;
  if (chapter < run.chapter) return { day: 0, minute: TIME.wakeMinute };
  return { day: run.plans[chapter]!.exitDay, minute: TIME.afterClose };
}

export function isDelisted(seed: string, stockId: string, at: GameTime): boolean {
  const exit = delistedAt(seed, stockId);
  return exit !== undefined && compareTime(at, exit) >= 0;
}

/** 확정 공시를 읽을 수 있게 된 시각부터 거래 종료 전까지 마감을 표시한다. */
export function delistingDeadlineFor(seed: string, stockId: string, at: GameTime): GameTime | undefined {
  const plan = chapterDelisting(seed);
  if (plan?.stock !== stockId || plan.outcome !== 'exit') return;
  const disclosure = { day: plan.decisionDay, minute: TIME.preOpen };
  const exit = { day: plan.exitDay, minute: TIME.afterClose };
  if (compareTime(at, disclosure) >= 0 && compareTime(at, exit) < 0) return exit;
}

function stageOn(plan: Readonly<ChapterDelisting>, day: number): keyof typeof DELISTING_RULES.reactions | 'exit' | undefined {
  if (day === plan.warningDay) return 'warning';
  if (day === plan.warningDay + DELISTING_RULES.riskDelay && plan.outcome !== 'clear') return 'risk';
  if (day === plan.decisionDay) return plan.outcome === 'exit' ? 'decision' : plan.outcome;
  if (day === plan.exitDay && plan.outcome === 'exit') return 'exit';
}

export function delistingBulletinOn(plan: Readonly<ChapterDelisting>, day: number) {
  const stage = stageOn(plan, day);
  if (stage) return { stage, minute: stage === 'exit' ? TIME.afterClose : TIME.preOpen };
}

/** 프리장 공시가 있는 종목은 첫 호가를 공시와 함께 연다. */
export function opensWithDelistingBulletin(seed: string, stockId: string, at: GameTime): boolean {
  if (at.minute !== TIME.preOpen) return false;
  const plan = chapterDelisting(seed);
  return plan?.stock === stockId && delistingBulletinOn(plan, at.day)?.minute === at.minute;
}
