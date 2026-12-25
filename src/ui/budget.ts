// 이번 달 살림(수첩의 가계부 칸): 장부에서 그달의 월급·월세·생활비·생활 카드·희망퇴직 위로금과 상여를 모은다. 화면은 Notebook.tsx.

import type { WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { recoveryLifeMarkets } from '../data/lifeMarkets.ts';
import { MONEY } from '../data/money.ts';
import { RECOVERY } from '../data/recovery.ts';
import { RETIRE_OFFER_RULES } from '../data/stories/earlyRetirement.ts';
import { closingEmploymentSalary } from '../engine/employment.ts';
import { Calendar, dateToEpochDay, epochDayToDate } from '../engine/calendar.ts';
import { chapterDeadline } from '../engine/chapterLife.ts';
import { retireOfferForecast } from '../engine/earlyRetirement.ts';
import type { GameTime } from '../engine/clock.ts';
import { specialDaysOf } from '../engine/conditions.ts';
import { investProfit, livingCosts, portfolio, type Account, type GameWorld, type Portfolio } from '../engine/player.ts';
import { upcomingSalary } from './earlyRetirement.ts';

/** 2.0은 장 시작에 현금만 가지고, 초대 주식 보상을 받지 않는다. 자산 변동에서 투자 손익을 빼면 장부가 덜린 뒤에도 생활 수지가 남는다. */
export function chapterAssetSummary(account: Account, world: GameWorld, t: GameTime, startCash: number) {
  const netWorth = Math.round(portfolio(account, world, t).total);
  const investment = Math.round(investProfit(account, world, t).amount);
  return { netWorth, investment, living: netWorth - startCash - investment };
}

/** 그달의 n일. 쉬는 날이면 앞당기거나(earlier) 미룬다(later). conditions.ts의 월급날·월세 내는 날과 같은 규칙 */
function monthDay(calendar: Calendar, month: string, day: number, shift: 'earlier' | 'later'): number {
  let ed = dateToEpochDay(`${month}-${String(day).padStart(2, '0')}`);
  while (!calendar.isTradingEpochDay(ed)) ed += shift === 'earlier' ? -1 : 1;
  return ed;
}

/** '2026-11' → '2026-12' */
function nextMonth(month: string): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}

export interface MonthBudget {
  /** 'YYYY-MM' */
  month: string;
  salary: {
    /** 이번 달 받은 월급 (원). 아직이면 0 */
    amount: number;
    received: boolean;
    /** 이번 달 월급날이 이미 지났는데 받지 않았다 (월급날 뒤에 시작) */
    nextMonth: boolean;
    /** 다음 월급날까지 남은 날 (받았으면 다음 달 월급날까지) */
    daysLeft: number;
  };
  rent: {
    /** 이번 달 낸 월세 (음수). 아직이면 0 */
    amount: number;
    paid: boolean;
    /** 이번 달 월세 내는 날이 지난 뒤에 시작해서 다음 달부터 낸다 */
    nextMonth: boolean;
  };
  living: {
    /** 이번 달 생활비 합 (음수) */
    amount: number;
    /** 이번 달 생활비를 낸 날 수 (주말에 몰아 낸 것도 날짜별로 센다) */
    days: number;
    /** 납부 금액에 이미 반영된 이번 달 절약액. */
    saved?: number;
  };
  card: {
    /** 기존판의 생활 카드 순액과 전체 횟수 */
    amount: number;
    count: number;
    income: { amount: number; count: number };
    expense: { amount: number; count: number };
  };
  race: { income: number; expense: number; wins: number; losses: number; watches: number };
  designatedDrive: { amount: number; count: number };
  shopShift: { amount: number; count: number };
  recoveryAdjustment: { amount: number; count: number };
  wardrobePurchases: { item: WardrobeShopItemId; label: string; date: string; amount: number }[];
  /** 이번 달 초대 복권 당첨금 (V3-3) */
  lottery: {
    amount: number;
    /** 당첨된 장 수 */
    count: number;
  };
  /** 이번 달 희망퇴직 위로금과 특별 상여 (이야기 7). 들어온 날과 금액, 없으면 0 */
  severance: { amount: number; date?: string };
  bonus: { amount: number; date?: string };
  /** 이번 달 신용(빚투) 이자 (음수). 현금이 아니라 빌린 돈에 붙는다 */
  interest: {
    amount: number;
    /** 이자가 붙은 날 수 (주말치를 몰아 붙인 것도 날짜별로) */
    days: number;
  };
}

