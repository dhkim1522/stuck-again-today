import { describe, expect, it } from 'vitest';
import type { CompletedLife } from '../engine/chapterLife.ts';
import { endingCardData, endingMemory, shortWon } from './endingCardData.ts';
import { lifeStoryEnding, ordinaryEndingMemory } from './lifeStoryEnding.ts';

type Series = [number, number, number, number, number];

function life(profits: Series, balances: Series, facts: CompletedLife['facts'] = [], recovery?: CompletedLife['recovery']): CompletedLife {
  return {
    runId: 'card', name: '', newStory: true, facts, recovery, finalCash: balances[4],
    chapters: [29, 35, 45, 55, 67].map((age, index) => ({
      chapter: index + 1, age, date: `${2026 + age - 29}-12-29`,
      startCash: balances[index - 1] ?? 10_000_000,
      investmentProfit: profits[index]!, endCash: balances[index]!,
    })),
  };
}

const gain = life(
  [18_450_000, 128_000_000, -62_000_000, 415_000_000, 787_124_630],
  [42_000_000, 192_000_000, 154_000_000, 598_000_000, 1_398_074_630],
  [{ chapter: 5, age: 67, date: '2064-09-22', kind: 'activity', storyId: 'home-lease', id: 'lease-morning:tea', text: '익숙한 집의 창가에서 천천히 차를 마셨다.' }],
);
const bankrupt = life(
  [6_200_000, 38_000_000, 17_000_000, -53_000_000, -142_874_500],
  [31_000_000, 92_000_000, 134_000_000, 113_000_000, -4_674_500],
  [],
  { phase: 'repaying', events: [{ kind: 'bankrupt', age: 67, date: '2064-10-20', minute: 1200, amount: 7_800_000 }] },
);

describe('엔딩 카드 값', () => {
  it('생애 손익은 장별 주식 손익의 합이고 최종 순자산은 완주 기록을 그대로 쓴다', () => {
    const d = endingCardData(gain);
    expect(d.pnl).toBe(1_286_574_630);
    expect(d.assets).toBe(1_398_074_630);
    expect(d.history).toEqual([
      { age: 29, endCash: 42_000_000 }, { age: 35, endCash: 192_000_000 }, { age: 45, endCash: 154_000_000 },
      { age: 55, endCash: 598_000_000 }, { age: 67, endCash: 1_398_074_630 },
    ]);
  });

  it('손실과 파산 뒤 음수 순자산을 그대로 남긴다', () => {
    const d = endingCardData(bankrupt);
    expect(d.pnl).toBe(-134_674_500);
    expect(d.assets).toBe(-4_674_500);
    expect(d.history.at(-1)).toEqual({ age: 67, endCash: -4_674_500 });
  });

  it('기억 문장은 엔딩 장면과 같은 한 곳에서 정한다', () => {
    expect(endingCardData(gain).memory).toBe(lifeStoryEnding(gain.facts));
    expect(endingCardData(gain).memory).toBe(endingMemory(gain).memory);
    expect(endingMemory(gain).financialMemory).toBeUndefined();
    // 평범한 아침이면 빚과 회복의 끝을 대신 남긴다
    const { memory, financialMemory } = endingMemory(bankrupt);
    expect(financialMemory).toBe('파산 뒤 남은 채무를 갚아 나가고 있다.');
    expect(memory).toBe(financialMemory);
    expect(endingCardData(bankrupt).memory).toBe(financialMemory);
    expect(endingMemory(life([0, 0, 0, 0, 0], [1, 1, 1, 1, 1])).memory).toBe(ordinaryEndingMemory);
  });

  it('막대 아래 금액은 큰 단위로 줄이고 음수 부호를 지킨다', () => {
    expect(shortWon(1_398_074_630)).toBe('13.98억');
    expect(shortWon(192_000_000)).toBe('1.92억');
    expect(shortWon(42_000_000)).toBe('4,200만');
    expect(shortWon(-4_674_500)).toBe('-467만');
    expect(shortWon(0)).toBe('0');
  });

});
