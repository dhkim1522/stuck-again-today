import type { CharacterId } from './characters.ts';

export const DELISTING_RULES = {
  // 한 판에서 실제로 거래가 끝나는 기업 수의 가중치.
  exitCounts: [7, 28, 43, 22],
  reviewChance: 0.67,
  reviveChance: 0.46,
  warningOffset: [5, 205],
  riskDelay: 2,
  reviewDays: [4, 8],
  exitDelay: 2,
  risk: {
    defensive: 0.35, bluechip: 0.45, cyclical: 1.15, growth: 1.25, theme: 2.3, dream: 4, penny: 5,
  } satisfies Record<CharacterId, number>,
  // 금액이 아닌 로그 가격에 반영되는 심리 및 가치 변화량.
  reactions: {
    warning: { mood: -0.10, value: -0.07, days: 4 },
    risk: { mood: -0.12, value: -0.08, days: 3 },
    decision: { mood: -0.22, value: -0.46, days: 3 },
    revive: { mood: 0.15, value: 0.03, days: 3 },
    clear: { mood: 0.12, value: 0.07, days: 2 },
  },
} as const;
