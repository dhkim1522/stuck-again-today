// 검증 도구: 매일 사고파는 열심인 플레이어의 브라우저 저장이 1년, 3년 뒤 얼마나 커지나.
//   npx tsx src/tools/save-size.ts [시작 날짜] [년 수]
// 거래일마다 09:30·14:00에 몇 종목을 사고팔아 5~10종목을 들고, 생활 카드도 고른다(고르는 카드는 번갈아).
// 계좌(saveAccount)와 저장 전체(이름·시계·본 소식 300개 포함)의 글자 수, 칸별 크기를 보여 준다.
import { createEventSource } from '../engine/events.ts';
import { buy, chooseCard, pendingCards, newAccount, saveAccount, sell, sync, type Account, type GameWorld } from '../engine/player.ts';
import { Rng } from '../engine/rng.ts';
import { World } from '../engine/world.ts';

const start = process.argv[2] ?? '2026-11-16';
const years = Number(process.argv[3] ?? 3);
const TRADING_DAYS_PER_YEAR = 250;
const world: GameWorld = new World({ seed: 'live', events: createEventSource() });
const a = newAccount(world, start);
const rng = Rng.of('save-size', start);

const kb = (n: number) => `${(n / 1024).toFixed(1)}KB`.padStart(9);
const size = (v: unknown) => JSON.stringify(v).length;

/** 게임 화면이 저장하는 모양 그대로 (game.ts의 Save) */
function wholeSave(acc: Account): string {
  const seen = Array.from({ length: 300 }, (_, i) => `news:${world.calendar.dateOf(acc.startDay + i)}:${i}`);
  const at = acc.at;
  return JSON.stringify({ v: 1, name: '김대리', clock: { game: at, real: Date.now(), speed: 1 }, account: acc, seen, lastSeen: { at, total: acc.base } });
}

function report(label: string): void {
  const total = saveAccount(a).length;
  const parts = { ledger: size(a.ledger), days: size(a.days), cards: size(a.cards), recentLines: size(a.recentLines) };
  const other = total - Object.values(parts).reduce((s, n) => s + n, 0);
  console.log(`■ ${label} (${world.calendar.dateOf(a.at.day)})`);
  console.log(`  계좌 ${kb(total)}   저장 전체 ${kb(wholeSave(a).length)}`);
  console.log(`  ledger ${kb(parts.ledger)} (${a.ledger.length}줄)  days ${kb(parts.days)} (${a.days.length}일)  cards ${kb(parts.cards)} (${a.cards.length}장)  recentLines ${kb(parts.recentLines)}  나머지 ${kb(other)}`);
}

/** 그 시각에 사고판다: 들고 있는 것 일부를 팔고, 몇 종목을 산다. 들고 있는 종목은 5~10개 */
function trade(day: number, minute: number): void {
  const t = { day, minute };
  sync(a, world, t);
  const held = Object.keys(a.holdings);
  const sells = held.length > 10 ? held.length - 8 : held.length > 5 ? 1 + Math.floor(rng.next() * 2) : 0;
  for (let i = 0; i < sells; i++) {
    const stock = rng.pick(Object.keys(a.holdings));
    const h = a.holdings[stock]!;
    sell(a, world, t, stock, rng.next() < 0.5 ? h.qty : Math.max(1, Math.floor(h.qty / 2)));
  }
  const listed = world.listedOn(world.calendar.dateOf(day));
  const buys = Object.keys(a.holdings).length < 5 ? 3 : 1 + Math.floor(rng.next() * 2);
  for (let i = 0; i < buys; i++) {
    const stock = rng.pick(listed).id;
    const qty = Math.floor((a.cash * 0.15) / world.price(stock, t));
    if (qty > 0) buy(a, world, t, stock, qty);
  }
}

const t0 = Date.now();
for (let y = 1; y <= years; y++) {
  for (let d = a.startDay + (y - 1) * TRADING_DAYS_PER_YEAR; d < a.startDay + y * TRADING_DAYS_PER_YEAR; d++) {
    trade(d, 9 * 60 + 30);
    trade(d, 14 * 60);
    const night = { day: d, minute: 23 * 60 };
    sync(a, world, night);
    for (const p of pendingCards(a)) chooseCard(a, p.key, (d % 2) as 0 | 1, night);
  }
  if (y === 1 || y === years) report(`${y}년 (거래일 ${y * TRADING_DAYS_PER_YEAR}일)`);
}
console.log(`\n  (걸린 시간 ${((Date.now() - t0) / 1000).toFixed(1)}초, 현금 ${Math.round(a.cash).toLocaleString('ko-KR')}원, 보유 ${Object.keys(a.holdings).length}종목)`);
