import { expect, it } from 'vitest';
import {
  isSeededLifeMarket, lifeMarketSeriesEvents, nextLifeMarket, seededLifeMarkets, seededLifeMarketsV2,
} from '../data/lifeMarkets.ts';
import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { chapterMarketCalendar, openChapterMarket } from './chapterMarket.ts';
import { chapterDeadline } from './chapterLife.ts';
import { chapterDelisting, delistedAt, delistingDeadlineFor, delistingFor, isDelisted } from './delisting.ts';
import { matchesShareholderMarket } from './shareholderStory.ts';

const runSeed = (n: number) => n.toString(16).padStart(32, '0');
const auction = 'audition-king';

it('신규 생성판은 모든 장과 공시를 같은 버전으로 이어 간다', () => {
  const old = seededLifeMarkets(runSeed(9));
  const markets = seededLifeMarketsV2(runSeed(9));
  for (const [i, market] of markets.entries()) {
    expect(market.seed).toBe(`life-v2:${runSeed(9)}:${i + 1}`);
    expect(market.dataVersion).toMatch(/^life-v2-[a-f0-9]{32}$/);
    expect(isSeededLifeMarket(market)).toBe(true);
    expect(nextLifeMarket(market, i + 1)).toEqual(markets[i + 1]);
    expect(nextLifeMarket(old[i]!, i + 1)).toEqual(old[i + 1]);
    expect(chapterDelisting(old[i]!.seed)).toBeUndefined();
    expect(() => openChapterMarket({ ...market, dataVersion: old[i]!.dataVersion })).toThrow('data version mismatch');
  }
  expect(matchesShareholderMarket(markets[1]!.seed, '2032-04-05')).toBe(true);
  expect(matchesShareholderMarket(markets[2]!.seed, '2042-04-07')).toBe(true);
});

it('경고와 확정 공시부터 시세에 반영하고 마지막 거래일까지 보유분을 매매할 수 있게 한다', () => {
  const [market, next] = seededLifeMarketsV2(runSeed(9));
  const { world } = openChapterMarket(market!);
  const plan = delistingFor(world.seed, auction)!;
  const { warningDay, decisionDay, exitDay, outcome } = plan;
  expect(outcome).toBe('exit');
  expect(exitDay - decisionDay).toBeGreaterThanOrEqual(2);
  const preOpen = TIME.preOpen;
  const afterClose = TIME.afterClose;
  for (const [day, stage] of [[warningDay, 'warning'], [warningDay + 2, 'risk'], [decisionDay, 'decision']] as const) {
    const article = world.day(day).news.find(item => item.template === 'delisting');
    expect(article).toMatchObject({ stock: auction, stage, minute: preOpen, direction: -1 });
    expect(world.price(auction, { day, minute: preOpen })).toBe(world.day(day).stocks[auction]!.open);
    expect(world.price(auction, { day, minute: preOpen })).toBeLessThan(world.price(auction, { day, minute: preOpen - 1 }));
  }
  const end = { day: exitDay, minute: afterClose };
  expect(delistingDeadlineFor(world.seed, auction, { day: decisionDay, minute: preOpen - 1 })).toBeUndefined();
  expect(delistingDeadlineFor(world.seed, auction, { day: decisionDay, minute: preOpen })).toEqual(end);
  expect(delistingDeadlineFor(world.seed, auction, end)).toBeUndefined();
  expect(world.day(decisionDay).news.find(item => item.stage === 'decision')!.body).toContain('20:00');
  expect(isDelisted(world.seed, auction, { day: exitDay, minute: afterClose - 1 })).toBe(false);
  expect(world.price(auction, { day: exitDay, minute: afterClose - 1 })).toBeGreaterThan(0);
  expect(world.listedOn(world.calendar.dateOf(exitDay)).some(stock => stock.id === auction)).toBe(true);
  expect(isDelisted(world.seed, auction, end)).toBe(true);
  expect(world.price(auction, end)).toBe(0);
  expect(world.day(exitDay).stocks[auction]!.close).toBeGreaterThan(0);
  expect(world.day(exitDay).news.find(item => item.stage === 'exit')).toMatchObject({ stock: auction, minute: afterClose });
  expect(world.day(exitDay + 1).stocks[auction]).toBeUndefined();
  expect(world.checkpoint(exitDay + 1).market.stocks[auction]).toBeUndefined();
  expect(world.price(auction, { day: exitDay + 1, minute: TIME.wakeMinute })).toBe(0);
  expect(world.day(exitDay + 1).news.some(item => item.stock === auction || item.impact?.stocks[auction] !== undefined)).toBe(false);
  const restored = openChapterMarket(market!).world;
  restored.addCheckpoints([world.checkpoint(exitDay)]);
  expect(restored.day(exitDay)).toEqual(world.day(exitDay));
  expect(restored.day(exitDay + 1)).toEqual(world.day(exitDay + 1));

  const nextWorld = openChapterMarket(next!).world;
  const start = { day: 0, minute: TIME.wakeMinute };
  expect(delistedAt(nextWorld.seed, auction)).toEqual(start);
  expect(nextWorld.price(auction, start)).toBe(0);
  expect(nextWorld.listedOn(nextWorld.calendar.dateOf(0)).some(stock => stock.id === auction)).toBe(false);
  expect(nextWorld.day(0).stocks[auction]).toBeUndefined();
  expect(nextWorld.day(0).news.some(item => item.stock === auction)).toBe(false);
});

