// 2.0 신규 플레이의 종목별 주가 보정. 기존 시장 버전의 수치는 characters.ts에 있다.
import type { Character, CharacterId } from './characters.ts';

interface VolatilityCharacter extends Partial<Character> {
  /** 일반 기업 소식의 심리 충격 배율과 로그 가격 기준 최대 폭 */
  shockScale: number;
  shockCap: number;
}

export const CHAPTER_VOLATILITY = {
  characters: {
    defensive: { moodSd: 0.012, shockScale: 3.4, shockCap: 0.065 },
    bluechip: { moodSd: 0.017, shockScale: 3.4, shockCap: 0.085 },
    cyclical: { moodSd: 0.028, shockScale: 2.1, shockCap: 0.12 },
    growth: { moodSd: 0.045, shockScale: 2.2, shockCap: 0.135 },
    theme: { moodSd: 0.066, pumpChance: 1 / 320, pumpRise: [0.08, 0.18], shockScale: 1.35, shockCap: 0.22 },
    dream: { moodSd: 0.083, pumpChance: 1 / 430, pumpRise: [0.08, 0.18], shockScale: 1.4, shockCap: 0.24 },
    penny: { moodSd: 0.052, pumpChance: 1 / 140, pumpRise: [0.09, 0.16], shockScale: 0.8, shockCap: 0.07 },
  } satisfies Record<CharacterId, VolatilityCharacter>,
  stockMoodHalfLife: 1.5,
  pumpVolBoost: 1.35,
  /** 발표 결과를 단기에 강하게 반영할 기업 사건 */
  decisive: {
    dream: ['space-launch', 'clinical', 'gene-export', 'stemcell-approval', 'quantum-demo', 'air-taxi-flight', 'oil-discovery', 'solid-state-demo'],
    theme: ['ai-assistant', 'robot-order', 'hydrogen-plan', 'peace-hotline', 'epidemic-order', 'political-theme', 'idol-debut', 'sns-challenge', 'charger-mandate'],
  },
  /** 기업의 핵심 기술을 실전에서 검증하는 위성 발사에는 반응을 더한다. */
  decisiveBoost: { 'space-launch': 0.065 } as Readonly<Record<string, number>>,
  decisiveShock: { theme: [0.19, 0.27], dream: [0.23, 0.35] },
} as const;

/** 새 생애 시장의 단기 종목 심리 반감기(거래일). */
export const RECOVERY_STOCK_MOOD_HALF_LIFE = 6;
