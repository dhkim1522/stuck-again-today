import { describe, expect, it, vi } from 'vitest';
import { eventArtFor } from '../data/eventArt.ts';
import { EVENTS } from '../data/events.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets, previousBalancedLifeMarkets, previousLifeMarkets } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket, prepareChapterCheckpoints } from '../engine/chapterMarket.ts';
import { nextDailyStop } from '../engine/dailyStop.ts';
import type { NewsItem } from '../engine/events.ts';
import { newAccount, sync } from '../engine/player.ts';
import { chapterDayNews } from '../engine/shareholderStory.ts';
import { displayMarketArticle } from './marketArticle.ts';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const { dexOf, recordDex } = await import('./dex.ts');
const { newGame, world: legacyWorld } = await import('./game.ts');
const { latestNews, quote } = await import('./market.ts');
const { publishedDayNews, sourceDayNews } = await import('./marketNews.ts');
const { newsBetween, newsMove, recentNews } = await import('./news.ts');
const { eventImageUrl } = await import('./watercolor.ts');

const close = TIME.regularClose;
const publish = close + 1;
const suffix = ':market-close';
const findReports = (news: readonly NewsItem[]) => news.filter(item => item.id.endsWith(suffix));

describe('기존 시장 기사의 표시 문구', () => {
  it('기록된 과거 기사는 원문을 보존하고 뉴스 목록과 속보에 새 본문을 사용한다', () => {
    const market = { ...lifeMarkets[0]!, entryDate: '2026-01-30' };
    const saved = prepareChapterCheckpoints(market, HOLIDAYS);
    const { world } = openChapterMarket(market, HOLIDAYS, structuredClone(saved));
    const day = world.calendar.indexOf('2026-01-20');
    const original = saved.history!.days[day - saved.history!.firstDay]!.news
      .find(item => item.template === 'ev-subsidy' && item.stage === 'rumor')!;
    const adjusted = { ...original, body: '예산안 초안이 나왔다. 전기차 보조금이 늘었다는 말도, 줄었다는 말도 돈다.' };
    expect(original.body).toContain('새 나온 예산안');
    expect(recentNews({ day, minute: original.minute }, 1, world).flatMap(group => group.items))
      .toContainEqual({ day, item: adjusted });
    expect(newsBetween({ day, minute: original.minute - 1 }, { day, minute: original.minute }, world))
      .toContainEqual({ day, item: adjusted });
  });

  it('실제 상장 연기 기사에서 결과의 주체가 투자받은 AI 회사임을 밝힌다', () => {
    const { world } = openChapterMarket(lifeMarkets[0]!, HOLIDAYS);
    const day = world.calendar.indexOf('2026-02-26');
    const original = world.day(day).news.find(item => item.template === 'vc-ipo' && item.stage === 'delay')!;
    const adjusted = { ...original, title: '모험투자가 투자한 AI 회사, 상장 무기한 연기' };
    expect(sourceDayNews(world, day)).toContainEqual(adjusted);
    expect(latestNews('moheom-invest', { day, minute: original.minute }, world)?.item).toEqual(adjusted);
    expect(original.title).toBe('모험투자 투자사, 상장 무기한 연기');
  });

  it.each([
    ['튼튼백신', '튼튼백신이'],
    ['모험투자', '모험투자가'],
  ])('연구소 기사의 %s에 조사를 붙이고 같은 단계의 다른 기사를 그대로 표시한다', (name, subject) => {
    const stage = EVENTS.find(event => event.id === 'saga-stone')!.stages.clue!;
    const entry = (title: string) => ({ template: 'saga-stone', stage: 'clue', title: title.replace('{stock}', name) });
    expect(displayMarketArticle(entry(stage.title), name).title).toBe(`${subject} 투자한 연구소, "공중에 뜨는 돌" 영상`);
    const variant = entry(stage.versions![0]!.title);
    expect(displayMarketArticle(variant, name)).toBe(variant);
  });

  it('상장 첫날 공식 발표는 투자받은 회사의 상장 성과를 전한다', () => {
    const stage = EVENTS.find(event => event.id === 'vc-ipo')!.stages.ipo!;
    const article = { template: 'vc-ipo', stage: 'ipo', title: stage.title.replace('{stock}', '모험투자'), body: stage.body };
    expect(displayMarketArticle(article, '모험투자')).toEqual({
      ...article, title: '모험투자가 투자한 AI 회사, 큰나라 상장 첫날 두 배',
    });
  });
});

