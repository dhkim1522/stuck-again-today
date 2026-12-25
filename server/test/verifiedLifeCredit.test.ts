// 이야기 2 8절: 신용 매수는 life-v3 판의 35~55세 장에서만 열린다. 서버는 다른 판·나이의 신용 입력과 위조된 신용 표시를 거절한다.
import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../../src/data/lifeMarkets.ts';
import { TIME } from '../../src/data/time.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import type { ChapterMarket } from '../../src/engine/chapterProgress.ts';
import { CHAPTER_TRADE_RULES, chapterTradeRules, CREDIT_CHAPTER_TRADE_RULES, debtOf, maxBuy } from '../../src/engine/player.ts';
import { applyLifeInput, freshLife, validInput } from '../src/verifiedLife.ts';

const SEED = '0'.repeat(32);
const v3 = seededLifeMarketsV3(SEED);
const v2 = seededLifeMarketsV2(SEED);

describe('신용이 열리는 판과 나이', () => {
  it.each([[29, false], [35, true], [45, true], [55, true], [67, false]] as const)('life-v3 %i세 → %s', (age, open) => {
    expect(chapterTradeRules({ lifeMarketSeed: `life-v3:${SEED}:1` }, age)).toBe(open ? CREDIT_CHAPTER_TRADE_RULES : CHAPTER_TRADE_RULES);
  });
  it('life-v1·v2 판과 판을 모르는 경우는 현금만', () => {
    expect(chapterTradeRules({ lifeMarketSeed: `life-v2:${SEED}:2` }, 35)).toBe(CHAPTER_TRADE_RULES);
    expect(chapterTradeRules(undefined, 35)).toBe(CHAPTER_TRADE_RULES);
    expect(chapterTradeRules({ lifeMarketSeed: `life-v3:${SEED}:2` }, undefined)).toBe(CHAPTER_TRADE_RULES);
  });
});

describe('서버의 신용 입력', () => {
  const at = { day: 3, minute: 9 * 60 };
  it('매수에만 신용 표시를 받는다', () => {
    expect(validInput({ kind: 'buy', at, stock: 's1', qty: 1, pay: 'credit' })).toBe(true);
    expect(validInput({ kind: 'buy', at, stock: 's1', qty: 1, pay: 'cash' })).toBe(false);
    expect(validInput({ kind: 'sell', at, stock: 's1', qty: 1, pay: 'credit' })).toBe(false);
  });

  function run(market: ChapterMarket, chapter: number) {
    const { world, entryDay } = openChapterMarket(market, HOLIDAYS);
    const life = freshLife(chapter, undefined, market);
    applyLifeInput(life, { kind: 'start', speed: 2 }, world, 0);
    const open = { day: entryDay, minute: TIME.preOpen + 60 };
    const stock = world.stocks.find(s => world.day(entryDay).stocks[s.id])!.id;
    // 신용 규칙으로 센 현금 한도와 신용 한도. 그 판에 신용이 없어도 한도는 센다
    const cash = maxBuy(structuredClone(life.account), world, open, stock, 'cash', CREDIT_CHAPTER_TRADE_RULES);
    const credit = maxBuy(structuredClone(life.account), world, open, stock, 'credit', CREDIT_CHAPTER_TRADE_RULES);
    return { life, world, open, stock, qty: Math.floor((cash + credit) / 2) };
  }

  it('35세 life-v3: 현금보다 큰 신용 매수는 빌린 돈과 함께 재생된다', () => {
    const cashOnly = run(v3[1]!, 2);
    // 서버는 거절한 요청의 상태를 버린다. 거절을 보는 재생과 받는 재생을 따로 둔다
    expect(() => applyLifeInput(cashOnly.life, { kind: 'buy', at: cashOnly.open, stock: cashOnly.stock, qty: cashOnly.qty },
      cashOnly.world, 0)).toThrow();
    const { life, world, open, stock, qty } = run(v3[1]!, 2);
    applyLifeInput(life, { kind: 'buy', at: open, stock, qty, pay: 'credit' }, world, 0);
    expect(debtOf(life.account)).toBeGreaterThan(0);
    expect(life.account.ledger.filter(entry => entry.kind === 'borrow')).toHaveLength(1);
  });

  it('현금으로 충분했던 매수에 붙은 신용 표시는 위조로 본다', () => {
    const { life, world, open, stock } = run(v3[1]!, 2);
    expect(() => applyLifeInput(life, { kind: 'buy', at: open, stock, qty: 1, pay: 'credit' }, world, 0)).toThrow();
  });

  it.each([['life-v3 29세', v3[0]!, 1], ['life-v3 67세', v3[4]!, 5], ['life-v2 35세', v2[1]!, 2]] as const)(
    '%s의 신용 매수는 거절한다', (_, market, chapter) => {
      const { life, world, open, stock, qty } = run(market, chapter);
      expect(() => applyLifeInput(life, { kind: 'buy', at: open, stock, qty, pay: 'credit' }, world, 0)).toThrow();
      expect(debtOf(life.account)).toBe(0);
    });
});
