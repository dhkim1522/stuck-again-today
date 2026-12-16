import { expect, it } from 'vitest';
import { isRecoveryLifeMarket, isSeededLifeMarket, lifeMarketSeriesEvents, nextLifeMarket, seededLifeMarkets } from '../data/lifeMarkets.ts';
import { LIFE_REGIME_NEWS } from '../data/lifeRegimeNews.ts';
import { EVENTS } from '../data/events.ts';
import { TIME } from '../data/time.ts';
import { BAR_DURATION_MINUTES } from './market.ts';
import { STOCKS } from '../data/stocks.ts';
import { fitsPick } from './events.ts';
import { chapterMarketCalendar, openChapterMarket, prepareChapterCheckpoints } from './chapterMarket.ts';

const seed = (index: number) => index.toString(16).padStart(32, '0');

it('128개 생애가 여섯 국면을 모두 다른 일정과 세기로 경험한다', () => {
  const orders = new Set();
  const openingStocks = new Set();
  const openingTemplates = new Set();
  const durations = new Set();
  const strengths = new Set();
  for (let i = 0; i < 128; i++) {
    const markets = seededLifeMarkets(seed(i));
    const order: string[] = [];
    for (const [index, market] of markets.entries()) {
      expect(isSeededLifeMarket(market) && isRecoveryLifeMarket(market)).toBe(true);
      expect(nextLifeMarket(market, index + 1)).toEqual(markets[index + 1]);
      const series = lifeMarketSeriesEvents(market)!;
      const calendar = chapterMarketCalendar(market);
      for (const start of series.schedule) {
        expect(calendar.indexOf(start.date)).toBeGreaterThanOrEqual(calendar.indexOf(market.entryDate));
        if (index === 0 && start.date === market.entryDate && start.stock) {
          const stock = STOCKS.find(s => s.id === start.stock)!;
          const tpl = EVENTS.find(t => t.id === start.template)!;
          expect(fitsPick(tpl, stock) && tpl.start === 'rumor').toBe(true);
          openingStocks.add(stock.id);
          openingTemplates.add(tpl.id);
        }
        if (!start.template.startsWith('life-regime-')) continue;
        order.push(start.template.slice('life-regime-'.length));
        const tpl = series.templates.find(t => t.id === start.template)!;
        durations.add(tpl.days);
        strengths.add(tpl.stages.report!.impact);
      }
    }
    expect([...order].sort()).toEqual(Object.keys(LIFE_REGIME_NEWS).sort());
    orders.add(order.join('/'));
  }
  expect(orders.size).toBeGreaterThan(100);
  expect(openingStocks.size).toBeGreaterThan(20);
  expect(openingTemplates.size).toBeGreaterThan(10);
  expect(durations.size).toBe(25);
  expect(strengths.size).toBe(768);
});

it('다른 판의 가격은 다르고 같은 판은 체크포인트와 기사·후속 충격까지 재현한다', () => {
  const market = seededLifeMarkets(seed(1))[0]!;
  const { world, entryDay } = openChapterMarket(market);
  const start = lifeMarketSeriesEvents(market)!.schedule.find(s => s.stock && s.date === market.entryDate)!;
  const today = world.day(entryDay);
  const opening = today.news.find(n => n.stock === start.stock && n.story.includes('-fixed-') && n.stage === 'rumor')!;
  expect(opening.minute).toBe(start.minute + 1);
  expect(today.impulses.some(imp => imp.kind === 'anticipate' && imp.stock === start.stock)).toBe(true);
  const restored = openChapterMarket(market, undefined, JSON.parse(JSON.stringify(prepareChapterCheckpoints(market)))).world;
  const tomorrow = world.day(entryDay + 1);
  expect(restored.day(entryDay + 1).news).toEqual(tomorrow.news);
  expect(restored.day(entryDay + 1).stocks[start.stock!]!.prices).toEqual(tomorrow.stocks[start.stock!]!.prices);
  const different = openChapterMarket(seededLifeMarkets(seed(2))[0]!).world;
  expect(different.day(entryDay).stocks[start.stock!]!.close).not.toBe(today.stocks[start.stock!]!.close);
  expect(() => openChapterMarket({ ...market, dataVersion: 'forged' })).toThrow();
  expect(() => seededLifeMarkets('bad')).toThrow();
});

it('여섯 국면의 기사·반영 분봉·업종별 가치 충격이 같은 일정에서 발생한다', () => {
  const markets = seededLifeMarkets(seed(8));
  for (const market of markets) {
    const series = lifeMarketSeriesEvents(market)!;
    const { world } = openChapterMarket(market);
    for (const start of series.schedule.filter(s => s.template.startsWith('life-regime-'))) {
      const number = world.calendar.indexOf(start.date);
      // 해당 국면의 개시일만 분리하여 모든 종목에 동일한 개장 상태를 둔다.
      world.addCheckpoints([{ ...world.checkpoint(0), day: number }]);
      const today = world.day(number);
      const item = today.news.find(n => n.template === start.template)!;
      const regime = start.template.slice('life-regime-'.length) as keyof typeof LIFE_REGIME_NEWS;
      const direction = regime === 'flat' ? 0 : ['crisis', 'recession'].includes(regime) ? -1 : 1;
      expect(item.title).toBe(LIFE_REGIME_NEWS[regime].title);
      expect(item.impact?.direction).toBe(direction);
      const shocks = today.impulses.filter(i => i.minute === start.minute);
      if (!direction) continue;
      const macro = shocks.find(i => i.kind === 'mood' && i.scope === 'market');
      expect(macro && macro.kind === 'mood' && Math.sign(macro.size)).toBe(direction);
      expect(item.minute).toBe(start.minute + 1);
      expect(shocks.some(i => i.kind === 'value' && Math.sign(i.size) === direction)).toBe(true);
      const bar = item.minute - TIME.preOpen - BAR_DURATION_MINUTES;
      const crossSection = Object.values(today.stocks).map(s => s.prices[bar]! / s.prices[bar - 1]! - 1);
      expect(Math.sign(crossSection.reduce((a, b) => a + b, 0))).toBe(direction);
    }
  }
});
