import type { GameTime } from './clock.ts';
import type { BlindDateOption, BlindDateStep } from './blindDateWindows.ts';
import type { CareerChoice } from './careerStory.ts';
import type { BundleChoice, BundleStep } from './lifeStoryBundle.ts';

/** Increment when cash, clock, or settlement rules change. Market fingerprints are separate. */
export const LIFE_RULESET = 'life-cash-annual-v1';

export type LifeInput =
  | { kind: 'start'; speed: number }
  | { kind: 'work' | 'sleep' | 'skip'; at: GameTime }
  | { kind: 'speed'; at: GameTime; speed: number }
  | { kind: 'buy' | 'sell'; at: GameTime; stock: string; qty: number }
  | { kind: 'card'; at: GameTime; key: string; pick: 0 | 1 }
  | { kind: 'fork'; at: GameTime; id: string; pick: 'yes' | 'no' }
  | { kind: 'story'; at: GameTime; step: BlindDateStep; accept: boolean }
  | { kind: 'story'; at: GameTime; step: BlindDateStep; option: BlindDateOption }
  | { kind: 'career'; at: GameTime; choice: CareerChoice }
  | { kind: 'bundle'; at: GameTime; step: BundleStep; choice: BundleChoice }
  | { kind: 'settle'; at: GameTime; expectedCash: number };

export interface LifeEnrollment {
  runId: string;
  token: string;
}
