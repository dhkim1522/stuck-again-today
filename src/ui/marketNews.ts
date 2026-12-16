import { MARKET_CLOSE_COPY, MARKET_CLOSE_MOVE_COPY } from '../data/marketCloseCopy.ts';
import { TIME } from '../data/time.ts';
import type { NewsItem } from '../engine/events.ts';
import { historyDay } from '../engine/marketHistory.ts';
import type { GameWorld } from '../engine/player.ts';
import { chapterDayNews } from '../engine/shareholderStory.ts';
import { calendarDateTime, pct, won } from './format.ts';
import { displayMarketNews } from './marketArticle.ts';

const publicationMinute = TIME.regularClose + 1;

/** For the player's archive, compare calendar times rather than the trading day that hosts an article. */
export function isChapterArticleVisible(item: NewsItem, chapterDate: string, now: { date: string; minute: number }): boolean {
  const published = calendarDateTime(item.date, item.minute);
  return published.date >= chapterDate &&
    (published.date < now.date || (published.date === now.date && published.minute <= now.minute));
}

/** 원 기사와 주주 공시를 읽는 화면에서 쓰는 기사. 마감 후속 보도는 이 목록에 합성하지 않는다. */
export function sourceDayNews(
  world: GameWorld, day: number, news = (historyDay(world, day) ?? world.day(day)).news,
): readonly NewsItem[] {
  return chapterDayNews(world, day, news).map(item => displayMarketNews(item, world));
}

/** 기사 화면의 공개 목록. 거래·계좌 검증은 기존 시장 기사로 같은 상태를 재생한다. */
export function publishedDayNews(world: GameWorld, day: number, through = Infinity): readonly NewsItem[] {
  const market = historyDay(world, day) ?? world.day(day);
  const { date } = market;
  const published = sourceDayNews(world, day, market.news)
    .filter(item => item.date < date || (item.date === date && item.minute <= through));
  if (through < publicationMinute || day === 0) return published;

  const reports = new Map<string, NewsItem>();
  for (const source of market.news) {
    const copy = MARKET_CLOSE_COPY[source.template]?.[source.stage];
    if (!copy || !source.stock || source.date !== date || source.minute >= TIME.regularClose || reports.has(source.story)) continue;
    const stock = world.stocks.find(({ id }) => id === source.stock);
    const prices = market.stocks[source.stock];
    if (!stock || !prices || (stock.since && stock.since > world.calendar.dateOf(day - 1))) continue;

    const { base, regularClose } = prices;
    const delta = regularClose - base;
    const move = MARKET_CLOSE_MOVE_COPY[delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat']
      .replace('{close}', won(regularClose))
      .replace('{delta}', won(Math.abs(delta)))
      .replace('{change}', pct(regularClose / base - 1));
    reports.set(source.story, {
      ...source,
      id: `${source.id}:market-close`,
      tag: '후속 보도',
      minute: publicationMinute,
      title: copy.title.replaceAll('{stock}', stock.name),
      body: `${copy.lead} ${move}`,
      direction: 0,
    });
  }
  if (!reports.size) return published;
  return [...published, ...reports.values()].sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute);
}
