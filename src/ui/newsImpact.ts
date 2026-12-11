import type { StockDef } from '../data/stocks.ts';
import type { NewsItem } from '../engine/events.ts';

/** 단계별 영향표가 공개한 실제 범위. 일반 기사는 각 화면의 기존 관련 기준을 쓴다. */
export function detailedNewsAffectsStock(impact: NonNullable<NewsItem['impact']>, stock: StockDef): boolean {
  return Object.hasOwn(impact.stocks, stock.id) || impact.sectors.includes(stock.sector) || impact.market;
}

export function primaryNewsStock(item: NewsItem): string | undefined {
  return item.stock ?? Object.keys(item.impact?.stocks ?? {})[0];
}
