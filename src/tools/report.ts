// 검증 그래프 페이지를 만든다: out/report.html
//
//   npx tsx src/tools/report.ts [시드1,시드2,...] [거래일 수]

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { simulateReport } from './simulate.ts';

const seeds = (process.argv[2] ?? '가,나,다').split(',');
const days = Number(process.argv[3] ?? 250);

const results = seeds.map((s) => {
  const r = simulateReport(s, days);
  console.log(`세계 "${s}": ${r.ms}ms, 재현 ${r.repeatSame ? '같음' : '다름'}`);
  return r;
});

const template = readFileSync(new URL('./report.html', import.meta.url), 'utf8');
const html = template.replace('/*DATA*/null', JSON.stringify(results));
mkdirSync('out', { recursive: true });
writeFileSync('out/report.html', html);
console.log(`out/report.html (${(html.length / 1024).toFixed(0)}KB)`);
