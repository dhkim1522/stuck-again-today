import { describe, expect, it } from 'vitest';
import { choiceWon, clockDateLabel, dateLabel, signedChoiceWon } from './format.ts';

describe('날짜 표시', () => {
  it('창과 문장은 괄호 요일, 장면 시계는 띄어 쓴 요일을 쓴다', () => {
    expect(dateLabel('2026-11-16')).toBe('11월 16일(월)');
    expect(clockDateLabel('2026-11-16')).toBe('11월 16일 월');
  });
});

describe('선택지 금액', () => {
  it('만 원으로 나누어지는 금액만 줄인다', () => {
    expect(choiceWon(50_000)).toBe('5만 원');
    expect(choiceWon(1_230_000)).toBe('123만 원');
    expect(choiceWon(28_000)).toBe('28,000원');
    expect(choiceWon(0)).toBe('0원');
  });

  it('함께 놓인 금액 중 하나라도 줄일 수 없으면 모두 전체 숫자로 쓴다', () => {
    expect(choiceWon(50_000, [50_000, 28_000])).toBe('50,000원');
    expect(choiceWon(50_000, [50_000, 0, 100_000])).toBe('5만 원');
  });

  it('부호는 signedChoiceWon만 붙이고 크기는 잃지 않는다', () => {
    expect(choiceWon(-50_000)).toBe('5만 원');
    expect(signedChoiceWon(-50_000)).toBe('-5만 원');
    expect(signedChoiceWon(12_345)).toBe('+12,345원');
    expect(signedChoiceWon(0)).toBe('0원');
  });
});
