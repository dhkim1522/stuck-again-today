import type { ScheduledEventStart } from '../engine/events.ts';
import type { EventTemplate } from './events.ts';

export interface LifeMarketSeriesEvents {
  templates: readonly EventTemplate[];
  schedule: readonly ScheduledEventStart[];
  closures: readonly { date: string; name: string }[];
}

/** 29세부터 67세까지 장마다 추가되는 사건, 일정, 거래소 임시 휴장 자료. */
export const LIFE_MARKET_SERIES_EVENTS: readonly [
  LifeMarketSeriesEvents, LifeMarketSeriesEvents, LifeMarketSeriesEvents, LifeMarketSeriesEvents, LifeMarketSeriesEvents,
] = [
  { templates: [], schedule: [], closures: [] },
  { templates: [], schedule: [], closures: [] },
  { templates: [], schedule: [], closures: [] },
  { templates: [], schedule: [], closures: [] },
  { templates: [], schedule: [], closures: [] },
];
