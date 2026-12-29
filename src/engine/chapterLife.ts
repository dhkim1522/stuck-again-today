import { TIME } from '../data/time.ts';
import { dateToEpochDay, type Calendar } from './calendar.ts';
import type { GameTime } from './clock.ts';
import type { ChapterProgress } from './chapterProgress.ts';
import type { RecoveryState } from './recovery.ts';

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
  recovery?: Pick<RecoveryState, 'events' | 'phase'>;
  finalCash: number;
  /** life-v3 시장으로 끝낸 판. 예전 기록에는 없어 기존 엔딩 문장을 쓴다. */
  newStory?: true;
}

/** 첫 거래일의 1주년 직전 마지막 거래일, 애프터장 마감 시각. */
export function chapterDeadline(calendar: Calendar, startDay: number): GameTime {
  const date = new Date(calendar.dateOf(startDay));
  const month = date.getUTCMonth();
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  // 2월 29일에 시작했다면 그다음 해 2월의 마지막 날이 1주년이다.
  if (date.getUTCMonth() !== month) date.setUTCDate(0);
  const anniversary = dateToEpochDay(date.toISOString().slice(0, 10));
  let day = startDay;
  while (calendar.epochDayOf(day + 1) < anniversary) day++;
  return { day, minute: TIME.afterClose };
}

export function completedLife(progress: ChapterProgress, name: string): CompletedLife | undefined {
  if (progress.phase !== 'choice' || progress.chapter !== LIFE_AGES.length || !progress.facts) return;
  const chapters = progress.history.map(h => ({ chapter: h.chapter, age: h.age, date: h.date, startCash: h.startCash,
    investmentProfit: h.realized ?? h.quote.realized, endCash: h.quote.cashAfter }));
  chapters.push({ chapter: progress.chapter, age: progress.age, date: progress.settlement.date, startCash: progress.startCash,
    investmentProfit: (progress.account.realized ?? 0) - (progress.account.credit?.interest ?? 0), endCash: progress.account.cash });
  const recovery = progress.account.recovery;
  return structuredClone({ runId: progress.runId, name, completedAt: progress.settlement.completedAt, chapters, facts: progress.facts,
    finalCash: progress.account.cash, ...(recovery && { recovery: { events: recovery.events, phase: recovery.phase } }),
    ...(/^life-v3:/.test(progress.market.seed) && { newStory: true as const }) });
}
