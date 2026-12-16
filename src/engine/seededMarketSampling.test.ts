import { describe, expect, it } from 'vitest';
import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { initialMarketState, MINUTES_PER_DAY, REGULAR_CLOSE_INDEX, simulateDay, type DayContext } from './market.ts';
import { roundToTick } from './ticks.ts';

const stocks = STOCKS.slice(0, 10);
const ctx: DayContext = {
  seed: 'market-sampling', day: 0, closedDays: -1, stocks, impulses: [],
  balance: { seeded: true, characters: {}, pumpVolBoost: 2.2, stockMoodHalfLife: 4 },
};
const first = stocks[0]!.id;

describe('생성 시장의 분봉', () => {
  it.each([1, 32, 59, 60, 449, 450, 719])('충격이 있는 %i번 분봉 직전까지 모든 시세가 같다', i => {
    const run = (size?: number) => simulateDay(initialMarketState(stocks), {
      ...ctx, impulses: size === undefined ? [] : [{ kind: 'mood', scope: 'market', size, minute: TIME.preOpen + i }],
    });
    const base = run();
    const news = run(0.6);
    expect(news.marketMood.slice(0, i)).toEqual(base.marketMood.slice(0, i));
    for (const id of Object.keys(base.stocks)) {
      const a = base.stocks[id]!, b = news.stocks[id]!;
      expect(b.prices.slice(0, i)).toEqual(a.prices.slice(0, i));
      expect(b.prices[i]).toBe(b.upper);
    }
  });

  it('복원 뒤 모든 분봉·종가·다음 기준가가 같고 가격은 호가와 상하한 범위에 놓인다', () => {
    const state = initialMarketState(stocks);
    simulateDay(state, ctx);
    const restored = JSON.parse(JSON.stringify(state));
    const day = { ...ctx, day: 1, closedDays: 2 };
    const market = simulateDay(state, day);
    expect(simulateDay(restored, day)).toEqual(market);
    for (const [id, quote] of Object.entries(market.stocks)) {
      expect(quote.prices.length).toBe(MINUTES_PER_DAY);
      expect(quote.high).toBe(Math.max(...quote.prices));
      expect(quote.low).toBe(Math.min(...quote.prices));
      expect(quote.low).toBeGreaterThanOrEqual(quote.lower);
      expect(quote.high).toBeLessThanOrEqual(quote.upper);
      expect(quote.prices.every(p => p === roundToTick(p))).toBe(true);
      expect(quote.open).toBe(quote.prices[0]);
      expect(quote.close).toBe(quote.prices.at(-1));
      expect(state.stocks[id]!.base).toBe(quote.prices[REGULAR_CLOSE_INDEX]);
    }
  });

  it('서로 다른 판에서 오른 날과 내린 날이 섞이고 분봉은 구간 중에도 양방향으로 움직인다', () => {
    let upDays = 0, lowRiskRange = 0, highRiskRange = 0;
    for (let n = 0; n < 48; n++) {
      const { stocks: quotes } = simulateDay(initialMarketState(stocks), { ...ctx, seed: 'path-' + n });
      const blue = quotes[first]!, penny = quotes[stocks.at(-1)!.id]!;
      upDays += Number(blue.close > blue.base);
      lowRiskRange += (blue.high - blue.low) / blue.base;
      highRiskRange += (penny.high - penny.low) / penny.base;
      const early = penny.prices.slice(1, 20);
      expect(early.some((v, i) => v > (early[i - 1] ?? v))).toBe(true);
      expect(early.some((v, i) => v < (early[i - 1] ?? v))).toBe(true);
    }
    expect(upDays).toBeGreaterThan(10);
    expect(upDays).toBeLessThan(38);
    expect(highRiskRange).toBeGreaterThan(2 * lowRiskRange);
  });
});
