// 오늘 손익 하나의 기준 (기획서 7장 "V3 평가 뒤 결정", handoff/engine.md "계좌의 오늘 손익과의 관계"):
// 아래 띠·내 주식 머리의 "오늘", 특별 장면 폰의 계좌 등락, 20시 결산과 결산 카드는 모두 "어제 20시 결산 뒤로 내 돈이 늘거나 준 것"
// (내 돈 = 현금 + 주식 − 빌린 돈, 월급·생활비·카드처럼 매매 아닌 돈은 뺀다). 같은 때에 재면 같은 값이다.
// 장면은 결산 전(18:30·19:30)에 나오므로 결산과는 그사이 애프터에서 움직인 만큼만 다르고, 결산 카드 사진 속 폰은 결산 값으로 다시 그린다.
import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const G = await import('./game.ts');
const M = await import('./moments.ts');
const { todayPnl } = await import('./market.ts');
const { pct } = await import('./format.ts');
const { TIME } = await import('../data/time.ts');
const { buy, forcedSales, loadAccount, maxBuy, newAccount, portfolio, saveAccount, sync } = await import('../engine/player.ts');
type Account = import('../engine/player.ts').Account;

const world = G.world;
const EVENING = 19 * 60 + 30;
const copy = (a: Account) => loadAccount(saveAccount(a));

/**
 * 그날 하루를 따라가며 견준다: 19:30 아래 띠 = 장면 폰, 결산 직전 계좌를 20:00 값으로 잰 오늘 = 결산,
 * 결산 뒤 아래 띠 = 결산 = 결산 카드 사진 속 폰, 결산의 바탕 = 어제 결산의 총 자산(빚을 뺀 값)
 */
function sameBasis(a0: Account, day: number, moment: 'bigLoss' | 'marginCall') {
  const g = G.start('같은 기준', false);
  // 19:30: 아래 띠(Phone.tsx·StockList.tsx의 todayPnl)와 장면 폰(momentPhone)
  const at1930 = copy(a0);
  const t1930 = { day, minute: EVENING };
  sync(at1930, world, t1930);
  const band1930 = todayPnl(at1930, t1930);
  const phone = M.momentPhone({ ...g, account: at1930 }, t1930, moment);
  expect(phone.change).toBe(pct(band1930.rate));
  if (moment === 'bigLoss') expect(phone.amount?.replace(/[^\d-]/g, '')).toBe(String(Math.round(band1930.pnl)).replace('+', ''));
  // 19:30의 오늘 = (지금 내 돈 − 어제 결산 총 자산 − 오늘 매매 아닌 돈) / 어제 결산 총 자산
  const p1930 = portfolio(at1930, world, t1930);
  const prev = at1930.days[at1930.days.length - 1]!;
  expect(at1930.base).toBe(prev.total);
  expect(p1930.total).toBe(p1930.cash + p1930.stocks - p1930.debt);
  expect(band1930.pnl).toBeCloseTo(p1930.total - prev.total - at1930.flow, 6);

  // 결산 직전(19:59)까지 정산한 계좌를 20:00 값으로 재면 결산과 같다
  const before = copy(a0);
  sync(before, world, { day, minute: TIME.afterClose - 1 });
  const t20 = { day, minute: TIME.afterClose };
  const live20 = (portfolio(before, world, t20).total - before.base - before.flow) / before.base;
  const after = copy(a0);
  sync(after, world, { day, minute: TIME.afterClose + 30 });
  const rec = after.days.find((d) => d.day === day)!;
  expect(rec.before).toBe(prev.total);
  expect(rec.pnlRate).toBeCloseTo(live20, 9);
  // 결산 뒤의 아래 띠는 결산 그대로
  expect(todayPnl(after, { day, minute: TIME.afterClose + 30 })).toEqual({ pnl: rec.pnl, rate: rec.pnlRate });
  // 결산 카드 사진 속 폰: 장면이 나온 때(19:30)의 값 대신 결산 값
  const shot = M.settledPhone(moment, phone, rec) as { change?: string; amount?: string };
  expect(shot.change).toBe(pct(rec.pnlRate));
  if (moment === 'bigLoss') expect(shot.amount?.replace(/[^\d-]/g, '')).toBe(String(Math.round(rec.pnl)));
  // 반대매매 날의 담보 비율도 결산 화면(Settle.tsx)과 같은 값
  if (moment === 'marginCall') expect((shot as { ratio?: string }).ratio).toBe(`${Math.round(rec.credit!.ratio * 100)}%`);
  return { band1930, rec };
}