describe('결과가 발표된 거래일의 마감 보도', () => {
  const market = lifeMarkets[0]!;
  const { world } = openChapterMarket(market, HOLIDAYS);

  it.each([
    ['2026-01-29', 'woozu-elec', '2026-01-23-c2:lost', 468, 147_500, 133_800, 134_300, '13,700원(-9.3%) 내렸다', market],
    ['2026-02-27', 'robot-chingu', '2026-02-21-c0:signed', 571, 9_900, 12_410, 12_270, '2,510원(+25.4%) 올랐다', market],
    ['2026-02-27', 'robot-chingu', '2026-02-21-c0:signed', 571, 10_720, 13_440, 13_280, '2,720원(+25.4%) 올랐다', previousBalancedLifeMarkets[0]!],
  ] as const)('공개 시각 이후에만 표시하고 같은 날짜 %s의 정규장 종가를 인용한다', (date, stock, id, minute, base, price, after, move, settings) => {
    const { world, entryDay } = openChapterMarket(settings, HOLIDAYS);
    const day = world.calendar.indexOf(date);
    const before = { day, minute: close };
    const at = { day, minute: publish };
    const source = world.day(day).news.find(item => item.id === id)!;
    const listAt = (t: typeof at) => recentNews(t, 1, world).flatMap(group => group.items);

    expect(source).toMatchObject({ date, minute, stock });
    expect(findReports(listAt(before).map(entry => entry.item))).toEqual([]);
    expect(latestNews(stock, before, world)?.item.id).not.toBe(id + suffix);
    const [entry] = newsBetween(before, at, world).filter(e => e.item.id === id + suffix);
    expect(entry?.item).toMatchObject({
      title: expect.stringContaining(world.stocks.find(s => s.id === stock)!.name),
      body: expect.stringContaining(`종가는 ${price.toLocaleString('ko-KR')}원으로 전 거래일보다 ${move}.`),
      story: source.story, template: source.template, stage: source.stage, tag: '후속 보도', date, minute: publish, direction: 0, stock,
    });
    expect(latestNews(stock, at, world)?.item).toEqual(entry!.item);
    expect(listAt(at)).toContainEqual(entry);
    expect(listAt(at).map(e => e.item.id)).toContain(id);
    expect(newsBetween(at, { day, minute: publish + 1 }, world)).not.toContainEqual(entry);

    expect(world.day(day - 1).stocks[stock]?.regularClose).toBe(base);
    expect(quote(stock, at, world)).toMatchObject({ base, shown: price, change: price / base - 1 });
    expect(world.price(stock, { day, minute: TIME.afterClose })).toBe(after);
    expect(newsMove(entry!, at, world).change).toBe(price / base - 1);
    expect(chapterDayNews(world, day).some(item => item.id === id + suffix)).toBe(false);

    const account = newAccount(world, market.entryDate);
    account.lifeEventAge = 29;
    account.firstDayDinner = true;
    account.watch = [stock];
    sync(account, world, before);
    expect(account.startDay).toBe(entryDay);
    for (const storySet of [1, 2, 3, 4] as const) {
      const stop = nextDailyStop(account, world, before, { day: day + 3, minute: TIME.afterClose }, [], storySet);
      expect(stop?.at.minute).toBeGreaterThan(publish);
    }
  });

  it('장 마감 시각 또는 그 뒤, 휴장일, 소문에는 후속 보도를 만들지 않는다', () => {
    const day = world.calendar.indexOf('2026-01-26');
    const sample = world.day(world.calendar.indexOf('2026-01-29')).news.find(n => n.stage === 'lost' && n.template === 'memory-supply')!;
    const marketDay = world.day(day);
    const items: NewsItem[] = [
      { ...sample, id: 'weekend', story: 'weekend', date: '2026-01-25', minute: close - 20 },
      { ...sample, id: 'close', story: 'close', date: marketDay.date, minute: close },
      { ...sample, id: 'after', story: 'after', date: marketDay.date, minute: close + 2 },
      { ...sample, id: 'rumor', story: 'rumor', date: marketDay.date, minute: close - 20, stage: 'rumor', tag: '소문' },
    ];
    const original = world.day.bind(world);
    const days = vi.spyOn(world, 'day').mockImplementation(n => n === day ? { ...marketDay, news: items } : original(n));
    try {
      expect(publishedDayNews(world, day)).toEqual(items);
      expect(findReports(publishedDayNews(world, day + 1)).some(item => items.some(n => n.story === item.story))).toBe(false);
      const lateNatural = world.calendar.indexOf('2026-01-14');
      expect(publishedDayNews(world, lateNatural)).toContainEqual(expect.objectContaining({ id: '2026-01-12-c3:signed', minute: 1466 }));
      expect(findReports(publishedDayNews(world, lateNatural)).map(item => item.story)).not.toContain('2026-01-12-c3');
    } finally {
      days.mockRestore();
    }
  });

  it('이전 형식으로 시작한 시장과 분봉 요약을 모은 시장에서도 같은 기사와 종가를 읽는다', () => {
    const previous = { ...previousLifeMarkets[0]!, entryDate: '2026-01-30' };
    const checkpoints = prepareChapterCheckpoints(previous, HOLIDAYS);
    const restored = openChapterMarket(previous, HOLIDAYS, structuredClone(checkpoints));
    const { world: old } = openChapterMarket(previous, HOLIDAYS);
    const day = old.calendar.indexOf('2026-01-29');
    const expected = findReports(publishedDayNews(old, day));
    expect(expected).toHaveLength(1);
    const engineDay = vi.spyOn(restored.world, 'day');
    expect(findReports(publishedDayNews(restored.world, day))).toEqual(expected);
    expect(engineDay).not.toHaveBeenCalled();
    expect(restored.world.checkpoint(restored.entryDay)).toEqual(checkpoints.list.at(-1));
  });
});

