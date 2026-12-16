import type { AchievementDefinition, AchievementReward, AchievementStage } from '../data/achievements.ts';

export interface AchievementProgress {
  achievement: string;
  version: number;
  points: number;
  contributions: Record<string, string>;
  issuedStages: string[];
}

export type AchievementState = Record<string, AchievementProgress>;

export class AchievementBook {
  constructor(private readonly state: AchievementState) {}

  contribute<Reward extends AchievementReward>(
    definition: AchievementDefinition<Reward>, kind: string, id: string,
  ): readonly AchievementStage<Reward>[] {
    if (!Object.hasOwn(definition.contributions, kind)) return [];
    const key = `${definition.id}:${definition.version}`;
    const progress = this.state[key] ??= {
      achievement: definition.id,
      version: definition.version,
      points: 0,
      contributions: {},
      issuedStages: [],
    };
    if (Object.hasOwn(progress.contributions, id)) return [];
    Object.defineProperty(progress.contributions, id, { value: kind, enumerable: true, writable: true, configurable: true });
    progress.points += definition.contributions[kind]!;
    const earned = definition.stages.filter(stage =>
      progress.points >= stage.threshold && !progress.issuedStages.includes(stage.id));
    progress.issuedStages.push(...earned.map(stage => stage.id));
    return earned;
  }
}
