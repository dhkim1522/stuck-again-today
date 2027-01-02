import { closingEmploymentSalary, paydaySalary, recordInvestmentExpense, syncEmployment } from '../employment.ts';
import { retireOfferBonus, retireOfferStep } from '../earlyRetirement.ts';
import { budgetSaving } from '../recovery.ts';
import { MONEY } from '../../data/money.ts';
import { RETIRE_OFFER_RULES } from '../../data/stories/earlyRetirement.ts';
import { TIME } from '../../data/time.ts';
import { compareTime, type GameTime } from '../clock.ts';
import { specialDaysOf } from '../conditions.ts';
import { chargeInterest, marginCall } from './credit.ts';
import { missCards, otherStoryMinutes, restoreMovedStory, scheduledCardSteps } from './lifeCards.ts';
import { forkStep, livingCosts } from './milestones.ts';
import { closeDay } from './settlement.ts';
import { lunchOfferStep, lunchSettleStep } from '../lunchBet.ts';
import { LUNCH_BET_RULES } from '../../data/stories/lunchBet.ts';
import { SOLD_STOCK_MATE_RULES } from '../../data/stories/soldStockMate.ts';
import { soldMateLunchStep, soldMateReportStep } from '../soldStockMate.ts';
import { addFlow, type Account, type GameWorld } from './state.ts';
import { dawnShiftPays, THREE_DAYS_DAWN_CARD, THREE_DAYS_DAWN_NOTE, THREE_DAYS_DAWN_PAY } from '../threeDays.ts';

/** 지금(to)까지 지나간 일을 차례로 처리한다. 접속하지 않은 날들도 같다. 여러 번 불러도 같은 결과 */
export function sync(a: Account, world: GameWorld, to: GameTime): void {
  const elapsed = compareTime(to, a.at);
  if (elapsed < 0) return;
  // 이번에 처리할 것은 from 뒤부터. (생활 카드가 20:00 정각에 뜨는 날 결산이 함께 건너뛰어지지 않게, 움직이는 a.at이 아니라 처음 시각과 견준다)
  const from = a.at;
  restoreMovedStory(a, world, from);
  if (elapsed === 0) return;
  for (let day = from.day; day <= to.day; day++) {
    const steps: { minute: number; run: () => void }[] = [
      { minute: MONEY.morningMinute, run: () => morning(a, world, day) },
      ...scheduledCardSteps(a, world, day),
      { minute: TIME.preOpen, run: () => marginCall(a, world, day) },
      { minute: LUNCH_BET_RULES.offerMinute, run: () => lunchOfferStep(a, world, day) },
      { minute: SOLD_STOCK_MATE_RULES.lunchMinute, run: () => soldMateLunchStep(a, world, day, otherStoryMinutes(a, world, day)) },
      { minute: SOLD_STOCK_MATE_RULES.reportMinute, run: () => soldMateReportStep(a, world, day, otherStoryMinutes(a, world, day)) },
      { minute: RETIRE_OFFER_RULES.exitMinute, run: () => retireOfferStep(a, world, day) },
      { minute: TIME.afterClose, run: () => {
        lunchSettleStep(a, world, day);
        const amount = closingEmploymentSalary(a, world.calendar, day);
        if (amount) addFlow(a, { ...a.at, kind: 'salary', amount });
        closeDay(a, world, day);
      } },
    ];
    steps.sort((x, y) => x.minute - y.minute);
    for (const s of steps) {
      const at = { day, minute: s.minute };
      if (compareTime(at, from) <= 0 || compareTime(at, to) > 0) continue;
      a.at = at;
      s.run();
    }
  }
  a.at = to;
  syncEmployment(a, world, to);
}

function morning(a: Account, world: GameWorld, day: number): void {
  const m = MONEY.morningMinute;
  syncEmployment(a, world, { day, minute: m });
  const today = world.calendar.epochDayOf(day);
  const days = today - a.livingPaidThrough;
  const life = livingCosts(a);
  missCards(a, day, m);
  chargeInterest(a, world, day);
  if (days > 0) {
    const saved = budgetSaving(a, today, life.livingPerDay);
    addFlow(a, { day, minute: m, kind: 'living', amount: -life.livingPerDay * days + saved, ...(saved ? { saved } : {}), note: `${days}일치` });
    recordInvestmentExpense(a, life.livingPerDay * days - saved, today, days);
    a.livingPaidThrough = today;
  }
  const special = specialDaysOf(world.calendar, day, a.startDay);
  const salary = special.includes('payday') ? paydaySalary(a, world.calendar, day) : 0;
  if (salary) addFlow(a, { day, minute: m, kind: 'salary', amount: salary });
  retireOfferBonus(a, world, day, salary > 0, m);
  if (special.includes('rentday')) {
    addFlow(a, { day, minute: m, kind: 'rent', amount: -life.rent });
    recordInvestmentExpense(a, life.rent, today);
  }
  // 사흘의 새벽 일당. 카드를 놓쳐도 일은 나갔으므로 들어온다(대본 2편 4절)
  if (dawnShiftPays(a, day)) addFlow(a, { day, minute: m, kind: 'card', card: THREE_DAYS_DAWN_CARD, note: THREE_DAYS_DAWN_NOTE, amount: THREE_DAYS_DAWN_PAY });
  forkStep(a, world, day, today);
}
