// 새 판 시장에서 전략별 장 손익 분포를 같은 시드로 잰다.
//   npx tsx docs/game-2.0/revamp/measure/market-strategies.ts run v2 0 6 > a.json   (판 0~5, 판마다 다섯 장)
//   npx tsx docs/game-2.0/revamp/measure/market-strategies.ts summary a.json b.json c.json
// v3 후보는 `run v3:<후보>`로 고른다. 후보 이름은 src/data/lifeV3/rules.ts의 LIFE_V3_CANDIDATES.
// 장마다 500만 원 현금으로 시작하고 생활비·카드 없이 그 장의 마지막 거래일 19:00 평가액을 잰다.
import { readFileSync } from 'node:fs';
import { seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../../../../src/data/lifeMarkets.ts';
import { buildLifeV3Events, LIFE_V3_CANDIDATES } from '../../../../src/data/lifeV3/rules.ts';
import { MONEY } from '../../../../src/data/money.ts';
import { chapterDeadline } from '../../../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../../../src/engine/chapterMarket.ts';
import type { ChapterMarket } from '../../../../src/engine/chapterProgress.ts';
import { buy, CHAPTER_TRADE_RULES, newAccount, portfolio, sell, sync } from '../../../../src/engine/player.ts';
import { Rng } from '../../../../src/engine/rng.ts';
import { chapterDayNews } from '../../../../src/engine/shareholderStory.ts';
import { fingerprintRunSeed } from '../../../../src/tools/market-fingerprint.ts';
import { dayQuotes, startStrategy, TRADE_MINUTES, tradeStrategy, type Strategy } from '../../../../src/tools/balance-audit-strategies.ts';

const RUMOR_DELAYS = { rumor5: 5, rumor30: 30, rumor60: 60 } as const;
const ROUTINES = ['chase', 'contrarian', 'diversified'] as const satisfies readonly Strategy[];
export const MEASURED = [...Object.keys(RUMOR_DELAYS), ...ROUTINES, 'cash'] as const;
const LABELS: Record<string, string> = {
  rumor5: '소문 5분 뒤', rumor30: '소문 추종(30분 뒤)', rumor60: '소문 1시간 뒤',
  chase: '상승 추격', contrarian: '하락 매수', diversified: '업종 분산', cash: '현금',
};
const SELL_MINUTE = 19 * 60;

function generator(version: string): { markets: (seed: string) => ChapterMarket[]; templates?: ReturnType<typeof buildLifeV3Events> } {
  if (version === 'v1') return { markets: seededLifeMarkets };
  if (version === 'v2') return { markets: seededLifeMarketsV2 };
  const [, candidate] = version.split(':');
  if (!candidate) return { markets: seededLifeMarketsV3 };
  const rules = LIFE_V3_CANDIDATES[candidate];
  if (!rules) throw new Error('Unknown candidate ' + candidate);
  return { markets: seededLifeMarketsV3, templates: buildLifeV3Events(rules) };
}

function measureChapter(market: ChapterMarket, runIndex: number, templates?: ReturnType<typeof buildLifeV3Events>) {
  const { world, entryDay } = openChapterMarket(market, undefined, undefined, templates);
  const last = chapterDeadline(world.calendar, entryDay).day;
  const result: Record<string, number> = { cash: 0 };
  const trades: Record<string, number[]> = {};

  for (const [name, delay] of Object.entries(RUMOR_DELAYS)) {
    const account = newAccount(world, market.entryDate);
    account.cash = account.base = MONEY.startCash;
    const returns: number[] = [];
    for (let d = entryDay; d <= last; d++) {
      const view = world.day(d);
      const first = view.news.filter(n => n.date === view.date && n.tag === '소문' && n.stock && n.minute >= 540 && n.minute <= 900)
        .sort((a, b) => a.minute - b.minute)[0];
      if (!first) continue;
      const at = { day: d, minute: first.minute + delay };
      sync(account, world, at);
      const before = portfolio(account, world, at).total;
      const price = world.price(first.stock!, at);
      const qty = Math.floor(Math.max(0, account.cash) * 0.95 / price);
      if (qty > 0) buy(account, world, at, first.stock!, qty, 'cash', CHAPTER_TRADE_RULES);
      const close = { day: d, minute: SELL_MINUTE };
      sync(account, world, close);
      for (const [id, holding] of Object.entries(account.holdings)) sell(account, world, close, id, holding.qty, CHAPTER_TRADE_RULES);
      returns.push(portfolio(account, world, close).total / before - 1);
    }
    const end = { day: last, minute: SELL_MINUTE };
    sync(account, world, end);
    result[name] = portfolio(account, world, end).total / MONEY.startCash - 1;
    trades[name] = returns;
  }

  for (const strategy of ROUTINES) {
    const decisionSeed = `measure-${runIndex}`;
    const account = newAccount(world, market.entryDate);
    account.cash = account.base = MONEY.startCash;
    const state = startStrategy(strategy, Rng.of(decisionSeed, strategy, market.seed, 'allocation'), world.listedOn(market.entryDate), entryDay);
    for (let d = entryDay; d <= last; d++) {
      if (d < state.nextTrade) continue;
      const rng = Rng.of(decisionSeed, strategy, market.seed, 'trade', d);
      const minute = TRADE_MINUTES[rng.int(0, TRADE_MINUTES.length - 1)]!;
      const at = { day: d, minute };
      sync(account, world, at);
      const stocks = world.listedOn(world.calendar.dateOf(d));
      tradeStrategy(strategy, state, rng, account, world, at, stocks, dayQuotes(world, stocks, chapterDayNews(world, d), d)(minute));
    }
    const end = { day: last, minute: SELL_MINUTE };
    sync(account, world, end);
    result[strategy] = portfolio(account, world, end).total / MONEY.startCash - 1;
  }
  return { result, trades };
}

function run(version: string, from: number, to: number) {
  const { markets, templates } = generator(version);
  const chapters = [];
  for (let i = from; i < to; i++) {
    for (const [chapter, market] of markets(fingerprintRunSeed(i)).entries()) {
      chapters.push({ run: i, chapter: chapter + 1, ...measureChapter(market, i, templates) });
    }
  }
  console.log(JSON.stringify({ version, from, to, chapters }));
}

const pct = (x: number) => (x >= 0 ? '+' : '') + Math.round(x * 100) + '%';
const quantile = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]!;

