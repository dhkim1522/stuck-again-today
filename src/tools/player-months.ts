// 검증 도구: 주식을 하지 않는 플레이어와 새싹바이오에 몰빵한 플레이어의 몇 달.
//   npx tsx src/tools/player-months.ts [시작 날짜] [거래일 수]
import { LIFE_CARDS } from '../data/lifeCards.ts';
import { createEventSource } from '../engine/events.ts';
import { buy, chooseCard, maxBuy, newAccount, pendingCards, sync, type GameWorld } from '../engine/player.ts';
import { World } from '../engine/world.ts';

const start = process.argv[2] ?? '2026-11-16';
const days = Number(process.argv[3] ?? 60);
const world: GameWorld = new World({ seed: 'live', events: createEventSource() });
const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`;

// 1) 주식을 안 하는 사람 (고르는 카드는 첫 번째 선택지)
const quiet = newAccount(world, start);
for (let d = quiet.startDay; d < quiet.startDay + days; d++) {
  sync(quiet, world, { day: d, minute: 23 * 60 });
  for (const p of pendingCards(quiet)) chooseCard(quiet, p.key, 0, { day: d, minute: 23 * 60 });
}
console.log(`■ 주식을 안 하는 사람 (${start}부터 거래일 ${days}일)`);
const byMonth = new Map<string, Record<string, number>>();
for (const e of quiet.ledger) {
  const m = world.calendar.dateOf(e.day).slice(0, 7);
  const r = byMonth.get(m) ?? {};
  r[e.kind] = (r[e.kind] ?? 0) + e.amount;
  byMonth.set(m, r);
}
for (const [m, r] of byMonth) {
  console.log(`  ${m}  월급 ${won(r.salary ?? 0)} · 월세 ${won(r.rent ?? 0)} · 생활비 ${won(r.living ?? 0)} · 생활 카드 ${won(r.card ?? 0)}`);
}
console.log(`  남은 현금 ${won(quiet.cash)} (시작 5,000,000원)`);
console.log(`  생활 카드 ${quiet.cards.length}장:`);
for (const c of quiet.cards) {
  const card = LIFE_CARDS.find((x) => x.id === c.card)!;
  const money = card.choices ? `${card.choices[c.choice ?? 0]!.label}` : won(card.cash!);
  console.log(`    ${world.calendar.dateOf(c.day)} ${String(Math.floor(c.minute / 60)).padStart(2, '0')}:${String(c.minute % 60).padStart(2, '0')}  ${card.title} (${money})`);
}

// 2) 첫날 새싹바이오에 몰빵하고 들고 있는 사람
const yolo = newAccount(world, start);
const t0 = { day: yolo.startDay, minute: 9 * 60 + 30 };
buy(yolo, world, t0, 'saessak-bio', maxBuy(yolo, world, t0, 'saessak-bio'));
for (let d = yolo.startDay; d < yolo.startDay + 20; d++) {
  sync(yolo, world, { day: d, minute: 23 * 60 });
  for (const p of pendingCards(yolo)) chooseCard(yolo, p.key, 0, { day: d, minute: 23 * 60 });
}
console.log(`\n■ 첫날 새싹바이오에 몰빵한 사람의 20일 결산`);
for (const r of yolo.days) {
  console.log(`  ${r.date}  ${(r.pnlRate * 100).toFixed(1).padStart(6)}%  총 ${won(r.total).padStart(12)}  "${r.line}"`);
}