describe('오늘 손익 하나의 기준 (아래 띠·장면 폰·결산·결산 카드)', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 17, 10, 0));
  const start = newAccount(world, world.calendar.dateOf(0));
  const d0 = start.startDay;

  it('신용 없는 평범한 날', () => {
    const a = copy(start);
    const t = { day: d0 + 1, minute: 10 * 60 };
    sync(a, world, t);
    expect(buy(a, world, t, 'hanbit-semi', maxBuy(a, world, t, 'hanbit-semi')).ok).toBe(true);
    sync(a, world, { day: d0 + 2, minute: 7 * 60 });
    sameBasis(a, d0 + 2, 'bigLoss');
  });

  it('신용만 있는 날 (빚을 뺀 총 자산, 이자는 손익에서 빠진다)', () => {
    const a = copy(start);
    const t = { day: d0 + 1, minute: 10 * 60 };
    sync(a, world, t);
    expect(buy(a, world, t, 'hanbit-semi', maxBuy(a, world, t, 'hanbit-semi', 'credit'), 'credit').ok).toBe(true);
    expect(a.credit?.debt ?? 0).toBeGreaterThan(0);
    sync(a, world, { day: d0 + 2, minute: 7 * 60 });
    expect(a.ledger.some((e) => e.kind === 'interest' && e.day === d0 + 2)).toBe(true);
    const { rec } = sameBasis(a, d0 + 2, 'bigLoss');
    expect(rec.credit?.debt).toBeGreaterThan(0);
  });

  it('반대매매 날 (아침에 강제로 팔리고 저녁 장면은 19:30)', () => {
    // 화면 확인용 -margin(game.ts devCredit)과 같은 길: 신용으로 최대만큼 산 종목이 크게 빠져 담보 부족이 된 다음 거래일
    let found: { a: Account; day: number } | null = null;
    for (let d = d0; d < d0 + 60 && !found; d++) {
      const buyAt = { day: d, minute: TIME.regularOpen + 1 };
      const p0 = Object.fromEntries(Object.entries(world.day(d).stocks).map(([id, s]) => [id, s.prices[buyAt.minute - TIME.preOpen - 1]!]));
      const closes = Array.from({ length: 6 }, (_, k) => world.day(d + k).stocks);
      const picks = Object.keys(p0)
        .map((id) => ({ id, low: Math.min(...closes.map((c) => (c[id]?.close ?? p0[id]!) / p0[id]!)) }))
        .filter((x) => x.low < 0.66)
        .sort((x, y) => x.low - y.low)
        .slice(0, 3);
      for (const x of picks) {
        const a = copy(start);
        sync(a, world, buyAt);
        if (!buy(a, world, buyAt, x.id, maxBuy(a, world, buyAt, x.id, 'credit'), 'credit').ok) continue;
        for (let k = 0; k < 6 && !found; k++) {
          sync(a, world, { day: d + k, minute: TIME.afterClose });
          if (a.credit?.short !== undefined) found = { a: copy(a), day: d + k + 1 };
        }
        if (found) break;
      }
    }
    expect(found).not.toBeNull();
    const { a, day } = found!;
    const morning = copy(a);
    sync(morning, world, { day, minute: TIME.preOpen + 10 });
    expect(forcedSales(morning, day).length).toBeGreaterThan(0);
    sameBasis(a, day, 'marginCall');
  }, 60_000);

  it('결산 카드 사진: 상한가 날 종목 등락과 월급날 값은 그대로, 대박 날 두 자리 등락은 소수점 없이', () => {
    const rec = { pnl: 1_234_567, pnlRate: 0.1234 };
    expect(M.settledPhone('upperDay', { change: '+30.0%' }, rec)).toEqual({ change: '+30.0%' });
    expect(M.settledPhone('payday', { salary: 250 }, rec)).toEqual({ salary: 250 });
    expect(M.settledPhone('bigWin', { change: '+9.3%', amount: '+1,000' }, rec)).toEqual({ change: '+12%', amount: '+1,234,567' });
    expect(M.settledPhone('bigWin', { change: '+12%' }, { pnl: 1, pnlRate: 0.081 })).toEqual({ change: '+8.1%' });
    // 2026-11-17 #1930-margin-still(-11.1%, 155%)과 그날 결산(-6.0%, 157%)
    const credit = { debt: 1_538_082, ratio: 1.5741, interest: 854, short: false };
    expect(M.settledPhone('marginCall', { name: '양자도약', qty: '486', change: '-11.1%', ratio: '155%' }, { pnl: -41_414, pnlRate: -0.0597, credit })).toEqual({
      name: '양자도약',
      qty: '486',
      change: '-6.0%',
      ratio: '157%',
    });
    expect(M.settledPhone('marginCall', { ratio: '155%' }, { pnl: 0, pnlRate: 0 })).toEqual({ ratio: '155%' });
    expect(M.settledPhone('bigLoss', undefined, rec)).toBeUndefined();
  });
});