function summary(files: string[]) {
  const all = files.map(f => JSON.parse(readFileSync(f, 'utf8')));
  const chapters = all.flatMap(a => a.chapters) as ReturnType<typeof measureChapter>[];
  console.log(`${all[0].version} · ${chapters.length}장`);
  console.log('| 전략 | 손실 장 | 하위 5% | 하위 25% | 중앙 | 상위 25% | 상위 5% | 최고 |');
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const name of MEASURED) {
    const values = chapters.map(c => c.result[name]!).sort((a, b) => a - b);
    const losses = values.filter(v => v < 0).length;
    console.log(`| ${LABELS[name]} | ${losses}/${values.length} | ${pct(quantile(values, 0.05))} | ${pct(quantile(values, 0.25))} | ` +
      `${pct(quantile(values, 0.5))} | ${pct(quantile(values, 0.75))} | ${pct(quantile(values, 0.95))} | ${pct(values.at(-1)!)} |`);
  }
  for (const name of Object.keys(RUMOR_DELAYS)) {
    const trades = chapters.flatMap(c => c.trades[name] ?? []).sort((a, b) => a - b);
    const lost = trades.filter(t => t < 0).length;
    console.log(`${LABELS[name]} 하루 매매 ${trades.length}번: 손실 ${Math.round(lost / trades.length * 100)}%, ` +
      `중앙 ${(quantile(trades, 0.5) * 100).toFixed(1)}%, 하위 5% ${(quantile(trades, 0.05) * 100).toFixed(1)}%, ` +
      `상위 5% ${(quantile(trades, 0.95) * 100).toFixed(1)}%, 최악 ${(trades[0]! * 100).toFixed(1)}%, 최고 ${(trades.at(-1)! * 100).toFixed(1)}%`);
  }
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'run') run(args[0] ?? 'v2', Number(args[1] ?? 0), Number(args[2] ?? 1));
else if (mode === 'summary') summary(args);
