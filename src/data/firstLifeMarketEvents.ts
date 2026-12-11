import type { ScheduledEventStart } from '../engine/events.ts';
import { AI_INVESTMENT_SHOCK } from './aiInvestmentShock.ts';
import type { EventTemplate } from './events.ts';

/** 새 29세 시장에 함께 적용하는 예약 이벤트 정의와 일정. */
export const FIRST_LIFE_MARKET_EVENTS: {
  templates: readonly EventTemplate[];
  schedule: readonly ScheduledEventStart[];
} = {
  templates: [AI_INVESTMENT_SHOCK],
  schedule: [
    { template: AI_INVESTMENT_SHOCK.id, date: '2026-01-20', minute: 10 * 60 + 20 },
  ],
};