describe('네 가지 결과의 기사와 그림', () => {
  it.each([
    ['memory-supply', 'signed', 'mirae-chips', 'memoryShipment', 9_800, 1, '200원(-2.0%) 내렸다'],
    ['memory-supply', 'lost', 'woozu-elec', 'memoryReturn', 10_500, -1, '500원(+5.0%) 올랐다'],
    ['robot-order', 'signed', 'robot-chingu', 'robotFleet', 10_000, 1, '보합(0.0%)'],
    ['robot-order', 'test', 'robot-chingu', 'robotTrialReturn', 9_500, -1, '500원(-5.0%) 내렸다'],
  ] as const)('%s %s는 한 편을 보도하고 도감에 같은 결말을 한 번만 기록한다', (template, stage, stock, scene, regularClose, direction, move) => {
    const day = 3;
    const snapshot = legacyWorld.day(day);
    const source: NewsItem = {
      id: 'story:' + stage, story: 'story', template, stage, stock, layer: 'company', sectors: ['semi'],
      tag: stage === 'test' ? '해명' : '공식 발표', date: snapshot.date, minute: close - 10,
      title: '결과', body: '사건 결과', direction,
    };
    const daySpy = vi.spyOn(legacyWorld, 'day').mockReturnValue({
      ...snapshot,
      news: [source, { ...source, id: 'duplicate:' + stage }],
      stocks: { ...snapshot.stocks, [stock]: { ...snapshot.stocks[stock]!, base: 10_000, regularClose } },
    });
    try {
      const reports = findReports(publishedDayNews(legacyWorld, day));
      expect(reports).toHaveLength(1);
      const item = reports[0]!;
      expect(item).toMatchObject({ stock, stage, template, story: 'story', direction: 0 });
      expect(item.body).toContain(move);
      expect(item.body).not.toMatch(/[{}]/);
      const art = eventArtFor(item.template, item.stage);
      expect(art).toMatchObject({ scene, alt: expect.any(String) });
      expect(eventImageUrl(scene)).toBeTruthy();
      expect(eventArtFor(template, 'rumor')?.scene).toBe(template === 'memory-supply' ? 'heatCam' : 'robotNight');
      const game = newGame('검수', snapshot.date, legacyWorld);
      recordDex(game, { day, item: source });
      recordDex(game, { day, item });
      expect(Object.keys(dexOf(game))).toEqual([template]);
      expect(dexOf(game)[template]?.endings).toEqual([stage]);
    } finally {
      daySpy.mockRestore();
    }
  });
});
