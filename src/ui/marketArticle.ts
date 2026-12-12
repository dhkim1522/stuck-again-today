import { MARKET_ARTICLE_COPY } from '../data/marketArticleCopy.ts';
import type { NewsItem } from '../engine/events.ts';
import type { GameWorld } from '../engine/player.ts';
import { josa } from './format.ts';

type Article = Pick<NewsItem, 'template' | 'stage' | 'title'> & Partial<Pick<NewsItem, 'body'>>;

export function displayMarketArticle<T extends Article>(article: T, stockName?: string): T {
  const copy = MARKET_ARTICLE_COPY[`${article.template}:${article.stage}`];
  if (!copy) return article;
  const title = stockName && copy.title &&
    (!copy.originalTitle || article.title === copy.originalTitle.replaceAll('{stock}', stockName))
    ? copy.title.replaceAll('{stock}{이/가}', josa(stockName, '이', '가'))
    : article.title;
  const body = copy.body ?? article.body;
  if (title === article.title && body === article.body) return article;
  return { ...article, title, ...(body !== undefined && { body }) };
}

export function displayMarketNews(item: NewsItem, world: GameWorld): NewsItem {
  const stockName = item.stock ? world.stocks.find(stock => stock.id === item.stock)?.name : undefined;
  return displayMarketArticle(item, stockName);
}
