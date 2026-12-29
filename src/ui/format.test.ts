import { describe, expect, it } from 'vitest';
import { choiceWon, clockDateLabel, dateLabel, roughWon, signedChoiceWon } from './format.ts';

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

describe('어림 금액', () => {
  it('10만 원 미만은 그대로, 그 위는 만 원 단위로 쓴다', () => {
    expect(roughWon(-48_000)).toBe('48,000원');
    expect(roughWon(3_200_000)).toBe('320만 원');
    expect(roughWon(3_215_400)).toBe('약 322만 원');
  });
  it('억이 넘으면 억과 만으로 나눈다', () => {
    expect(roughWon(1_218_690_000)).toBe('12억 1,869만 원');
    expect(roughWon(-1_218_694_321)).toBe('약 12억 1,869만 원');
    expect(roughWon(300_000_000)).toBe('3억 원');
    expect(roughWon(99_999_999)).toBe('약 1억 원');
  });
});
