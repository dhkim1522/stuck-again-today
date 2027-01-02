import type { EmploymentAction } from './employment.ts';
import type { SideJobKind } from '../data/sideJobs.ts';
import type { WardrobeShopItemId } from '../data/wardrobeShop.ts';
import type { RaceChoice } from '../data/weekendRace.ts';
import type { TIME } from '../data/time.ts';
import type { GameTime } from './clock.ts';
import type { BlindDateOption, BlindDateStep } from './blindDateWindows.ts';
import type { CareerChoice } from './careerStory.ts';
import type { BundleChoice, BundleStep } from './lifeStoryBundle.ts';
import type { LunchChoice } from './lunchBet.ts';
import type { SoldMateChoice } from '../data/stories/soldStockMate.ts';

/** Cash and settlement ruleset for comparable rankings. Clock rates are versioned per run. */
export const LIFE_RULESET = 'life-cash-annual-v1';
export const CURRENT_LIFE_MARKET_GENERATOR = 'seeded-v3';
export const CURRENT_LIFE_STORY_SET = 5;

export type LifeStorySet = 1 | 2 | 3 | 4 | 5;

export type LifeInput =
  | { kind: 'start'; speed: number; msPerMinute?: typeof TIME.chapterMsPerGameMinuteAt1x }
  | { kind: 'clockUpgrade'; at: GameTime }
  | { kind: 'work' | 'skip'; at: GameTime }
  // nightStory: 새 판에서 그날 밤 이야기 카드 시각까지만 간 잠자기(engine/dailyStop.ts nightStoryStop). 주말 선택과 함께 오지 않는다
  | { kind: 'sleep'; at: GameTime; weekendAlternative?: true; nightStory?: true }
  | { kind: 'dailyStop'; at: GameTime; watch: string[]; storySet?: 2 | 3 | 4 }
  | { kind: 'dailyStop'; at: GameTime; watch: string[]; storySet: 5; legacyReunionMissed?: true }
  // 지켜보기(새 판): 그날 다음 멈춤(dailyStop) 전까지 to로 넘긴다. 화면을 눌러 멈췄거나 급등락이면 그 전에 선다(ui/watch.ts)
  | { kind: 'watch'; at: GameTime; to: GameTime; watch: string[]; legacyReunionMissed?: true }
  | { kind: 'speed'; at: GameTime; speed: number; migration?: never }
  | { kind: 'speed'; at: GameTime; speed: 2; migration: true }
  | { kind: 'buy'; at: GameTime; stock: string; qty: number; pay?: 'credit' }
  | { kind: 'sell'; at: GameTime; stock: string; qty: number }
  | { kind: 'wardrobePurchase'; at: GameTime; item: WardrobeShopItemId }
  | { kind: 'card'; at: GameTime; key: string; pick: 0 | 1 }
  | { kind: 'fork'; at: GameTime; id: string; pick: 'yes' | 'no' }
  | { kind: 'story'; at: GameTime; step: BlindDateStep; accept: boolean }
  | { kind: 'story'; at: GameTime; step: BlindDateStep; accept: false; weekendAlternative: true }
  | { kind: 'story'; at: GameTime; step: BlindDateStep; option: BlindDateOption }
  | { kind: 'employment'; at: GameTime; action: EmploymentAction }
  | { kind: 'career'; at: GameTime; choice: CareerChoice }
  | { kind: 'bundle'; at: GameTime; step: BundleStep; choice: BundleChoice; storySet?: 5 }
  | { kind: 'race'; at: GameTime; choice: RaceChoice }
  | { kind: 'lunch'; at: GameTime; choice: LunchChoice }
  | { kind: 'soldMate'; at: GameTime; choice: SoldMateChoice }
  | { kind: 'recoveryClose' | 'budgetWeek'; at: GameTime }
  | { kind: 'beginSideJob'; at: GameTime; job: SideJobKind }
  | { kind: 'finishSideJob'; at: GameTime; elapsedMs: number }
  | { kind: SideJobKind; at: GameTime; animated?: true }
  | { kind: 'settle'; at: GameTime; expectedCash: number };

export interface LifeEnrollment {
  runId: string;
  token: string;
  runSeed: string;
}
