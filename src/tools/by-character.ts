// 검증 도구: 성격별로 묶어 흔들림·세력 횟수를 요약한다.
//   npx tsx src/tools/by-character.ts [시드] [거래일 수]
import { CHARACTERS, type CharacterId } from '../data/characters.ts';
import { simulateReport, type Stats } from './simulate.ts';

const seed = process.argv[2] ?? '가';
const days = Number(process.argv[3] ?? 250);
const r = simulateReport(seed, days);
const groups = new Map<CharacterId, Stats[]>();
for (const s of r.stocks) {
  const list = groups.get(s.character) ?? [];
  list.push(s.stats);
  groups.set(s.character, list);
}
const pct = (x: number) => `${(x * 100).toFixed(1)}%`.padStart(7);
console.log(`시드 "${seed}" ${days}일`);
console.log('성격'.padEnd(8), '종목수', '하루흔들림', '  최고', '  최저', '세력', '상한', '하한');
for (const [id, list] of groups) {
  const avg = list.reduce((a, x) => a + x.dailySd, 0) / list.length;
  const sum = (f: (x: Stats) => number) => list.reduce((a, x) => a + f(x), 0);
  console.log(
    CHARACTERS[id].name.padEnd(7),
    String(list.length).padStart(4),
    pct(avg).padStart(9),
    pct(Math.max(...list.map((x) => x.max))),
    pct(Math.min(...list.map((x) => x.min))),
    String(sum((x) => x.pumpEpisodes)).padStart(4),
    String(sum((x) => x.upLimit)).padStart(4),
    String(sum((x) => x.downLimit)).padStart(4),
  );
}
