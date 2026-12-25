// 결산 「오늘 있었던 일」에 넣을 기사.
// 오늘 나온 머리기사·시장 전체·가진 종목 기사에, 직전 결산(직전 거래일 20:00) 뒤 오늘 0시 전까지 나온 가진 종목 기사를 더한다.
// 밤 기사로 다음 날 값이 움직여도 그날 결산에서 까닭을 읽을 수 있게 한다. 줄이 모자라면 가진 종목 기사가 남도록 앞에 둔다.

import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import type { NewsItem } from '../engine/events.ts';
import type { GameWorld } from '../engine/player.ts';
import { stockOf } from './market.ts';
import { recentNews } from './news.ts';
import { detailedNewsAffectsStock } from './newsImpact.ts';

/** 그 종목 자체의 기사인지 (업종·시장 전체 기사는 아니다) */
function aboutHeld(item: NewsItem, held: ReadonlySet<string>): boolean {
  if (item.stock && held.has(item.stock)) return true;
  return !!item.impact && [...held].some(id => Object.hasOwn(item.impact!.stocks, id));
}

/** afterLastSettlement: 직전 거래일에도 결산을 봤으면 true (장 첫날은 그 전 밤을 겪지 않았다) */
export function settlementNews(
  world: GameWorld, t: GameTime, date: string, held: ReadonlySet<string>, afterLastSettlement: boolean,
): NewsItem[] {
  const own: NewsItem[] = [];
  const others: NewsItem[] = [];
  const previous = afterLastSettlement && t.day > 0 ? world.calendar.dateOf(t.day - 1) : undefined;
  for (const g of recentNews(t, previous ? 2 : 1, world)) {
    for (const { item, day } of g.items) {
      if (g.date === date && day === t.day) {
        const { impact } = item;
        const relevant = impact
          ? impact.market || [...held].some(id => detailedNewsAffectsStock(impact, stockOf(id)))
          : (item.stock && held.has(item.stock)) || item.layer === 'macro';
        if (item.headline || relevant) (aboutHeld(item, held) ? own : others).push(item);
        continue;
      }
      if (!previous || g.date > date || !aboutHeld(item, held)) continue;
      // 직전 거래일 결산(20:00)까지 나온 기사는 그 결산에서 이미 봤다. 그 뒤의 밤 기사와 쉬는 날 기사만 넣는다
      const afterThatSettlement = day === t.day || (item.date === previous && item.minute > TIME.afterClose);
      if (afterThatSettlement) own.push(item);
    }
  }
  return [...own, ...others];
}
