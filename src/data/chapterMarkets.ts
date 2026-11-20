import { TIME } from './time.ts';

/** 현행 달력으로 다음 장 복구를 검수할 때만 쓰는 시장 후보. */
export const ARRIVAL_TEST_MARKET = {
  seed: TIME.worldSeed,
  startDate: TIME.startDate,
  entryDate: '2029-01-12',
} as const;
