import { useId } from 'react';
import { RECOVERY } from '../data/recovery.ts';
import type { essentialBudget, retirementBudget } from './budget.ts';
import { dateLabel, won } from './format.ts';
import './recoveryBudget.css';

function compactWon(amount: number) {
  return amount && amount % 10_000 === 0 ? `${won(amount / 10_000)}만 원` : `${won(amount)}원`;
}

export function RetirementBudget({ budget, source }: {
  budget: ReturnType<typeof retirementBudget>;
  source?: { cash: number; stocks: number; debt: number };
}) {
  const title = useId();
  const { available, expenses, balance } = budget;
  return <section className="nb-retirement-plan" aria-labelledby={title}>
    <h2 id={title}>{source ? '은퇴 후 생활 준비' : '이월금으로 본 생활비'}</h2>
    <dl>
      <dt>{source ? '67세 한 해 기본 지출' : '67세 남은 기본 지출'}</dt><dd>{compactWon(expenses)}</dd>
      <dt>{source ? '현재 정리 예상액' : '실제 이월금'}</dt><dd>{compactWon(available)}</dd>
      <dt>{source ? '예상 ' : ''}{balance < 0 ? '부족액' : '여유액'}</dt>
      <dd className={balance < 0 ? 'down' : undefined}>{compactWon(Math.abs(balance))}</dd>
    </dl>
    {source && <p className="sub">현금 {compactWon(source.cash)} + 주식 평가 {compactWon(source.stocks)}
      {source.debt > 0 && ` − 신용 잔액 ${compactWon(source.debt)}`} · 지금 기준 예상</p>}
  </section>;
}

export function EssentialBudget({ budget }: { budget: ReturnType<typeof essentialBudget> }) {
  const title = useId();
  const { expenses, income, shortfall, days, nextPayday } = budget;
  return <section className="nb-essential-budget" aria-labelledby={title}>
    <h2 id={title}>{days >= RECOVERY.forecastDays ? '앞으로 한 달 살림' : '이 장의 남은 살림'}</h2>
    <dl>
      <dt>필수 지출</dt><dd>{compactWon(expenses)}</dd>
      <dt>예정 월급</dt><dd>{compactWon(income)}</dd>
      {shortfall > 0 && <><dt>현금 부족 예상</dt><dd className="down">{compactWon(shortfall)}</dd></>}
    </dl>
    {nextPayday && <p className="sub">다음 월급 · {dateLabel(nextPayday)}</p>}
  </section>;
}
