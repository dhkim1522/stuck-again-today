import { seededLifeMarketsV2 } from '../../../../src/data/lifeMarkets.ts';
import { openChapterMarket } from '../../../../src/engine/chapterMarket.ts';
import { chapterDeadline } from '../../../../src/engine/chapterLife.ts';
const s = Number(process.argv[2]); const hex = (s * 2654435761 >>> 0).toString(16).padStart(8, '0').repeat(4);
const body = new Map<string, number>(), tpl = new Map<string, Set<string>>(); let total = 0, days = 0; const perCh: string[] = []; const layer: Record<string, number> = {};
let firstCh = new Set<string>();
seededLifeMarketsV2(hex).forEach((m, c) => {
  const { world, entryDay } = openChapterMarket(m); const last = chapterDeadline(world.calendar, entryDay).day; let n = 0; const here = new Set<string>(); let quiet = 0;
  for (let d = entryDay; d <= last; d++) { days++; const v = world.day(d); let big = 0; for (const x of v.news) { n++; total++; layer[x.layer] = (layer[x.layer] ?? 0) + 1; if (x.layer !== 'company') big++; const names = world.listedOn(v.date).map(z => z.name); let b = x.body; for (const nm of names) b = b.split(nm).join('○'); body.set(b, (body.get(b) ?? 0) + 1); here.add(b); (tpl.get(x.template) ?? tpl.set(x.template, new Set()).get(x.template)!).add(c + x.story); } if (!big) quiet++; }
  const seen = [...here].filter(b => firstCh.has(b)).length; perCh.push(`장${c + 1} 기사 ${n}, 다른 본문 ${here.size}, 앞 장에서 본 본문 ${(seen / here.size * 100).toFixed(0)}%, 시장·업종 기사 없는 날 ${quiet}`); here.forEach(b => firstCh.add(b));
});
console.log('시드', s, '거래일', days, '기사', total, '하루', (total / days).toFixed(1), '다른 본문', body.size, JSON.stringify(layer)); console.log(perCh.join('\n'));
console.log([...body].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([b, n]) => n + '번 ' + b).join('\n'));
