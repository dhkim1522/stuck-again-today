// 측정 도구: 새 판(life-v3) 한 인생을 여러 시드로 돌려, 나이마다 뽑을 생활 카드가 모자라는지 본다(1회차 재주행 가4, #50).
//   npx tsx src/tools/life-card-supply.ts [시드 수, 기본 8]
//   나눠 돌리기(한 번에 1분 안): --seeds 0-2 [--retire] --save <폴더>, 다 모은 뒤 --report <폴더>
//   --retire: 55세에 희망퇴직을 신청해 4월 30일에 나가는 판(67세는 돌리지 않는다)
//   --jobless45: 45세 첫날부터 그만두기를 눌러 그 나이를 무직으로 지내는 판(45세만 센다. 13-midlife-cards 남은 문제 1)
// 카드 묶음(5거래일)마다 많아야 한 장을 뽑고, 남은 카드와 기간을 견주어 쉬기도 한다(#50). 그날만의 카드(명절·연말·환급)가 아니면
// 한 나이에 한 번이고 안 나온 카드를 먼저 뽑는다.
// 세는 것:
// - 후보: 그 나이 범위에 든 카드 수(조건을 빼고 센 상한)
// - 묶음: 그 나이의 카드 묶음 수. 뜬 카드: 이야기 카드에 자리를 내주지 않고 실제로 뜬 생활 카드(첫날 저녁·첫 주 이야기는 뺀다)
// - 다시: 앞선 나이에 이미 본 카드가 다시 뜬 수. 빈 날: 오전 9시에 뽑을 수 있는 카드가 하나도 없던 거래일
// - 가장 적은 날: 오전 9시 기준 그날 뽑을 수 있는 카드 수의 최솟값
// - 달별: 그 달에 뜬 생활 카드 수(시드 평균). 가장 긴 공백: 생활 카드가 하나도 뜨지 않은 가장 긴 연속 거래일
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { chapterLifeBlock } from '../engine/chapterEvents.ts';
import { chapterDeadline } from '../engine/chapterLife.ts';
import { applyEmploymentAction, isEmployed, noteRetireOfferApplication } from '../engine/employment.ts';
import { newStoryCandidates, newStoryPool } from '../engine/account/lifeCardsV3Draw.ts';
import { Rng } from '../engine/rng.ts';
import { runLifeCards } from './lifeCardRun.ts';

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args[i + 1];
};
const retire = args.includes('--retire');
const jobless45 = args.includes('--jobless45');
const saveDir = flag('--save');
const reportDir = flag('--report');
const count = Number(args.find(arg => /^\d+$/.test(arg)) ?? 8);
const seedOf = (i: number) =>
  Array.from({ length: 4 }, (_, k) => Rng.of('life-card-supply', i, k).int(0, 2 ** 30).toString(16).padStart(8, '0')).join('');
const [from, to] = (flag('--seeds') ?? `0-${count - 1}`).split('-').map(Number) as [number, number];
const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

interface Row {
  key: string; pool: number; blocks: number; shown: number; repeats: number; emptyDays: number; minEligible: number;
  days: number; longestGap: number; month: Record<string, number>; monthDays: Record<string, number>;
}

function measure(index: number): Row[] {
  const seed = seedOf(index);
  const pool = new Map(newStoryPool().map(entry => [entry.card.id, entry]));
  const eligible = new Map<number, number[]>();
  const run = runLifeCards(seededLifeMarketsV3(seed), seed, {
    ages: retire ? 4 : jobless45 ? 3 : undefined,
    forkYes: 0.5,
    dating: before => Rng.of('life-card-supply-dating', seed, before.lifeEventAge!).next() < 0.5,
    beforeDay: (a, world, day, age) => {
      if (retire && age === 55 && day === a.startDay) noteRetireOfferApplication(a, { day, minute: 9 * 60 });
      // 게임의 그만두기와 같은 길로 낸다. 받아 주는 첫 시각에 내고, 그만둔 뒤에는 다시 내지 않는다
      if (jobless45 && age === 45 && isEmployed(a) && !a.employment?.pending) {
        applyEmploymentAction(a, world, { day, minute: 9 * 60 }, chapterDeadline(world.calendar, a.startDay), { kind: 'resign' });
      }
      const list = eligible.get(age) ?? [];
      list.push(newStoryCandidates(a, world, { day, minute: 9 * 60 }).length);
      eligible.set(age, list);
    },
  });
  return run.filter(r => retire ? r.age === 55 : jobless45 ? r.age === 45 : true).map(r => {
    const log = r.account.lifeCardLog!;
    const shown = log.here.filter(e => pool.has(e.card));
    const blocks = new Set<number>();
    for (let offset = 0; offset < r.days; offset++) blocks.add(chapterLifeBlock(offset, r.days)![0]!);
    const counts = eligible.get(r.age) ?? [];
    const month: Record<string, number> = {};
    const monthDays: Record<string, number> = {};
    const shownDays = new Set(shown.map(e => e.day));
    let gap = 0;
    let longestGap = 0;
    for (let day = r.startDay; day < r.startDay + r.days; day++) {
      const m = r.world.calendar.dateOf(day).slice(5, 7);
      monthDays[m] = (monthDays[m] ?? 0) + 1;
      gap = shownDays.has(day) ? 0 : gap + 1;
      longestGap = Math.max(longestGap, gap);
    }
    for (const e of shown) {
      const m = r.world.calendar.dateOf(e.day).slice(5, 7);
      month[m] = (month[m] ?? 0) + 1;
    }
    return {
      key: retire ? '55 희망퇴직' : jobless45 ? '45 무직' : r.age === 55 ? '55 재직' : r.age === 45 ? '45 재직' : String(r.age),
      pool: newStoryPool().filter(entry => entry.ages.includes(r.age) && entry.card.weight > 0).length,
      blocks: blocks.size,
      shown: shown.length,
      repeats: shown.filter(e => log.seen.includes(e.card)).length,
      emptyDays: counts.filter(n => n === 0).length,
      minEligible: Math.min(...counts),
      days: r.days,
      longestGap,
      month,
      monthDays,
    };
  });
}

