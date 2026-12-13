import { describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { isRecoveryLifeMarket, lifeMarkets, lifeMarketSequences, nextLifeMarket, recoveryLifeMarkets } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { chapterDeadline } from './chapterLife.ts';
import { openChapterMarket, prepareChapterCheckpoints } from './chapterMarket.ts';
import { buy, CHAPTER_TRADE_RULES, loadAccount, newAccount, saveAccount, sell } from './player.ts';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const { newsBetween, recentNews } = await import('../ui/news.ts');

const lateArticles = [
  { chapter: 0, template: 'currency-swap', previous: '2026-07-14', oldDate: '2026-07-16', date: '2026-10-28', stage: 'exchange-rate', minute: 666, notice: '10월 말에 살펴볼 예정이다.',
    stocks: { 'jebi-air': 1, 'mirae-chips': -1 } },
  { chapter: 1, template: 'battery-orders', previous: '2032-08-25', oldDate: '2032-08-30', date: '2032-11-02', stage: 'order', minute: 621, notice: '11월 초 발주 결과를 발표할 예정이다.',
    stocks: { 'beongae-battery': 1, 'yanggeuk-material': 1 } },
  { chapter: 2, template: 'export-permits', oldDate: '2042-09-02', date: '2042-10-27', stage: 'permit', minute: 671,
    stocks: { 'hanbit-semi': 1, 'himchan-motor': 1 } },
  { chapter: 3, template: 'clinical-safety-review', previous: '2052-06-03', oldDate: '2052-06-06', date: '2052-10-29', stage: 'safety', minute: 771,
    stocks: { 'saessak-bio': -1 } },
  { chapter: 4, template: 'grocery-coupon-pilot', previous: '2064-06-05', oldDate: '2064-06-09', date: '2064-10-30', stage: 'merchants', minute: 821,
    stocks: { 'keun-mart': -1, 'pyeonuijeom-24': 1 } },
];

describe('새 생애 시장의 후반 발표와 이전 저장', () => {
  it('기존 시장과 새 시장이 각자의 이후 다섯 장을 사용한다', () => {
    const versions = new Set(lifeMarketSequences.filter(sequence => sequence !== recoveryLifeMarkets)
      .flatMap(sequence => sequence.map(market => market.dataVersion)));
    for (const [index, market] of recoveryLifeMarkets.entries()) {
      expect(versions.has(market.dataVersion)).toBe(false);
      expect(isRecoveryLifeMarket(market)).toBe(true);
      expect(isRecoveryLifeMarket({ ...market, seed: 'another-seed' })).toBe(false);
      expect(isRecoveryLifeMarket(lifeMarkets[index]!)).toBe(false);
      expect(nextLifeMarket(market, index + 1)).toEqual(recoveryLifeMarkets[index + 1]);
      expect(nextLifeMarket(lifeMarkets[index]!, index + 1)).toEqual(lifeMarkets[index + 1]);
    }
  });

  it.each(lateArticles)('$date $template 기사가 첫 체결가와 같은 시점에 공개된다', { timeout: 45_000 }, ({
    chapter, template, date, previous, oldDate, stage, minute, stocks, notice,
  }) => {
    const market = recoveryLifeMarkets[chapter]!;
    const { world, entryDay } = openChapterMarket(market);
    const day = world.calendar.indexOf(date);
    const before = { day, minute: minute - 1 };
    const at = { day, minute };
    const { news } = world.day(day);
    expect(news.filter(item => item.date === date && item.headline)).toMatchObject([{ template, stage, minute }]);
    const article = news.find(item => item.template === template && item.stage === stage)!;
    const storyOn = (articleDate: string) => world.day(world.calendar.indexOf(articleDate)).news
      .filter(item => item.template === template);
    expect(storyOn(oldDate).some(item => item.stage === stage)).toBe(false);
    if (previous) {
      const earlier = storyOn(previous).find(item => item.story === article.story);
      expect(earlier).toBeDefined();
      if (notice) {
        expect(earlier!.body).toContain(notice);
        const { world: publicWorld } = openChapterMarket(lifeMarkets[chapter]!);
        const publicDay = publicWorld.calendar.indexOf(previous);
        expect(publicWorld.day(publicDay).news.find(item => item.id === earlier!.id)?.body).not.toContain(notice);
      }
    }

    const fromRecent = (time: typeof at) => recentNews(time, 1, world).flatMap(group => group.items)
      .find(entry => entry.item.id === article.id);
    expect(fromRecent(before)).toBeUndefined();
    expect(fromRecent(at)).toMatchObject({ item: { id: article.id, date } });
    if (notice) expect(recentNews(at, 5, world).flatMap(group => group.items)
      .some(item => item.item.body.includes(notice))).toBe(false);
    expect(newsBetween(before, at, world)).toContainEqual(fromRecent(at));
    expect(newsBetween(at, { day, minute: minute + 1 }, world)).not.toContainEqual(fromRecent(at));
    expect(fromRecent({ day, minute: TIME.regularClose })).toBeDefined();

    const account = newAccount(world, date);
    for (const [stock, direction] of Object.entries(stocks)) {
      const priorPrice = world.price(stock, before);
      const releasePrice = world.price(stock, at);
      expect(direction * (releasePrice / priorPrice - 1), stock).toBeGreaterThan(0.03);
      const position = loadAccount(saveAccount(account));
      expect(buy(position, world, before, stock, 1, 'cash', CHAPTER_TRADE_RULES)).toMatchObject({ ok: true, price: priorPrice });
      const restored = loadAccount(saveAccount(position));
      expect(sell(restored, world, at, stock, 1, CHAPTER_TRADE_RULES)).toMatchObject({ ok: true, price: releasePrice });
      expect(restored.ledger.slice(-2).map(order => order.price)).toEqual([priorPrice, releasePrice]);
      expect(position.holdings[stock]?.qty).toBe(1);
      expect(restored.holdings[stock]).toBeUndefined();
    }

    const end = chapterDeadline(world.calendar, entryDay).day;
    expect(end - day).toBeGreaterThanOrEqual(30);
    expect(end - day).toBeLessThanOrEqual(60);
  });

  it('새 시장의 체크포인트는 구판에 끼어들지 않고 같은 기사와 분봉을 복원한다', () => {
    const market = recoveryLifeMarkets[0]!;
    const opened = openChapterMarket(market);
    const publicMarket = lifeMarkets[0]!;
    const publicWorld = openChapterMarket(publicMarket);
    const saved = JSON.parse(JSON.stringify(prepareChapterCheckpoints(market)));
    const restored = openChapterMarket(market, HOLIDAYS, saved);
    expect(restored.world.day(restored.entryDay)).toEqual(opened.world.day(opened.entryDay));
    expect(publicWorld.world.day(publicWorld.entryDay).stocks['mirae-chips']!.prices)
      .not.toEqual(restored.world.day(restored.entryDay).stocks['mirae-chips']!.prices);
    expect(() => openChapterMarket(publicMarket, HOLIDAYS, saved)).toThrow(/checkpoint/);
    expect(openChapterMarket(recoveryLifeMarkets[4]!).world.calendar.indexOf('2064-08-28')).toBe(-1);
  });
});
