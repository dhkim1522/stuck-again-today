import { TIME } from './time.ts';

/** 첫 장의 로컬 플레이 검수에 쓰는 후보값. */
export const FIRST_CHAPTER = {
  age: 29,
  target: 5_020_000,
  entryDate: '2026-01-12',
  seed: TIME.worldSeed,
  startDate: TIME.startDate,
} as const;
