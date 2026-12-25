// 새 판(life-v3)의 생활 카드가 나이마다 얼마나 새로운지 잰다.
// npx tsx docs/game-2.0/revamp/measure/life-cards.ts [시드 수=5] [판=v3] [--order]
//   --order: 첫 시드의 나이별 카드 순서를 함께 찍는다(이어 읽기용).
// 실행기는 src/tools/lifeCardRun.ts. 거래는 하지 않고, 선택 카드는 25%를 놓치고 나머지를 반반 고른다.
// 갈림길(집·차)은 반을 「예」로 답하고, 29세 첫 판의 사귀는 중 여부는 시드마다 반반으로 둔다.
import { lifeCardById } from '../../../../src/data/lifeCardCatalog.ts';
import { seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../../../../src/data/lifeMarkets.ts';
import { LIFE_CARDS_V3 } from '../../../../src/data/lifeCardsV3.ts';
import { LIFE_AGES } from '../../../../src/engine/chapterLife.ts';
import { Rng } from '../../../../src/engine/rng.ts';
import { runLifeCards, type CardRunAge } from '../../../../src/tools/lifeCardRun.ts';

const args = process.argv.slice(2);
const order = args.includes('--order');
const [countArg, versionArg] = args.filter(a => !a.startsWith('--'));
const count = Number(countArg ?? 5);
const version = (versionArg ?? 'v3') as 'v1' | 'v2' | 'v3';
const markets = { v1: seededLifeMarkets, v2: seededLifeMarketsV2, v3: seededLifeMarketsV3 }[version];
const BLOCK = 5;
const followUps = LIFE_CARDS_V3.filter(c => c.follows?.span === 'chapter');

interface AgeStat { slots: number; distinct: number; firstRatio: number; maxSame: number; maxSameId: string;
  followOpened: number; followShown: number; emptyBlocks: number; blocks: number; newCards: number }
const stats = new Map<number, AgeStat[]>(LIFE_AGES.map(age => [age, []]));

function measure(run: CardRunAge[]) {
  const before = new Set<string>();
  for (const r of run) {
    // 놓친 날 아침에 정해진 카드도 뜬 카드로 센다. 이 나이의 카드만 본다.
    const cards = r.cards.filter(c => c.day >= r.startDay && c.day < r.startDay + r.days);
    const counts = new Map<string, number>();
    for (const c of cards) counts.set(c.card, (counts.get(c.card) ?? 0) + 1);
    let maxSame = 0, maxSameId = '';
    for (const [id, n] of counts) if (n > maxSame) { maxSame = n; maxSameId = id; }
    const first = cards.filter(c => !before.has(c.card)).length;
    // 뒤 카드: 앞 카드를 직접 고른(놓치지 않은) 판에서 창 안에 떴는지
    // 직접 고른 날은 새 판의 카드 기록(lifeCardLog.here)에 있다. 기존 판에는 뒤 카드가 없다.
    let opened = 0, shown = 0;
    for (const f of followUps) {
      if (!f.ages.includes(r.age as never)) continue;
      const front = r.account.lifeCardLog?.here.find(e => e.card === f.follows!.card && e.chosen !== undefined &&
        (f.follows!.choice === undefined || e.choice === f.follows!.choice));
      if (!front) continue;
      // 재직 카드의 뒤 카드는 그 사이 일을 그만두면 뜨지 않는다
      if (f.employedOnly && r.account.employment?.history.some(t => t.age === r.age && t.mode !== 'employed')) continue;
      opened++;
      const at = front.chosen!;
      if (cards.some(c => c.card === f.id && c.day - at >= f.follows!.minDays! && c.day - at <= f.follows!.maxDays!)) shown++;
    }
    const blocks = Math.ceil(r.days / BLOCK);
    let empty = 0;
    for (let b = 0; b < blocks; b++) {
      const from = r.startDay + b * BLOCK;
      if (!cards.some(c => c.day >= from && c.day < from + BLOCK)) empty++;
    }
    stats.get(r.age)!.push({ slots: cards.length, distinct: counts.size, firstRatio: cards.length ? first / cards.length : 0,
      maxSame, maxSameId, followOpened: opened, followShown: shown, emptyBlocks: empty, blocks,
      newCards: cards.filter(c => LIFE_CARDS_V3.some(v => v.id === c.card)).length });
    for (const c of cards) before.add(c.card);
  }
}

function printSequence(run: CardRunAge[]) {
  for (const r of run) {
    console.log(`\n── ${r.age}세 (${r.cards.length}장)`);
    for (const c of r.cards) {
      const card = lifeCardById(c.card)!;
      const pick = c.missed ? '놓침' : c.choice === undefined ? '' : card.choices?.[c.choice]?.label ?? '';
      console.log(`${r.world.calendar.dateOf(c.day)} ${c.card.padEnd(22)} ${card.title}${pick ? ' · ' + pick : ''}`);
    }
  }
}

const started = Date.now();
for (let i = 0; i < count; i++) {
  const seed = Rng.of('life-cards-measure', i).int(0, 2 ** 31).toString(16).padStart(8, '0').repeat(4);
  const dating = Rng.of('life-cards-measure-dating', seed).next() < 0.5;
  const run = runLifeCards(markets(seed), seed, { forkYes: 0.5, dating: () => dating });
  measure(run);
  if (order && i === 0) printSequence(run);
}

const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
const f1 = (x: number) => x.toFixed(1);
const pct = (x: number) => (x * 100).toFixed(0) + '%';
console.log(`\n${version} 시드 ${count}개, ${((Date.now() - started) / 1000).toFixed(0)}초`);
console.log('| 나이 | 카드 칸 | 서로 다른 카드 | 처음 보는 카드 | 같은 카드 최다 | 새 카드 비율 | 뒤 카드가 창 안에 뜸 | 빈 묶음 |');
console.log('|---|---|---|---|---|---|---|---|');
for (const age of LIFE_AGES) {
  const xs = stats.get(age)!;
  const worst = xs.reduce((m, x) => x.maxSame > m.maxSame ? x : m, xs[0]!);
  const opened = xs.reduce((s, x) => s + x.followOpened, 0), shown = xs.reduce((s, x) => s + x.followShown, 0);
  const slots = avg(xs.map(x => x.slots));
  console.log(`| ${age} | ${f1(slots)} | ${f1(avg(xs.map(x => x.distinct)))} | ${pct(avg(xs.map(x => x.firstRatio)))} | ` +
    `${worst.maxSame} (${worst.maxSameId}) | ${pct(avg(xs.map(x => x.newCards / Math.max(1, x.slots))))} | ` +
    `${opened ? `${shown}/${opened}` : '-'} | ${f1(avg(xs.map(x => x.emptyBlocks)))}/${f1(avg(xs.map(x => x.blocks)))} |`);
}
