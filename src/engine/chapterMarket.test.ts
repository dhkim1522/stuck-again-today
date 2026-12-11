import { describe, expect, it } from 'vitest';
import { AI_INVESTMENT_SHOCK } from '../data/aiInvestmentShock.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { candidateMarket, lifeMarkets, nextLifeMarket, previousBalancedLifeMarkets, previousLifeMarkets } from '../data/lifeMarkets.ts';
import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { Calendar } from './calendar.ts';
import { openChapterMarket, prepareChapterCheckpoints } from './chapterMarket.ts';
import { createChapterProgress, advanceChapter } from './chapterProgress.ts';
import { chapterMarketVersion } from './checkpoints.ts';
import { createEventSource } from './events.ts';
import { historyDay } from './marketHistory.ts';
import { newAccount, sync } from './player.ts';
import { World } from './world.ts';

const startDate = TIME.startDate;
const seed = 'chapter-test';
const holidays = [...HOLIDAYS, { date: '2026-01-09', name: '검수 휴장' }];
const market = { seed, startDate, entryDate: '2026-01-12', dataVersion: chapterMarketVersion(seed, startDate, holidays) };

describe('장별 시장 진입', () => {
  it('서로 다른 두 진입일을 JSON에서 열어도 개장 전부터 다음 거래일까지 같은 시세·뉴스를 쓴다', () => {
    const direct = new World({ seed, calendar: new Calendar(startDate, holidays), events: createEventSource() });
    const chapter = openChapterMarket(market, holidays).world;
    for (const entryDate of [market.entryDate, '2026-01-15']) {
      const setup = { ...market, entryDate };
      const saved = JSON.parse(JSON.stringify(prepareChapterCheckpoints(setup, holidays)));
      const opened = openChapterMarket(setup, holidays, saved);
      const { entryDay, world } = opened;
      expect(saved.list.map((c: { day: number }) => c.day)).toEqual([entryDay - 1, entryDay]);
      expect(entryDay).toBe(direct.calendar.indexOf(entryDate));
      for (const day of [entryDay, entryDay + 1]) {
        expect(world.calendar.dateOf(day)).toBe(direct.calendar.dateOf(day));
        expect(world.day(day).stocks).toEqual(direct.day(day).stocks);
        expect(world.day(day).impulses).toEqual(direct.day(day).impulses);
        expect(world.day(day).news).toEqual(chapter.day(day).news);
        expect(world.storyAt(day)).toEqual(direct.storyAt(day));
        for (const stock of direct.listedOn(entryDate)) {
          for (const minute of [TIME.wakeMinute, TIME.regularClose, TIME.afterClose]) {
            expect(world.price(stock.id, { day, minute })).toBe(direct.price(stock.id, { day, minute }));
          }
        }
      }
      const account = newAccount(world, entryDate);
      const progress = createChapterProgress('market-test', { market: setup, age: 28, target: 1 }, account);
      const at = { day: entryDay, minute: TIME.wakeMinute };
      sync(progress.account, world, at);
      expect(advanceChapter(progress, opened, at).ok).toBe(true);
    }
  });

  it('공식 발표의 즉시 충격과 소문의 점진 반영을 같은 시드에서 충격만 뺀 시세와 비교한다', () => {
    const source = createEventSource();
    const date = '2026-01-12';
    const setup = { seed: TIME.worldSeed, startDate, entryDate: date, dataVersion: chapterMarketVersion(TIME.worldSeed, startDate, HOLIDAYS) };
    const { world, entryDay: day } = openChapterMarket(setup, HOLIDAYS);
    for (const [id, stock, diffAfter] of [
      ['2026-01-12-c0:announce', 'ppik-pay', 0],
      ['2026-01-12-c3:rumor', 'mirae-chips', 3],
    ] as const) {
      const article = world.day(day).news.find(n => n.id === id)!;
      const before = article.minute - 1;
      const without = new World({ seed: setup.seed, events: {
        ...source,
        planDay(state, ctx) {
          const plan = source.planDay(state, ctx);
          // 이 두 시각에는 해당 기사 한 건의 충격만 있다.
          return { ...plan, impulses: plan.impulses.filter(i => i.minute !== before) };
        },
      } });
      without.addCheckpoints([world.checkpoint(day)]);
      for (let minute = before; minute < article.minute + diffAfter; minute++) {
        expect(world.price(stock, { day, minute })).toBe(without.price(stock, { day, minute }));
      }
      const at = { day, minute: article.minute + diffAfter };
      expect(world.price(stock, at)).toBeGreaterThan(without.price(stock, at));
    }
  });

  it('개장 첫 분과 마지막 분의 충격은 해당 분봉이 끝날 때 공개하고 장 밖 기사는 원 시각을 쓴다', () => {
    const source = createEventSource(undefined, 'barClose');
    const state = source.initial();
    const minutes = [479, 480, 1199, 1199, 1200, 1201];
    state.active = minutes.map((minute, i) => ({
      id: 'boundary-' + i, template: 'earnings', stage: 'rumor', stock: 'mirae-chips',
      step: 0, startedOn: startDate, dueDay: 0, dueMinute: minute,
    }));
    const ctx = { seed, date: startDate, day: 0, stocks: STOCKS, closedDates: [] };
    const plan = source.planDay(state, ctx);
    const articles = plan.news.filter(n => n.story.startsWith('boundary-') && n.stage === 'rumor');
    expect(articles.map(n => n.id)).toEqual(minutes.map((_, i) => 'boundary-' + i + ':rumor'));
    expect(articles.map(n => n.minute)).toEqual([479, 481, 1200, 1200, 1200, 1201]);
    const impacts = plan.impulses.filter(i => i.kind === 'anticipate' && i.key.startsWith('boundary-'));
    expect(impacts.map(i => i.minute)).toEqual([479, 480, 1199, 1199]);
  });

  it('옛 아침 상태와 과거 기사 시각을 복구하면 새 자료와 같은 뉴스를 한 번만 정렬한다', () => {
    const direct = new World({ seed, calendar: new Calendar(startDate, holidays), events: createEventSource() });
    const saved = prepareChapterCheckpoints(market, holidays);
    const history = saved.history!;
    const old = structuredClone(saved);
    old.list = saved.list.map(c => direct.checkpoint(c.day));
    old.history!.format = 1;
    old.history!.days.forEach((d, i) => { d.news = direct.day(history.firstDay + i).news; });
    const upgraded = openChapterMarket(market, holidays, old);
    const current = openChapterMarket(market, holidays, saved);
    for (let i = history.firstDay; i < current.entryDay; i++) {
      expect(historyDay(upgraded.world, i)).toEqual(historyDay(current.world, i));
      expect(historyDay(current.world, i)!.news).toEqual(current.world.day(i).news);
    }
    expect(upgraded.world.day(upgraded.entryDay)).toEqual(current.world.day(current.entryDay));
  });

  it('시드·시작일·휴장표·자료 버전·진입일 또는 아침 번호가 맞지 않으면 거부한다', () => {
    const saved = prepareChapterCheckpoints(market, holidays);
    for (const [nextSeed, nextStart, nextHolidays] of [
      ['other', startDate, holidays],
      [seed, '2026-01-05', holidays],
      [seed, startDate, HOLIDAYS],
    ] as const) {
      const changed = { ...market, seed: nextSeed, startDate: nextStart };
      expect(() => openChapterMarket(changed, nextHolidays)).toThrow(/version/);
      changed.dataVersion = chapterMarketVersion(nextSeed, nextStart, nextHolidays);
      expect(() => openChapterMarket(changed, nextHolidays, saved)).toThrow(/checkpoint/);
    }
    expect(() => openChapterMarket({ ...market, entryDate: '2026-01-13' }, holidays, saved)).toThrow(/checkpoint/);
    for (const invalid of [{ ...saved, dataVersion: 'old' }, { ...saved, list: saved.list.slice(1) },
      { ...saved, list: [...saved.list].reverse() }]) {
      expect(() => openChapterMarket(market, holidays, invalid)).toThrow(/checkpoint/);
    }
    const history = saved.history!;
    for (const invalid of [{ ...history, dataVersion: 'old' }, { ...history, firstDay: 1 },
      { ...history, entryDate: startDate }, { ...history, days: history.days.slice(1) },
      { ...history, days: [...history.days].reverse() }]) {
      expect(() => openChapterMarket(market, holidays, { ...saved, history: invalid })).toThrow(/history/);
    }
    const day = history.days[0]!;
    const [id, stock] = Object.entries(day.stocks)[0]!;
    for (const badDay of [{ ...day, stocks: {} }, { ...day, news: {} },
      ...[stock.samples.slice(1), stock.samples.map(() => null)].map(samples =>
        ({ ...day, stocks: { ...day.stocks, [id]: { ...stock, samples } } }))]) {
      const invalid = JSON.parse(JSON.stringify({ ...saved, history: { ...history, days: [badDay, ...history.days.slice(1)] } }));
      expect(() => openChapterMarket(market, holidays, invalid)).toThrow(/history/);
    }
  });

  it('기존 저장은 기존 시세로 열고 새 장은 첫 주 위성 결과를 큰 등락으로 재현한다', () => {
    const { seed, startDate, entryDate } = FIRST_CHAPTER;
    const oldVersion = chapterMarketVersion(seed, startDate, HOLIDAYS);
    const newVersion = chapterMarketVersion(seed, startDate, HOLIDAYS, true);
    expect(oldVersion).not.toBe(newVersion);
    const oldMarket = { seed, startDate, entryDate, dataVersion: oldVersion };
    const newMarket = { ...oldMarket, dataVersion: newVersion };
    const { entryDay, world: old } = openChapterMarket(oldMarket, HOLIDAYS);
    const { world: revised } = openChapterMarket(newMarket, HOLIDAYS);
    const defaultWorld = new World({ seed, events: createEventSource(undefined, 'barClose') });
    const resultDay = entryDay + 2;
    expect(old.day(resultDay)).toEqual(defaultWorld.day(resultDay));
    const launch = revised.day(entryDay + 1).news.find(item => item.template === 'space-launch' && item.stock === 'byeolttong-sat');
    const outcome = revised.day(resultDay).news.find(item => item.story === launch?.story && item.stage === 'orbit');
    expect(launch?.tag).toBe('소문');
    expect(outcome?.tag).toBe('공식 발표');
    expect(outcome!.minute).toBeLessThan(TIME.regularClose);
    const quote = revised.day(resultDay).stocks['byeolttong-sat']!;
    const change = quote.regularClose / quote.base - 1;
    expect(change).toBeGreaterThanOrEqual(0.15);
    expect(change).toBeLessThanOrEqual(0.25);
    expect(quote.high).toBeLessThanOrEqual(quote.upper);
    expect(quote.low).toBeGreaterThanOrEqual(quote.lower);

    const shipped = prepareChapterCheckpoints(newMarket, HOLIDAYS);
    expect(openChapterMarket(newMarket, HOLIDAYS, shipped).world.day(resultDay)).toEqual(revised.day(resultDay));
    expect(() => openChapterMarket(oldMarket, HOLIDAYS, shipped)).toThrow(/checkpoint/);
  });

  it('시장 첫날은 아침 하나를 쓰고 닫힌 날짜와 잘못된 날짜는 거절한다', () => {
    const first = { ...market, entryDate: startDate };
    const saved = prepareChapterCheckpoints(first, holidays);
    expect(saved.list.map(c => c.day)).toEqual([0]);
    const { world } = openChapterMarket(first, holidays, saved);
    const stock = world.listedOn(startDate)[0]!;
    expect(world.price(stock.id, { day: 0, minute: TIME.wakeMinute })).toBe(stock.price);
    for (const entryDate of ['2026-01-01', '2026-01-09', '2026-01-10', '2026-02-30']) {
      expect(() => openChapterMarket({ ...market, entryDate }, holidays)).toThrow(RangeError);
    }
    const closed = '2026-01-09';
    expect(() => openChapterMarket({ ...market, startDate: closed, dataVersion: chapterMarketVersion(seed, closed, holidays) },
      holidays)).toThrow(/closed/);
  });
});

