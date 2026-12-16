export interface AchievementReward {
  type: string;
}

export interface AchievementStage<Reward extends AchievementReward = AchievementReward> {
  id: string;
  threshold: number;
  reward: Reward;
}

export interface AchievementDefinition<Reward extends AchievementReward = AchievementReward> {
  id: string;
  version: number;
  contributions: Readonly<Record<string, number>>;
  stages: readonly AchievementStage<Reward>[];
}

export interface CareerScoutReward extends AchievementReward {
  type: 'career-scout';
  employerIndex: number;
}

export const CAREER_ACHIEVEMENT = {
  id: 'career-performance',
  version: 1,
  contributions: { audit: 20, collaboration: 20, improvement: 20, overtime: 5, weekendWork: 10 },
  stages: [
    { id: 'first-scout', threshold: 100, reward: { type: 'career-scout', employerIndex: 0 } },
    { id: 'second-scout', threshold: 300, reward: { type: 'career-scout', employerIndex: 1 } },
    { id: 'third-scout', threshold: 600, reward: { type: 'career-scout', employerIndex: 2 } },
  ],
} as const satisfies AchievementDefinition<CareerScoutReward>;

export type CareerContribution = keyof typeof CAREER_ACHIEVEMENT.contributions;
