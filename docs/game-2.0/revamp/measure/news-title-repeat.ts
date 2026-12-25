// life-v3 한 장 전체에서 같은 제목이 28거래일 안에 다른 이야기로 다시 나오는 비율을 잰다. 20초쯤 걸린다.
// npx tsx docs/game-2.0/revamp/measure/news-title-repeat.ts <시드들 예: 1,2,3> [단계 줄 수]
// 제목의 종목 이름은 {stock}으로 바꿔 센다. 「창 안 최다」는 28거래일 안에 한 제목이 나온 최다 횟수다.
import { seededLifeMarketsV3 } from '../../../../src/data/lifeMarkets.ts';
import { openChapterMarket } from '../../../../src/engine/chapterMarket.ts';
import { chapterDeadline } from '../../../../src/engine/chapterLife.ts';
import { fingerprintRunSeed } from '../../../../src/tools/market-fingerprint.ts';

const GAP = 28;
const AGES = [29, 35, 45, 55, 67];
const seeds = (process.argv[2] ?? '1,2,3').split(',').map(Number);
const top = Number(process.argv[3] ?? 20);
/** 날짜순 목록에서 GAP거래일 창 하나에 가장 많이 든 수 */
const most = (days: number[]) => days.reduce((best, from, i) => {
  let j = i; while (j < days.length && days[j]! - from < GAP) j++;
  return Math.max(best, j - i);
}, 0);

let news = 0, repeats = 0, worst = 0, worstAt = '';
const perAge = AGES.map(() => ({ news: 0, repeats: 0, window: 0, title: '' }));
const stages = new Map<string, { news: number; repeats: number }>();
const spread = new Map<number, number>();
for (const seed of seeds) seededLifeMarketsV3(fingerprintRunSeed(seed)).forEach((market, chapter) => {
  const { world, entryDay } = openChapterMarket(market);
  const last = chapterDeadline(world.calendar, entryDay).day;
  const seen = new Map<string, { day: number; story: string }>();
  const titleDays = new Map<string, number[]>();
  const age = perAge[chapter]!;
  // 장이 열리기 전 기사도 「앞에 나온 제목」에 넣는다(세는 것은 장 첫날부터).
  for (let d = 0; d <= last; d++) {
    const day = world.day(d);
    const names = world.listedOn(day.date).map(stock => stock.name).sort((a, b) => b.length - a.length);
    for (const item of day.news) {
      const title = names.reduce((text, name) => text.split(name).join('{stock}'), item.title);
      const before = seen.get(title);
      const repeated = !!before && before.story !== item.story && d - before.day < GAP;
      seen.set(title, { day: d, story: item.story });
      if (d < entryDay) continue;
      const key = `${item.template}:${item.stage}`;
      const stage = stages.get(key) ?? { news: 0, repeats: 0 }; stages.set(key, stage);
      news++; age.news++; stage.news++;
      if (repeated) { repeats++; age.repeats++; stage.repeats++; }
      titleDays.set(title, [...(titleDays.get(title) ?? []), d]);
    }
  }
  for (const [title, days] of titleDays) {
    const n = most(days);
    spread.set(n, (spread.get(n) ?? 0) + 1);
    if (n > age.window) { age.window = n; age.title = title; }
    if (n > worst) { worst = n; worstAt = `시드 ${seed} ${AGES[chapter]}세 ${title}`; }
  }
});
const pct = (a: number, b: number) => (a / b * 100).toFixed(1) + '%';
console.log(`시드 ${seeds.join(',')} 기사 ${news} 제목 반복 ${repeats} (${pct(repeats, news)}) 창 안 최다 ${worst}번: ${worstAt}`);
console.log('창 안 최다 분포(제목 수) ' + [...spread].sort((a, b) => b[0] - a[0]).slice(0, 5).map(([n, titles]) => `${n}번 ${titles}`).join(', '));
console.log(perAge.map((a, i) => `${AGES[i]}세 ${a.repeats}/${a.news} ${pct(a.repeats, a.news)} 창 안 최다 ${a.window}번 ${a.title}`).join('\n'));
console.log([...stages].sort((a, b) => b[1].repeats - a[1].repeats).slice(0, top)
  .map(([key, s]) => `${String(s.repeats).padStart(5)} / ${String(s.news).padStart(5)}  ${key}`).join('\n'));