/** 지금 게임 날짜가 속한 달의 살림: 장부(ledger)에서 그달의 월급·월세·생활비·생활 카드를 모은다 */
export function monthBudget(a: Account, calendar: Calendar, t: GameTime): MonthBudget {
  const today = calendar.epochDayOf(t.day);
  const month = epochDayToDate(today).slice(0, 7);
  const inMonth = (ed: number) => epochDayToDate(ed).slice(0, 7) === month;
  const b: MonthBudget = {
    month,
    salary: { amount: 0, received: false, nextMonth: false, daysLeft: 0 },
    rent: { amount: 0, paid: false, nextMonth: false },
    living: { amount: 0, days: 0 },
    card: { amount: 0, count: 0, income: { amount: 0, count: 0 }, expense: { amount: 0, count: 0 } },
    lottery: { amount: 0, count: 0 },
    race: { income: 0, expense: 0, wins: 0, losses: 0, watches: 0 },
    designatedDrive: { amount: 0, count: 0 },
    shopShift: { amount: 0, count: 0 },
    recoveryAdjustment: { amount: 0, count: 0 },
    wardrobePurchases: [],
    severance: { amount: 0 },
    bonus: { amount: 0 },
    interest: { amount: 0, days: 0 },
  };
  const savingDates = new Set<number>();
  for (const event of a.recovery?.events ?? []) {
    if (event.kind !== 'budgetWeek') continue;
    const start = dateToEpochDay(event.date) + 1;
    for (let day = start; day < start + RECOVERY.budgetDays; day++) savingDates.add(day);
  }
  for (const e of a.ledger) {
    const ed = calendar.epochDayOf(e.day);
    if (e.kind === 'living') {
      // 월요일 아침에는 주말치까지 한꺼번에 나간다: 지난달 날짜에 해당하는 몫은 뺀다
      const saved = e.saved ?? 0;
      const original = e.amount - saved;
      const n = Math.max(1, Number(e.note?.match(/^(\d+)일치$/)?.[1] ?? Math.round(-original / MONEY.livingPerDay)));
      const perDay = original / n;
      const discounted = Math.min(RECOVERY.dailySaving, -perDay);
      for (let d = ed - n + 1; d <= ed; d++) {
        if (!inMonth(d)) continue;
        const saving = saved && savingDates.has(d) ? discounted : 0;
        b.living.amount += perDay + saving;
        b.living.days++;
        if (saving) b.living.saved = (b.living.saved ?? 0) + saving;
      }
      continue;
    }
    if (!inMonth(ed)) continue;
    if (e.kind === 'salary') b.salary.amount += e.amount;
    else if (e.kind === 'rent') b.rent.amount += e.amount;
    else if (e.kind === 'card') {
      b.card.amount += e.amount;
      b.card.count++;
      if (e.amount !== 0) {
        const flow = e.amount > 0 ? b.card.income : b.card.expense;
        flow.amount += e.amount;
        flow.count++;
      }
    } else if (e.kind === 'race') {
      if (e.amount > 0) { b.race.income += e.amount; b.race.wins++; }
      else if (e.amount < 0) { b.race.expense += e.amount; b.race.losses++; }
      else b.race.watches++;
    } else if (e.kind === 'designatedDrive') {
      b.designatedDrive.amount += e.amount;
      b.designatedDrive.count++;
    } else if (e.kind === 'shopShift' || e.kind === 'recoveryAdjustment') {
      b[e.kind].amount += e.amount;
      b[e.kind].count++;
    } else if (e.kind === 'wardrobePurchase' && e.wardrobeItem && e.note) {
      b.wardrobePurchases.push({ item: e.wardrobeItem, label: e.note, date: epochDayToDate(ed), amount: e.amount });
    } else if (e.kind === 'severance' || e.kind === 'bonus') {
      b[e.kind] = { amount: b[e.kind].amount + e.amount, date: epochDayToDate(ed) };
    } else if (e.kind === 'lottery') {
      b.lottery.amount += e.amount;
      b.lottery.count++;
    } else if (e.kind === 'interest') {
      b.interest.amount -= e.debt ?? 0;
      b.interest.days += Number(e.note?.match(/^(\d+)일치/)?.[1] ?? 1);
    }
  }
  b.living.amount = Math.round(b.living.amount);

  const payday = monthDay(calendar, month, 25, 'earlier');
  b.salary.received = b.salary.amount !== 0;
  b.salary.nextMonth = !b.salary.received && today > payday;
  const nextPayday = b.salary.received || today > payday ? monthDay(calendar, nextMonth(month), 25, 'earlier') : payday;
  b.salary.daysLeft = nextPayday - today;

  const rentday = monthDay(calendar, month, 1, 'later');
  b.rent.paid = b.rent.amount !== 0;
  b.rent.nextMonth = !b.rent.paid && today > rentday;
  return b;
}

