import type { EventImpact } from './events.ts';
import { LIFE_REGIME_NEWS } from './lifeRegimeNews.ts';

export type LifeRegime = keyof typeof LIFE_REGIME_NEWS;
export const LIFE_REGIME_IMPACTS: Record<LifeRegime, EventImpact> = {
  boom: { market: 0.24, sectors: { consumer: 0.10, battery: 0.09 } },
  recession: { market: -0.22, sectors: { travel: -0.13, consumer: -0.06 } },
  industry: { market: 0.055, sectors: { semi: 0.28, platform: 0.15, battery: 0.10 } },
  crisis: { market: -0.32, sectors: { finance: -0.22, travel: -0.09 } },
  flat: {},
  mania: { market: 0.22, sectors: { finance: 0.13, bio: 0.12, platform: 0.14 } },
};

export const REGIME_TIMING = {
  firstDay: [3, 70], secondDay: [124, 180], duration: [12, 36], strength: [0.7, 1.4],
  minute: [545, 875], initialReaction: 0.28, flatMoodScale: 0.25,
} as const;

// 계약·실적처럼 계절이나 달력상의 공개 기한에 묶이지 않은 연재만 거래일을 옮긴다.
export const MOVABLE_LIFE_SERIES = new Set([
  'funding-cost', 'credit-crunch', 'travel-reopening', 'export-permits', 'oil-supply-shock',
  'index-inclusion', 'fund-liquidation', 'ad-budget-shift', 'ai-investment-shock',
]);
export const LIFE_SERIES_SELECTION = { include: 0.76, moveDays: 4, openingMinute: [496, 525] } as const;
