import { describe, expect, it } from 'vitest';
import { COWORKER_DINNER_ID } from '../data/lifeCards.ts';
import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { createEventSource, type NewsItem } from '../engine/events.ts';
import { newAccount, type CardShown } from '../engine/player.ts';
import { Rng } from '../engine/rng.ts';
import { World } from '../engine/world.ts';
import { chooseAuditCard, type StoryState } from './balance-audit-stories.ts';
import { dayQuotes, startStrategy, STRATEGY_IDS } from './balance-audit-strategies.ts';

describe('balance audit decision policies', () => {
  it.each([['wedding', -50_000, -100_000], [COWORKER_DINNER_ID, 0, -28_000]] as const)(
    'spends more often in the spending policy for %s even when the action order differs',
    (card, lowCost, highCost) => {
      const world = new World({ seed: 'test', events: createEventSource() });
      const day = world.calendar.indexOf(TIME.playerStartDate);
      const at = { day, minute: 18 * 60 + 30 };
      const deadline = { day: day + 10, minute: TIME.afterClose };
      const countExpenses = (spend: boolean) => {
        let highCostChoices = 0;
        for (let index = 0; index < 200; index++) {
          const account = newAccount(world, TIME.playerStartDate);
          account.lifeEventAge = 29;
          const shown: CardShown = { ...at, key: card, card, pending: true };
          account.cards.push(shown);
          const stories: StoryState = { ids: [], facts: [], offered: new Set() };
          const rng = Rng.of('policy-test', index);
          expect(chooseAuditCard(account, world, stories, shown, at, 1, spend, rng, deadline)).toBeDefined();
          const expense = account.cash - account.base;
          expect([lowCost, highCost]).toContain(expense);
          if (expense === highCost) highCostChoices++;
          expect(stories.facts).toHaveLength(1);
        }
        return highCostChoices;
      };
      expect(countExpenses(false)).toBeLessThan(50);
      expect(countExpenses(true)).toBeGreaterThan(140);
    },
  );

  it('keeps future company news out of the current quote and only uses the observation minute price', () => {
    const stocks = STOCKS.slice(0, 3);
    const world = new World({ seed: 'test', stocks, events: createEventSource() });
    const stock = stocks[0]!.id;
    const day = 0;
    const date = world.calendar.dateOf(day);
    const minute = TIME.regularOpen + 15;
    const item: NewsItem = {
      id: 'test', story: 'test', template: 'test', stage: 'test', title: 'test', body: 'test',
      layer: 'company', tag: '공식 발표', date, minute, stock, sectors: [], direction: 1,
    };
    const quote = dayQuotes(world, stocks, [item], day);
    expect(quote(minute - 1).currentCompanyNews.has(stock)).toBe(false);
    expect(quote(minute).currentCompanyNews.has(stock)).toBe(true);
    expect(quote(minute).prices.get(stock)).toBe(world.price(stock, { day, minute }));
    expect(quote(minute)).toBe(quote(minute));
  });

  it('draws only listed stocks from distinct sectors into the initial basket for every seed', () => {
    const stocks = STOCKS.filter(stock => !stock.since);
    const sectors = new Map(stocks.map(stock => [stock.id, stock.sector]));
    for (const strategy of STRATEGY_IDS) {
      for (let index = 0; index < 100; index++) {
        const { basket } = startStrategy(strategy, Rng.of('basket-test', index), stocks, 0);
        expect(basket).toHaveLength(8);
        expect(new Set(basket.map(stock => sectors.get(stock))).size).toBe(basket.length);
        expect(basket.every(stock => sectors.has(stock))).toBe(true);
      }
    }
  });
});
