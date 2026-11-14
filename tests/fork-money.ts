// 갈림길 돈 계산 검수 (엔진만, 브라우저 없이): npx tsx tests/fork-money.ts
// 기획서 6장: 이사하면 이사비 150만 원이 한 번 나가고 월세 65만 → 85만. "아직"이면 30일 뒤 다시. 꿈이었다면 처음으로.
import { MILESTONES } from '../src/data/milestones.ts';
import { createEventSource } from '../src/engine/events.ts';
import { chooseFork, dreamReset, livingCosts, newAccount, pendingFork, sync } from '../src/engine/player.ts';
import { World } from '../src/engine/world.ts';

const world = new World({ seed: 'live', events: createEventSource() }) as never as Parameters<typeof sync>[1];
let bad = 0;
const check = (ok: boolean, what: string, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`);
};

const rents = (a: ReturnType<typeof newAccount>) => a.ledger.filter((e) => e.kind === 'rent').map((e) => ({ day: e.day, amount: e.amount }));

// 1) 이사한 사람과 안 한 사람의 달 월세
for (const choice of ['yes', 'no'] as const) {
  const a = newAccount(world, '2026-11-16');
  const d0 = a.startDay;
  a.cash += 20_000_000;
  sync(a, world, { day: d0 + 1, minute: 8 * 60 });
  const f = pendingFork(a);
  check(f?.id === 'move-tworoom', `[${choice}] 천만 원 넘은 다음 날 아침에 갈림길이 뜬다`);
  const before = a.cash;
  chooseFork(a, world, 'move-tworoom', choice, { day: d0 + 1, minute: 8 * 60 });
  check(a.cash === before + (choice === 'yes' ? -1_500_000 : 0), `[${choice}] 이사비`, `${a.cash - before}`);
  sync(a, world, { day: d0 + 90, minute: 8 * 60 });
  const r = rents(a).filter((x) => x.day > d0 + 1);
  const want = choice === 'yes' ? -850_000 : -650_000;
  check(r.length > 0 && r.every((x) => x.amount === want), `[${choice}] 갈림길 뒤의 월세가 ${-want}원`, JSON.stringify(r));
  const living = a.ledger.filter((e) => e.kind === 'living' && e.day > d0 + 1);
  check(living.length > 0 && living.every((x) => x.amount % 25_000 === 0), `[${choice}] 생활비는 하루 25,000원 단위 그대로(며칠치를 묶어 한 번에 빠짐)`);
  if (choice === 'no') {
    check(pendingFork(a)?.id === 'move-tworoom', '"아직" 뒤 약 한 달 지나 다시 묻는다');
  }
}

// 2) 이사비가 모자라면 마이너스 통장
{
  const a = newAccount(world, '2026-11-16');
  a.cash += 5_100_000; // 아침 생활비를 빼고도 천만 원을 넘기는 값
  sync(a, world, { day: a.startDay + 1, minute: 8 * 60 });
  check(pendingFork(a)?.id === 'move-tworoom', '천만 원을 갓 넘기면 갈림길');
  a.cash = 500_000; // 카드가 뜬 뒤 현금이 줄었다고 치고
  chooseFork(a, world, 'move-tworoom', 'yes', { day: a.startDay + 1, minute: 8 * 60 });
  check(a.cash === 500_000 - 1_500_000, '현금이 모자라면 마이너스 통장으로', `${a.cash}`);
}

// 3) 꿈이었다 리셋
{
  const a = newAccount(world, '2026-11-16');
  a.cash += 20_000_000;
  sync(a, world, { day: a.startDay + 1, minute: 8 * 60 });
  chooseFork(a, world, 'move-tworoom', 'yes', { day: a.startDay + 1, minute: 8 * 60 });
  dreamReset(a, world, { day: a.startDay + 2, minute: 9 * 60 });
  check(livingCosts(a).rent === 650_000, '리셋하면 월세가 원룸(65만)으로');
  check(a.cash === 5_000_000, '리셋하면 현금 500만', `${a.cash}`);
}

// 4) 켠 갈림길과 꺼 둔 갈림길
console.log('\n켜진 갈림길:', MILESTONES.filter((m) => m.on).map((m) => `${m.name}(${m.id})`).join(', '), '/ 꺼진 것:', MILESTONES.filter((m) => !m.on).map((m) => m.id).join(', '));
console.log(`\n실패 ${bad}건`);
process.exit(bad ? 1 : 0);
