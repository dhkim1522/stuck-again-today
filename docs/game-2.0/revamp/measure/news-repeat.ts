// 한 인생(다섯 장)의 기사 본문 반복을 잰다. npx tsx docs/game-2.0/revamp/measure/news-repeat.ts <시드 번호> [v2|v3]
// 본문의 종목 이름은 ○로 바꿔 센다. 「처음 보는 본문」은 그 장의 기사 가운데 본문이 앞 장들에 나온 적 없는 기사의 건수 비율이다.
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../../../../src/data/lifeMarkets.ts';
import { openChapterMarket } from '../../../../src/engine/chapterMarket.ts';
import { chapterDeadline } from '../../../../src/engine/chapterLife.ts';
const s = Number(process.argv[2]); const version = process.argv[3] ?? 'v3';
const hex = (s * 2654435761 >>> 0).toString(16).padStart(8, '0').repeat(4);
const markets = version === 'v2' ? seededLifeMarketsV2(hex) : seededLifeMarketsV3(hex);
const body = new Map<string, number>(); let total = 0, days = 0; const perCh: string[] = []; const layer: Record<string, number> = {};
const before = new Set<string>();
markets.forEach((m, c) => {
  const { world, entryDay } = openChapterMarket(m); const last = chapterDeadline(world.calendar, entryDay).day;
  let n = 0, fresh = 0, quiet = 0; const here = new Map<string, number>();
  for (let d = entryDay; d <= last; d++) {
    days++; const v = world.day(d); let big = 0; const names = world.listedOn(v.date).map(z => z.name);
    for (const x of v.news) {
      n++; total++; layer[x.layer] = (layer[x.layer] ?? 0) + 1; if (x.layer !== 'company') big++;
      let b = x.body; for (const nm of names) b = b.split(nm).join('○');
      body.set(b, (body.get(b) ?? 0) + 1); here.set(b, (here.get(b) ?? 0) + 1); if (!before.has(b)) fresh++;
    }
    if (!big) quiet++;
  }
  const top = Math.max(...here.values());
  perCh.push(`장${c + 1} 기사 ${n}, 다른 본문 ${here.size}, 처음 보는 본문의 기사 ${(fresh / n * 100).toFixed(0)}%, 장 안 최다 ${top}번, 시장·업종 기사 없는 날 ${quiet}`);
  here.forEach((_, b) => before.add(b));
});
console.log('시드', s, version, '거래일', days, '기사', total, '하루', (total / days).toFixed(1), '다른 본문', body.size, JSON.stringify(layer)); console.log(perCh.join('\n'));
console.log([...body].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([b, n]) => n + '번 ' + b).join('\n'));
