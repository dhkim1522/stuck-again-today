// 오늘 손익률의 분모: 새 이야기 시장은 전날 들고 있던 돈(주식 평가액 + 남은 현금)으로 나눠 빚을 많이 져도 −100% 아래로 내려가지 않는다.
// 옛 판(life-v1·v2)은 전날 총자산으로 나누던 그대로다 (src/engine/account/valuation.ts pnlBase).
// 결산 전 화면의 오늘 손익(src/ui/market.ts todayPnl)도 같은 pnlRateOf를 쓴다
import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { closeDay } from './account/settlement.ts';
import type { ChapterMarket } from './chapterProgress.ts';
import { LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { accountSnapshot, buy, maxBuy, newAccount, pnlBase, portfolio, type Account } from './player.ts';

const SEED = '0123456789abcdef0123456789abcdef';

function chapter(markets: readonly ChapterMarket[], age: (typeof LIFE_AGES)[number] = 29) {
  const { world, entryDay } = openChapterMarket(markets[LIFE_AGES.indexOf(age)]!, HOLIDAYS);
  const account: Account = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: age };
  return { world, account, entryDay };
}

/** 첫 거래일 10시에 신용으로 살 수 있는 만큼 사고 결산한 계좌. 빚이 내 돈보다 크도록 현금을 거의 비운다 */
function leveraged(markets: readonly ChapterMarket[]) {
  const { world, account: a, entryDay } = chapter(markets);
  const day = entryDay;
  const t = { day, minute: 10 * 60 };
  const stock = world.stocks[0]!.id;
  const n = maxBuy(a, world, t, stock, 'credit');
  expect(buy(a, world, t, stock, n, 'credit').ok).toBe(true);
  closeDay(a, world, day);
  return { world, a, day, stock };
}

describe('오늘 손익률의 분모', () => {
  it('새 시장: 빚으로 산 주식이 떨어지면 손익률은 들고 있던 돈 대비로, −100% 아래로 내려가지 않는다', () => {
    const { world, a, day } = leveraged(seededLifeMarketsV3(SEED));
    const t = { day, minute: TIME.afterClose };
    const p = portfolio(a, world, t);
    expect(p.debt).toBeGreaterThan(0);
    expect(a.grossBase).toBe(p.stocks + Math.max(0, p.cash));
    expect(pnlBase(a, world)).toBe(a.grossBase);
    // 빚이 있으면 총자산(base)보다 들고 있던 돈이 크다
    expect(a.grossBase!).toBeGreaterThan(a.base);
    // 평가액이 주식값의 절반만큼 떨어진 상황: 옛 분모(총자산)로는 −100%를 넘기던 손실
    const loss = -Math.round(p.stocks / 2);
    expect(loss / a.base).toBeLessThan(-1);
    const rate = loss / a.grossBase!;
    expect(rate).toBeGreaterThan(-1);
    // 실제 결산을 이어 가도 기록된 손익률은 늘 −100% 이상, 들고 있던 돈 대비다
    let d = day;
    for (let i = 0; i < 30; i++) {
      d++;
      const before = a.grossBase!;
      const baseBefore = a.base;
      const flow = a.flow;
      closeDay(a, world, d);
      const rec = a.days.find((r) => r.day === d)!;
      expect(rec.pnlRate).toBeGreaterThanOrEqual(-1);
      expect(rec.pnlRate).toBeCloseTo(before > 0 ? (rec.total - baseBefore - flow) / before : 0, 10);
    }
  });

  it('새 시장: 결산 전 계좌 상태도 같은 분모를 쓴다', () => {
    const { world, a, day } = leveraged(seededLifeMarketsV3(SEED));
    const t = { day: day + 1, minute: 11 * 60 };
    const total = portfolio(a, world, t).total;
    const pnl = total - a.base - a.flow;
    expect(accountSnapshot(a, world, t).today).toBeCloseTo(pnl / a.grossBase!, 10);
  });

  it('새 시장: 빚이 없으면 분모는 전날 총자산과 같다', () => {
    const { world, account: a, entryDay } = chapter(seededLifeMarketsV3(SEED));
    const day = entryDay;
    const t = { day, minute: 10 * 60 };
    const stock = world.stocks[0]!.id;
    expect(buy(a, world, t, stock, Math.floor(maxBuy(a, world, t, stock) / 2)).ok).toBe(true);
    closeDay(a, world, day);
    expect(a.grossBase).toBe(a.base);
  });

  it.each([
    ['life-v1', seededLifeMarkets(SEED)],
    ['life-v2', seededLifeMarketsV2(SEED)],
  ])('%s: 새 필드를 만들지 않고 전날 총자산으로 나눈다', (_name, markets) => {
    const { world, a, day } = leveraged(markets);
    expect(a.grossBase).toBeUndefined();
    expect(pnlBase(a, world)).toBe(a.base);
    const d = day + 1;
    const baseBefore = a.base;
    const flow = a.flow;
    closeDay(a, world, d);
    const rec = a.days.find((r) => r.day === d)!;
    expect(rec.pnlRate).toBeCloseTo(baseBefore > 0 ? (rec.total - baseBefore - flow) / baseBefore : 0, 10);
    expect(a.grossBase).toBeUndefined();
  });
});