export function retirementBudget(account: Account, assets: Pick<Portfolio, 'cash' | 'stocks' | 'debt'>,
  calendar?: Calendar) {
  const market = recoveryLifeMarkets.at(-1)!;
  const retirementCalendar = calendar ?? new Calendar(market.entryDate, HOLIDAYS);
  const startDay = calendar ? account.startDay : 0;
  const { day: lastDay } = chapterDeadline(retirementCalendar, startDay);
  const costs = livingCosts(account);
  const first = retirementCalendar.epochDayOf(startDay);
  const last = retirementCalendar.epochDayOf(lastDay);
  let expenses = (last - first + 1) * costs.livingPerDay;
  const lastMonth = epochDayToDate(last).slice(0, 7);
  for (let month = epochDayToDate(first).slice(0, 7); month <= lastMonth; month = nextMonth(month)) {
    const rentday = monthDay(retirementCalendar, month, 1, 'later');
    if (rentday >= first && rentday <= last) expenses += costs.rent;
  }
  const available = assets.cash + assets.stocks - assets.debt;
  return { expenses, available, balance: available - expenses };
}

/**
 * 앞으로 30일 또는 장의 마지막 날까지, 새 주문과 아직 선택하지 않은 수입·지출을 빼고 본다.
 * 희망퇴직을 신청한 판의 4월 30일 위로금은 잔액과 부족액에만 넣는다(예정 월급 `income`·`nextPayday`에는 넣지 않는다).
 * 그 판은 나가는 날 뒤의 월급날을 세지 않는다(`upcomingSalary`).
 * 10월 특별 상여는 넣지 않는다. 30일 앞을 보면 10-07 공지 전에 상여를 미리 아는 셈이 되기 때문이다.
 */
export function essentialBudget(account: Account, calendar: Calendar, at: GameTime, deadline: GameTime) {
  const today = calendar.epochDayOf(at.day);
  const costs = livingCosts(account);
  const end = Math.min(today + RECOVERY.forecastDays, calendar.epochDayOf(deadline.day));
  let expenses = 0;
  let income = 0;
  let balance = account.cash;
  let shortfall = Math.max(0, -balance);
  let nextPayday: string | undefined;
  let paidThrough = Math.max(account.livingPaidThrough, today);
  const budgetStart = account.recovery?.budgetStart;
  const severance = (day: number) => {
    const due = retireOfferForecast(account, calendar, day, false);
    return due?.kind === 'severance' ? due.amount : 0;
  };
  // 오늘 17:30 전이면 오늘 들어올 위로금도 앞으로의 잔액에 든다
  if (at.minute < RETIRE_OFFER_RULES.exitMinute) balance += severance(at.day);
  const addCosts = (epoch: number, rent: number, incoming: number, extra = 0) => {
    const discountDays = budgetStart === undefined ? 0 : Math.max(0,
      Math.min(epoch, budgetStart + RECOVERY.budgetDays - 1) - Math.max(paidThrough + 1, budgetStart) + 1);
    const living = Math.max(0, epoch - paidThrough) * costs.livingPerDay;
    const out = living + rent - discountDays * Math.min(RECOVERY.dailySaving, costs.livingPerDay);
    if (incoming) nextPayday ??= epochDayToDate(epoch);
    expenses += out;
    income += incoming;
    balance += incoming + extra - out;
    shortfall = Math.max(shortfall, -balance);
    paidThrough = epoch;
  };
  for (let day = at.day + 1; day <= deadline.day; day++) {
    const epoch = calendar.epochDayOf(day);
    if (epoch > end) break;
    const special = specialDaysOf(calendar, day);
    const salary = upcomingSalary(account, calendar, day) + closingEmploymentSalary(account, calendar, day);
    addCosts(epoch, special.includes('rentday') ? costs.rent : 0, salary, severance(day));
  }
  if (end > paidThrough) addCosts(end, 0, 0);
  return { expenses, income, shortfall, nextPayday, days: end - today };
}
