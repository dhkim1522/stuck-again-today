// 67세 완주 기록에서 엔딩 장면과 「내 주식 인생」 카드가 함께 쓰는 값. 캔버스 없이 계산만 한다.
import type { CompletedLife } from '../engine/chapterLife.ts';
import { won } from './format.ts';
import { lifeStoryEnding, ordinaryEndingMemory } from './lifeStoryEnding.ts';
import { recoveryEnding } from './recoveryMemories.ts';

/** 마지막 아침의 한 줄. 평범한 아침이면 빚과 회복의 끝을 대신 남긴다 */
export function endingMemory(record: CompletedLife): { memory?: string; financialMemory?: string } {
  const lifeMemory = lifeStoryEnding(record.facts);
  const financialMemory = record.recovery ? recoveryEnding(record.recovery, record.finalCash, record.newStory) : undefined;
  const memory = lifeMemory === ordinaryEndingMemory && financialMemory ? financialMemory : lifeMemory;
  return { memory, financialMemory };
}

export interface EndingCardData {
  memory?: string;
  /** 생애 주식 손익 */
  pnl: number;
  /** 최종 순자산 */
  assets: number;
  history: { age: number; endCash: number }[];
}

export function endingCardData(record: CompletedLife): EndingCardData {
  return {
    memory: endingMemory(record).memory,
    pnl: record.chapters.reduce((total, chapter) => total + chapter.investmentProfit, 0),
    assets: record.finalCash,
    history: record.chapters.map(({ age, endCash }) => ({ age, endCash })),
  };
}

/** 막대 아래 짧은 금액: 1억 2천만 → 1.2억 */
export function shortWon(n: number): string {
  for (const [scale, unit] of [[1e12, '조'], [1e8, '억'], [1e4, '만']] as const) {
    if (Math.abs(n) >= scale) return `${(n / scale).toLocaleString('ko-KR', { maximumFractionDigits: scale >= 1e8 ? 2 : 0 })}${unit}`;
  }
  return won(n);
}
