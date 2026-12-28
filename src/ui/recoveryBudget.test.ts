import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RetirementBudget } from './RecoveryBudget.tsx';

const html = (available: number, source?: { cash: number; stocks: number; debt: number }) =>
  renderToStaticMarkup(createElement(RetirementBudget, { budget: { available, expenses: 10_000_000, balance: available - 10_000_000 }, source }));

describe('은퇴 생활비 표', () => {
  it('이월금이 0보다 작으면 밀린 돈으로 쓰고 하락 색을 쓴다', () => {
    const out = html(-51_003_025);
    expect(out).toContain('<dt>밀린 돈</dt><dd class="down">51,003,025원</dd>');
    expect(out).not.toContain('실제 이월금');
  });

  it('정리 예상액이 0보다 작으면 정리 뒤 남는 빚으로 쓴다', () => {
    const out = html(-3_000_000, { cash: -5_000_000, stocks: 2_000_000, debt: 0 });
    expect(out).toContain('<dt>정리 뒤 남는 빚</dt><dd class="down">');
    expect(out).toContain('현금 −');
  });

  it('0 이상이면 기존 이름과 색 그대로다', () => {
    expect(html(12_000_000)).toContain('<dt>실제 이월금</dt><dd>');
    expect(html(12_000_000, { cash: 12_000_000, stocks: 0, debt: 0 })).toContain('<dt>현재 정리 예상액</dt><dd>');
    expect(html(12_000_000, { cash: 12_000_000, stocks: 0, debt: 0 })).not.toContain('현금 −');
  });
});