it.each([
  { n: 4, stock: 'dasom-chem', outcome: 'revive', stage: 'market-revive' },
  { n: 28, stock: 'haengun-casino', outcome: 'clear', stage: 'clear' },
] as const)('$outcome 공시 이후에도 계속 거래된다', ({ n, stock, outcome, stage }) => {
  const { world } = openChapterMarket(seededLifeMarketsV2(runSeed(n))[0]!);
  const plan = delistingFor(world.seed, stock)!;
  expect(plan.outcome).toBe(outcome);
  const at = { day: plan.decisionDay, minute: TIME.preOpen };
  expect(world.day(at.day).news.find(item => item.template === 'delisting')).toMatchObject({
    stock, stage, minute: at.minute, direction: 1, id: expect.stringMatching(new RegExp(':' + outcome + '$')),
  });
  expect(world.price(stock, at)).toBeGreaterThan(world.price(stock, { ...at, minute: at.minute - 1 }));
  expect(delistedAt(world.seed, stock)).toBeUndefined();
  expect(delistingDeadlineFor(world.seed, stock, at)).toBeUndefined();
  expect(world.price(stock, { day: plan.exitDay + 1, minute: TIME.wakeMinute })).toBeGreaterThan(0);
});

it('앞 장의 상장폐지 계획은 55세 새싹바이오 공시를 막지 않는다', () => {
  const markets = seededLifeMarketsV2(runSeed(50));
  const market = markets[3]!;
  const stock = 'saessak-bio';
  const start = lifeMarketSeriesEvents(market)!.schedule.find(item => item.stock === stock)!;
  expect(start.template).toBe('clinical-safety-review');
  const { world } = openChapterMarket(market);
  const day = world.calendar.indexOf(start.date);
  expect(world.day(day).news.find(item => item.template === start.template)).toMatchObject({
    stock, date: start.date, minute: start.minute + 1,
  });
  expect(world.price(stock, { day, minute: start.minute + 1 })).toBeGreaterThan(0);
});

it('여러 판에서 성격에 따라 퇴출 위험이 다르고 첫 출근·예약 뉴스와 충돌하지 않는다', () => {
  const counts: number[] = [0, 0, 0, 0];
  const character = new Map(STOCKS.map(stock => [stock.id, stock.character]));
  const riskClasses = new Set<string>();
  const outcomes = new Set<string>();
  for (let i = 0; i < 256; i++) {
    let exits = 0;
    const retired = new Set<string>();
    for (const market of seededLifeMarketsV2(runSeed(i))) {
      const schedule = lifeMarketSeriesEvents(market)!.schedule;
      if (schedule.some(item => item.stock && retired.has(item.stock))) throw new Error(market.seed);
      const plan = chapterDelisting(market.seed);
      if (!plan) continue;
      if (retired.has(plan.stock) || schedule.some(item => item.stock === plan.stock)) throw new Error(market.seed);
      const calendar = chapterMarketCalendar(market);
      const entry = calendar.indexOf(market.entryDate);
      expect(plan.warningDay).toBeGreaterThan(entry);
      expect(plan.exitDay).toBeLessThan(chapterDeadline(calendar, entry).day);
      outcomes.add(plan.outcome);
      if (plan.outcome === 'exit') {
        exits++;
        retired.add(plan.stock);
        riskClasses.add(character.get(plan.stock)!);
      }
    }
    counts[exits]!++;
  }
  expect(counts.every(n => n > 0)).toBe(true);
  expect(riskClasses.size).toBe(7);
  expect(outcomes).toEqual(new Set(['exit', 'revive', 'clear']));
});