describe('29세 신규 시장의 AI 투자 사건', () => {
  const market = lifeMarkets[0]!;
  const previous = previousBalancedLifeMarkets[0]!;
  const template = AI_INVESTMENT_SHOCK.id;
  const dates = [
    ['2026-01-20', 10 * 60 + 20, 'order'],
    ['2026-01-22', 11 * 60 + 10, 'earnings'],
    ['2026-01-23', 13 * 60 + 20, 'cancelled'],
  ] as const;

  it('같은 이야기로 세 거래일의 충격과 다음 분 공개를 재생하며, 기존 시장과 체크포인트가 섞이지 않는다', () => {
    const { world, entryDay } = openChapterMarket(market, HOLIDAYS);
    const { world: baseline } = openChapterMarket(previous, HOLIDAYS);
    expect(previous.dataVersion).toBe('166e2-efc02c62ef752cc974847f28d65ecd88');
    expect(previousLifeMarkets[0]!.dataVersion).toBe('162c0-214dc80e6f4ca6b24ed404ddb2eb2f2b');
    expect(market.dataVersion).not.toBe(previous.dataVersion);
    expect(world.day(entryDay + 5)).toEqual(baseline.day(entryDay + 5));

    const seen = [];
    for (const [date, minute, stage] of dates) {
      const d = world.calendar.indexOf(date);
      const day = world.day(d);
      const [article] = day.news.filter(item => item.template === template);
      expect(article).toMatchObject({ date, minute: minute + 1, stage, template, tag: '공식 발표' });
      expect(article?.headline).toBe(stage === 'order' ? undefined : true);
      expect(day.impulses.some(i => i.kind === 'mood' && i.minute === minute && i.scope === 'stock' && i.stock === 'kkaebi-ai')).toBe(true);
      expect(baseline.day(d).news.some(item => item.template === template)).toBe(false);
      expect(day.stocks['mirae-chips']).toEqual(baseline.day(d).stocks['mirae-chips']);
      seen.push(article?.story);
    }
    expect(seen[0]).toBeDefined();
    expect(new Set(seen).size).toBe(1);
    expect([6, 8, 9].map(offset => world.calendar.dateOf(entryDay + offset))).toEqual(dates.map(([date]) => date));

    const later = { ...market, entryDate: dates[1][0] };
    const checkpoint = JSON.parse(JSON.stringify(prepareChapterCheckpoints(later, HOLIDAYS)));
    const restored = openChapterMarket(later, HOLIDAYS, checkpoint);
    expect(restored.world.day(restored.entryDay + 1)).toEqual(world.day(restored.entryDay + 1));
    expect(() => openChapterMarket({ ...previous, entryDate: later.entryDate }, HOLIDAYS, checkpoint)).toThrow(/checkpoint/);
    expect(nextLifeMarket(market, 1)).toEqual(lifeMarkets[1]);
    expect(nextLifeMarket(previous, 1)).toEqual(previousBalancedLifeMarkets[1]);
    expect(nextLifeMarket(previousLifeMarkets[0]!, 1)).toEqual(previousLifeMarkets[1]);
    expect(nextLifeMarket(candidateMarket, 1)).toEqual(previousLifeMarkets[1]);
    expect(lifeMarkets.slice(1)).toEqual(previousBalancedLifeMarkets.slice(1));
  });

  it('수주와 실적의 장중 주도 종목이 바뀌고 취소일은 종가까지 테마주의 낙폭이 더 크다', () => {
    const { world } = openChapterMarket(market, HOLIDAYS);
    const { world: baseline } = openChapterMarket(previous, HOLIDAYS);
    const comparison = 'saenggak-circuit';
    const representative = 'kkaebi-ai';
    const themeStock = 'robot-chingu';
    const changes = (date: string, minute: number, stock: string) => {
      const day = world.calendar.indexOf(date);
      const prices = world.day(day).stocks[stock]!;
      const previousPrices = baseline.day(day).stocks[stock]!;
      return {
        instant: world.price(stock, { day, minute: minute + 1 }) / world.price(stock, { day, minute }) - 1,
        closing: prices.regularClose / prices.base - 1,
        baseline: previousPrices.regularClose / previousPrices.base - 1,
        againstBaseline: prices.regularClose / previousPrices.regularClose - 1,
      };
    };
    const [order, earnings, cancelled] = dates;
    expect(changes(order[0], order[1], comparison).instant - changes(order[0], order[1], representative).instant).toBeGreaterThan(0.05);
    expect(changes(earnings[0], earnings[1], representative).instant - changes(earnings[0], earnings[1], comparison).instant).toBeGreaterThan(0.08);
    expect(changes(earnings[0], earnings[1], representative).closing).toBeGreaterThan(0);
    const kkaebi = changes(cancelled[0], cancelled[1], representative);
    const circuit = changes(cancelled[0], cancelled[1], comparison);
    const robot = changes(cancelled[0], cancelled[1], themeStock);
    expect(kkaebi.closing).toBeLessThanOrEqual(-0.20);
    expect(kkaebi.closing).toBeGreaterThanOrEqual(-0.30);
    expect(kkaebi.baseline - kkaebi.closing).toBeGreaterThan(0.15);
    expect(kkaebi.againstBaseline).toBeLessThan(0);
    expect(kkaebi.instant).toBeLessThan(-0.15);
    expect(circuit.closing).toBeLessThan(0);
    expect(circuit.closing - kkaebi.closing).toBeGreaterThan(0.10);
    expect(robot.closing).toBeLessThan(circuit.closing - 0.10);
  });
});
