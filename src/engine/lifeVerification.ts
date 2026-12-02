import type { RaceChoice } from '../data/weekendRace.ts';
import type { TIME } from '../data/time.ts';
import type { GameTime } from './clock.ts';
import type { BlindDateOption, BlindDateStep } from './blindDateWindows.ts';
import type { CareerChoice } from './careerStory.ts';
import type { BundleChoice, BundleStep } from './lifeStoryBundle.ts';

/** Cash and settlement ruleset for comparable rankings. Clock rates are versioned per run. */
export const LIFE_RULESET = 'life-cash-annual-v1';
export const CURRENT_LIFE_STORY_SET = 4;

export type LifeStorySet = 1 | 2 | 3 | typeof CURRENT_LIFE_STORY_SET;

export type LifeInput =
  | { kind: 'start'; speed: number; msPerMinute?: typeof TIME.chapterMsPerGameMinuteAt1x }
  | { kind: 'clockUpgrade'; at: GameTime }
  | { kind: 'work' | 'skip'; at: GameTime }
  | { kind: 'sleep'; at: GameTime; weekendAlternative?: true }
  | { kind: 'dailyStop'; at: GameTime; watch: string[]; storySet?: Exclude<LifeStorySet, 1> }
  | { kind: 'speed'; at: GameTime; speed: number }
  | { kind: 'buy' | 'sell'; at: GameTime; stock: string; qty: number }
  | { kind: 'card'; at: GameTime; key: string; pick: 0 | 1 }
  | { kind: 'fork'; at: GameTime; id: string; pick: 'yes' | 'no' }
  | { kind: 'story'; at: GameTime; step: BlindDateStep; accept: boolean }
  | { kind: 'story'; at: GameTime; step: BlindDateStep; accept: false; weekendAlternative: true }
  | { kind: 'story'; at: GameTime; step: BlindDateStep; option: BlindDateOption }
  | { kind: 'career'; at: GameTime; choice: CareerChoice }
  | { kind: 'bundle'; at: GameTime; step: BundleStep; choice: BundleChoice }
  | { kind: 'race'; at: GameTime; choice: RaceChoice }
  | { kind: 'designatedDrive'; at: GameTime }
  | { kind: 'settle'; at: GameTime; expectedCash: number };

export interface LifeEnrollment {
  runId: string;
  token: string;
}
