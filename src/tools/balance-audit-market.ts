// npx tsx src/tools/balance-audit-market.ts [출력 경로]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { CHARACTERS, type CharacterId } from '../data/characters.ts';
import { lifeMarkets, lifeMarketSeriesEvents } from '../data/lifeMarkets.ts';
import { chapterDeadline, LIFE_AGES } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';

const output = resolve(process.argv[2] ?? 'out/balance-audit/market.json');
const THRESHOLD_TOLERANCE = 1e-10;
const GROUP_SIZE = 10;
const characters = Object.keys(CHARACTERS) as CharacterId[];
const movesByCharacter = new Map(characters.map(character => [character, {
  absolute: [] as number[], tenPercent: 0, twentyPercent: 0, upperLimit: 0, lowerLimit: 0,
}]));
const groups = ['bottom', 'all', 'top'] as const;
const blankReversals = () => ({ bottom: { sum: 0, positiveDays: 0 }, all: { sum: 0, positiveDays: 0 }, top: { sum: 0, positiveDays: 0 } });
const reversals = blankReversals();
let reversalDays = 0;
const reversalMeans = (rows: ReturnType<typeof blankReversals>, days: number) => Object.fromEntries(
  groups.map(group => [group, { equalWeightMean: rows[group].sum / days, positiveDays: rows[group].positiveDays }]),
);

const ages = lifeMarkets.map((market, index) => {
  const { world, entryDay } = openChapterMarket(market);
  const cutoff = chapterDeadline(world.calendar, entryDay).day;
  const series = lifeMarketSeriesEvents(market);
  const eventDays = new Map(series?.templates.map(template => [template.id, new Set<number>()]));
  const ageReversals = blankReversals();
  let ageReversalDays = 0;
  let previous: ReturnType<typeof world.day> | undefined;
  for (let day = entryDay; day <= cutoff; day++) {
    const today = world.day(day);
    for (const item of today.news) eventDays.get(item.template)?.add(day);
    if (!previous) {
      previous = today;
      continue;
    }
    const next = day < cutoff ? world.day(day + 1) : undefined;
    const ranked: { id: string; change: number; nextReturn: number }[] = [];
    for (const stock of world.listedOn(today.date)) {
      const { id } = stock;
      const yesterday = previous.stocks[id];
      if (!yesterday) continue;
      const { regularClose, upper, lower } = today.stocks[id]!;
      const change = regularClose / yesterday.regularClose - 1;
      const move = Math.abs(change);
      const counts = movesByCharacter.get(stock.character)!;
      counts.absolute.push(move);
      counts.tenPercent += Number(move >= 0.10 - THRESHOLD_TOLERANCE);
      counts.twentyPercent += Number(move >= 0.20 - THRESHOLD_TOLERANCE);
      counts.upperLimit += Number(regularClose === upper);
      counts.lowerLimit += Number(regularClose === lower);
      if (next?.stocks[id]) ranked.push({ id, change, nextReturn: next.stocks[id]!.regularClose / regularClose - 1 });
    }
    if (next) {
      ranked.sort((a, b) => a.change - b.change || a.id.localeCompare(b.id));
      const selections = { bottom: ranked.slice(0, GROUP_SIZE), all: ranked, top: ranked.slice(-GROUP_SIZE) };
      for (const key of groups) {
        const stocks = selections[key];
        const mean = stocks.reduce((sum, stock) => sum + stock.nextReturn, 0) / stocks.length;
        reversals[key].sum += mean;
        reversals[key].positiveDays += Number(mean > 0);
        ageReversals[key].sum += mean;
        ageReversals[key].positiveDays += Number(mean > 0);
      }
      reversalDays++;
      ageReversalDays++;
    }
    previous = today;
  }
  function headlines(days: ReadonlySet<number>) {
    const sorted = [...days].sort((a, b) => a - b);
    // Fully news-free trading days between occurrences, with the chapter edges included.
    const ends = [entryDay - 1, ...sorted, cutoff + 1];
    return { dates: sorted.map(day => world.calendar.dateOf(day)),
      maxEmptyTradingDays: Math.max(...ends.slice(1).map((day, i) => day - ends[i]! - 1)) };
  }
  const news = [...eventDays].map(([template, days]) => ({ template, ...headlines(days) }));
  const allNews = headlines(new Set([...eventDays.values()].flatMap(days => [...days])));
  return { age: LIFE_AGES[index]!, entryDate: market.entryDate, cutoffDate: world.calendar.dateOf(cutoff),
    days: cutoff - entryDay + 1, dataVersion: market.dataVersion, news, allNews,
    reversalDays: ageReversalDays, nextDay: reversalMeans(ageReversals, ageReversalDays) };
});

const byCharacter = Object.fromEntries([...movesByCharacter].map(([id, { absolute, ...counts }]) => {
  absolute.sort((a, b) => a - b);
  const middle = (absolute.length - 1) / 2;
  const absoluteMedian = (absolute[Math.floor(middle)]! + absolute[Math.ceil(middle)]!) / 2;
  return [id, { samples: absolute.length, absoluteMedian, ...counts }];
}));
const nextDay = reversalMeans(reversals, reversalDays);
const report = { samples: Object.values(byCharacter).reduce((sum, row) => sum + row.samples, 0), byCharacter,
  reversalDays, nextDay, ages };
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ samples: report.samples, byCharacter, reversalDays, nextDay }, null, 2));
console.log(output);
