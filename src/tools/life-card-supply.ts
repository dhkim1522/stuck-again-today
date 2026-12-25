// 측정 도구: 새 판(life-v3) 한 인생을 여러 시드로 돌려, 나이마다 뽑을 생활 카드가 모자라는지 본다(1회차 재주행 가4).
//   npx tsx src/tools/life-card-supply.ts [시드 수, 기본 8]
// 카드 묶음(5거래일)마다 한 장을 뽑는다. 그날만의 카드(명절·연말·환급)가 아니면 한 나이에 한 번이고 안 나온 카드를 먼저 뽑는다.
// 세는 것:
// - 후보: 그 나이 범위에 든 카드 수(조건을 빼고 센 상한)
// - 묶음: 그 나이의 카드 묶음 수. 뜬 카드: 이야기 카드에 자리를 내주지 않고 실제로 뜬 생활 카드(첫날 저녁·첫 주 이야기는 뺀다)
// - 다시: 앞선 나이에 이미 본 카드가 다시 뜬 수. 빈 날: 오전 9시에 뽑을 수 있는 카드가 하나도 없던 거래일
// - 가장 적은 날: 오전 9시 기준 그날 뽑을 수 있는 카드 수의 최솟값
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { chapterLifeBlock } from '../engine/chapterEvents.ts';
import { newStoryCandidates, newStoryPool } from '../engine/account/lifeCardsV3Draw.ts';
import { Rng } from '../engine/rng.ts';
import { runLifeCards } from './lifeCardRun.ts';

const count = Number(process.argv[2] ?? 8);
const seeds = Array.from({ length: count }, (_, i) =>
  Array.from({ length: 4 }, (_, k) => Rng.of('life-card-supply', i, k).int(0, 2 ** 30).toString(16).padStart(8, '0')).join(''));
const pool = new Map(newStoryPool().map(entry => [entry.card.id, entry]));

interface Row { pool: number; blocks: number; shown: number; repeats: number; emptyDays: number; minEligible: number; days: number }
const rows = new Map<number, Row[]>();

for (const seed of seeds) {
  const eligible = new Map<number, number[]>();
  const run = runLifeCards(seededLifeMarketsV3(seed), seed, {
    forkYes: 0.5,
    dating: before => Rng.of('life-card-supply-dating', seed, before.lifeEventAge!).next() < 0.5,
    beforeDay: (a, world, day, age) => {
      const list = eligible.get(age) ?? [];
      list.push(newStoryCandidates(a, world, { day, minute: 9 * 60 }).length);
      eligible.set(age, list);
    },
  });
  for (const r of run) {
    const log = r.account.lifeCardLog!;
    const shown = log.here.filter(e => pool.has(e.card));
    const blocks = new Set<number>();
    for (let offset = 0; offset < r.days; offset++) blocks.add(chapterLifeBlock(offset, r.days)![0]!);
    const counts = eligible.get(r.age) ?? [];
    const list = rows.get(r.age) ?? [];
    list.push({
      pool: newStoryPool().filter(entry => entry.ages.includes(r.age) && entry.card.weight > 0).length,
      blocks: blocks.size,
      shown: shown.length,
      repeats: shown.filter(e => log.seen.includes(e.card)).length,
      emptyDays: counts.filter(n => n === 0).length,
      minEligible: Math.min(...counts),
      days: r.days,
    });
    rows.set(r.age, list);
  }
}

const range = (values: number[]) => {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return lo === hi ? String(lo) : `${lo}~${hi}`;
};
console.log(`시드 ${seeds.length}개 (${seeds[0]} 외)`);
console.log('| 나이 | 후보 | 묶음 | 뜬 카드 | 다시 뜬 카드 | 빈 날 | 가장 적은 날의 후보 |');
console.log('|---|---|---|---|---|---|---|');
for (const [age, list] of rows) {
  const pick = (key: keyof Row) => range(list.map(row => row[key]));
  console.log(`| ${age} | ${pick('pool')} | ${pick('blocks')} | ${pick('shown')} | ${pick('repeats')} | ${pick('emptyDays')} | ${pick('minEligible')} |`);
}
