import { useId } from 'react';
import { RECOVERY } from '../data/recovery.ts';
import type { essentialBudget, retirementBudget } from './budget.ts';
import { choiceWon, dateLabel } from './format.ts';
import './recoveryBudget.css';

// heading={false}: 펼침 상자처럼 바깥에 같은 제목이 이미 있을 때 제목 줄을 빼고 이름만 남긴다.
export function RetirementBudget({ budget, source, heading = true }: {
  budget: ReturnType<typeof retirementBudget>;
  source?: { cash: number; stocks: number; debt: number };
  heading?: boolean;
}) {
  const title = useId();
  const { available, expenses, balance } = budget;
  const name = source ? '은퇴 후 생활 준비' : '이월금으로 본 생활비';
  // 한 표의 금액은 같은 단위로 써서 바로 견줄 수 있게 한다 (choiceWon).
  const plan = [expenses, available, balance];
  const parts = source ? [source.cash, source.stocks, source.debt] : [];
  return <section className="nb-retirement-plan" {...heading ? { 'aria-labelledby': title } : { 'aria-label': name }}>
    {heading && <h2 id={title}>{name}</h2>}
    <dl>
      <dt>{source ? '67세 한 해 기본 지출' : '67세 남은 기본 지출'}</dt><dd>{choiceWon(expenses, plan)}</dd>
      {/* 이월금이 음수면 빚이라 이름과 색을 바꾼다. 금액은 절댓값으로 쓴다. */}
      <dt>{available < 0 ? source ? '정리 뒤 남는 빚' : '밀린 돈' : source ? '현재 정리 예상액' : '실제 이월금'}</dt>
      <dd className={available < 0 ? 'down' : undefined}>{choiceWon(available, plan)}</dd>
      <dt>{source ? '예상 ' : ''}{balance < 0 ? '부족액' : '여유액'}</dt>
      <dd className={balance < 0 ? 'down' : undefined}>{choiceWon(Math.abs(balance), plan)}</dd>
    </dl>
    {source && <p className="sub">현금 {source.cash < 0 && '−'}{choiceWon(source.cash, parts)} + 평가 금액 {choiceWon(source.stocks, parts)}
      {source.debt > 0 && ` − 신용 빌린 돈 ${choiceWon(source.debt, parts)}`} · 지금 기준 예상</p>}
  </section>;
}

export function essentialBudgetName(days: number) {
  return days >= RECOVERY.forecastDays ? '앞으로 한 달 살림' : '이 장의 남은 살림';
}

export function EssentialBudget({ budget, heading = true }: { budget: ReturnType<typeof essentialBudget>; heading?: boolean }) {
  const title = useId();
  const { expenses, income, shortfall, days, nextPayday } = budget;
  const month = [expenses, income, shortfall];
  const name = essentialBudgetName(days);
  return <section className="nb-essential-budget" {...heading ? { 'aria-labelledby': title } : { 'aria-label': name }}>
    {heading && <h2 id={title}>{name}</h2>}
    <dl>
      <dt>필수 지출</dt><dd>{choiceWon(expenses, month)}</dd>
      <dt>예정 월급</dt><dd>{choiceWon(income, month)}</dd>
      {shortfall > 0 && <><dt>현금 부족 예상</dt><dd className="down">{choiceWon(shortfall, month)}</dd></>}
    </dl>
    {nextPayday && <p className="sub">다음 월급 · {dateLabel(nextPayday)}</p>}
  </section>;
}
