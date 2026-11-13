// 검증 그래프 페이지를 만든다: out/report.html
//
//   npx tsx src/tools/report.ts [시드1,시드2,...] [거래일 수]

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CHARACTERS } from '../data/characters.ts';
import { SECTORS } from '../data/sectors.ts';
import { SPECIAL_DAYS, WEATHER } from '../data/conditions.ts';
import { simulateReport } from './simulate.ts';

const seeds = (process.argv[2] ?? '가,나,다').split(',');
const days = Number(process.argv[3] ?? 250);

const worlds = seeds.map((s) => {
  const r = simulateReport(s, days);
  console.log(`세계 "${s}": ${r.ms}ms, 재현 ${r.repeatSame ? '같음' : '다름'}`);
  return r;
});

const data = {
  sectors: SECTORS,
  special: Object.fromEntries(SPECIAL_DAYS.map((r) => [r.id, r.name])),
  weatherNames: Object.fromEntries(WEATHER.kinds.map((k) => [k.id, k.name])),
  characters: Object.fromEntries(Object.entries(CHARACTERS).map(([id, c]) => [id, { name: c.name, blurb: c.blurb }])),
  worlds,
};

const template = readFileSync(new URL('./report.html', import.meta.url), 'utf8');
const html = template.replace('/*DATA*/null', JSON.stringify(data));
mkdirSync('out', { recursive: true });
writeFileSync('out/report.html', html);
console.log(`out/report.html (${(html.length / 1024).toFixed(0)}KB)`);
