import { TIME } from '../data/time.ts';
import type { GameTime } from './clock.ts';
import type { ChapterProgress } from './chapterProgress.ts';

export const LIFE_AGES = [29, 35, 45, 55, 67] as const;

export interface LifeFact {
  id: string;
  storyId: string;
  personId?: string;
  kind: 'choice' | 'activity' | 'result';
  chapter: number;
  age: number;
  date: string;
  text: string;
}

export interface CompletedLife {
  runId: string;
  name: string;
  completedAt?: number;
  chapters: { chapter: number; age: number; date: string; startCash: number; investmentProfit: number; endCash: number }[];
  facts: LifeFact[];
  finalCash: number;
}

export function chapterDeadline(startDay: number): GameTime {
  return { day: startDay + 9, minute: TIME.afterClose };
}

export function completedLife(progress: ChapterProgress, name: string): CompletedLife | undefined {
  if (progress.phase !== 'choice' || progress.chapter !== LIFE_AGES.length || !progress.facts) return;
  const chapters = progress.history.map(h => ({ chapter: h.chapter, age: h.age, date: h.date, startCash: h.startCash,
    investmentProfit: h.realized ?? h.quote.realized, endCash: h.quote.cashAfter }));
  chapters.push({ chapter: progress.chapter, age: progress.age, date: progress.settlement.date, startCash: progress.startCash,
    investmentProfit: (progress.account.realized ?? 0) - (progress.account.credit?.interest ?? 0), endCash: progress.account.cash });
  return structuredClone({ runId: progress.runId, name, completedAt: progress.settlement.completedAt, chapters, facts: progress.facts, finalCash: progress.account.cash });
}
