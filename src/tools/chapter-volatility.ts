// 기존판과 새 2.0판의 정규장 등락을 같은 시드에서 비교한다.
// node --import tsx src/tools/chapter-volatility.ts [거래일 수] [시드] [시장 시작일] [플레이 시작일]
import { CHARACTERS, type CharacterId } from '../data/characters.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { chapterMarketVersion } from '../engine/checkpoints.ts';

const days = Number(process.argv[2] ?? 245);
const seed = process.argv[3] ?? FIRST_CHAPTER.seed;
const startDate = process.argv[4] ?? FIRST_CHAPTER.startDate;
const entryDate = process.argv[5] ?? FIRST_CHAPTER.entryDate;
if (!Number.isSafeInteger(days) || days < 5) throw new RangeError('거래일 수는 5 이상의 정수여야 합니다.');

const thresholds: Record<CharacterId, number> = {
  defensive: 0.04, bluechip: 0.06, cyclical: 0.08, growth: 0.10, theme: 0.20, dream: 0.20, penny: 0.12,
};
const percent = (value: number) => Number((value * 100).toFixed(2));
const daysPer = (count: number, period: number) => count ? Number((period / count).toFixed(1)) : '없음';

function report(balanced: boolean) {
  const market = { seed, startDate, entryDate, dataVersion: chapterMarketVersion(seed, startDate, HOLIDAYS, balanced) };
  const { world, entryDay } = openChapterMarket(market, HOLIDAYS);
  const groups = new Map<CharacterId, number[]>();
  const past = new Map<string, { recent: number[]; lastExtreme: number }>();
  const rumors = new Map<string, string>();
  const opening: { rumorDate: string; date: string; time: string; stock: string; stage: string; change: number }[] = [];
  let big = 0;
  let limits = 0;
  let runs = 0;

  for (let day = entryDay; day < entryDay + days; day++) {
    const view = world.day(day);
    for (const stock of world.listedOn(view.date)) {
      const quote = view.stocks[stock.id]!;
      const change = Math.abs(quote.regularClose / quote.base - 1);
      const moves = groups.get(stock.character) ?? [];
      groups.set(stock.character, moves);
      moves.push(change);
      if (change >= 0.2 - 1e-9) big++;
      if (quote.regularClose === quote.upper || quote.regularClose === quote.lower) limits++;

      const memory = past.get(stock.id) ?? { recent: [], lastExtreme: -Infinity };
      const extreme = memory.recent.some(price => quote.regularClose >= price * 2 || quote.regularClose <= price / 2);
      if (extreme) {
        if (day - memory.lastExtreme > 20) runs++;
        memory.lastExtreme = day;
      }
      memory.recent.push(quote.regularClose);
      if (memory.recent.length > 20) memory.recent.shift();
      past.set(stock.id, memory);
    }
    if (day >= entryDay + 5) continue;
    for (const item of view.news) {
      if (!item.stock || item.date !== view.date) continue;
      if (item.tag === '소문') {
        rumors.set(item.story, item.date);
        continue;
      }
      const rumorDate = rumors.get(item.story);
      const quote = view.stocks[item.stock];
      if (!rumorDate || !quote || (item.tag !== '공식 발표' && item.tag !== '해명')) continue;
      const change = quote.regularClose / quote.base - 1;
      if (Math.abs(change) < 0.15 || item.minute > TIME.regularClose) continue;
      const hh = String(Math.floor(item.minute / 60)).padStart(2, '0');
      const mm = String(item.minute % 60).padStart(2, '0');
      opening.push({ rumorDate, date: item.date, time: `${hh}:${mm}`, stock: item.stock, stage: item.stage, change: percent(change) });
    }
  }

  console.log(balanced ? '새 2.0 시장' : '기존 시장', seed, entryDate, days, '거래일');
  console.table([...groups].map(([id, values]) => {
    values.sort((a, b) => a - b);
    const threshold = thresholds[id];
    const daysAtThreshold = values.filter(value => value >= threshold - 1e-9).length;
    return {
      성격: CHARACTERS[id].name,
      '중앙 절대 등락률(%)': percent(values[Math.floor(values.length / 2)]!),
      '큰 등락 하한(%)': percent(threshold),
      '큰 등락 1회당 거래일': daysPer(daysAtThreshold, values.length),
      '20% 이상 종목·거래일': values.filter(value => value >= 0.2 - 1e-9).length,
    };
  }));
  console.log('10일당 20% 이상', (big * 10 / days).toFixed(2), '10일당 상·하한가 마감', (limits * 10 / days).toFixed(2));
  console.log('20거래일 내 두 배·반 토막', runs, '건, 평균 거래일', daysPer(runs, days));
  console.table(opening);
}

report(false);
report(true);