function report(perSeed: Row[][], label: string) {
  const rows = new Map<string, Row[]>();
  for (const list of perSeed) for (const row of list) rows.set(row.key, [...rows.get(row.key) ?? [], row]);
  const order = ['29', '35', '45 재직', '45 무직', '55 재직', '55 희망퇴직', '67'];
  const keys = [...rows.keys()].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const range = (values: number[]) => {
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    return lo === hi ? String(lo) : `${lo}~${hi}`;
  };
  const mean = (values: number[]) => (values.reduce((s, v) => s + v, 0) / values.length);
  console.log(label);
  console.log('| 나이 | 후보 | 묶음 | 뜬 카드 | 다시 뜬 카드 | 빈 날 | 가장 적은 날의 후보 | 가장 긴 공백(평균) |');
  console.log('|---|---|---|---|---|---|---|---|');
  for (const key of keys) {
    const list = rows.get(key)!;
    const pick = (k: 'pool' | 'blocks' | 'shown' | 'repeats' | 'emptyDays' | 'minEligible' | 'longestGap') => range(list.map(row => row[k]));
    console.log(`| ${key} | ${pick('pool')} | ${pick('blocks')} | ${pick('shown')} | ${pick('repeats')} | ${pick('emptyDays')} | ${pick('minEligible')} | ${pick('longestGap')} (${mean(list.map(row => row.longestGap)).toFixed(1)}) |`);
  }
  console.log('');
  console.log('달별 뜬 카드(시드 평균, 거래일이 없는 달은 -)');
  console.log(`| 나이 | ${MONTHS.map(m => `${Number(m)}월`).join(' | ')} | 0장인 달 |`);
  console.log(`|---|${MONTHS.map(() => '---').join('|')}|---|`);
  for (const key of keys) {
    const list = rows.get(key)!;
    let zero = 0;
    const cells = MONTHS.map(m => {
      if (!list.some(row => row.monthDays[m])) return '-';
      const v = mean(list.map(row => row.month[m] ?? 0));
      if (v === 0) zero++;
      return v.toFixed(1);
    });
    console.log(`| ${key} | ${cells.join(' | ')} | ${zero} |`);
  }
}

if (reportDir) {
  const files = readdirSync(reportDir).filter(name => name.endsWith('.json')).sort();
  const perSeed = files.map(name => JSON.parse(readFileSync(join(reportDir, name), 'utf8')) as Row[]);
  report(perSeed, `${reportDir}: 파일 ${files.length}개`);
} else {
  const perSeed: Row[][] = [];
  for (let i = from; i <= to; i++) {
    const rows = measure(i);
    perSeed.push(rows);
    if (saveDir) {
      mkdirSync(saveDir, { recursive: true });
      writeFileSync(join(saveDir, `${retire ? 'retire' : jobless45 ? 'jobless45' : 'main'}-${String(i).padStart(2, '0')}.json`), JSON.stringify(rows));
    }
  }
  const mode = retire ? ', 55세 희망퇴직' : jobless45 ? ', 45세 무직' : '';
  if (!saveDir) report(perSeed, `시드 ${perSeed.length}개 (${seedOf(from)} 외)${mode}`);
  else console.log(`저장: ${saveDir} (시드 ${from}~${to}${mode})`);
}
