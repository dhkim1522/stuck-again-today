// 이번 달 살림(수첩의 가계부 칸): 장부에서 그달의 월급·월세·생활비·생활 카드를 모은다. 화면은 Notebook.tsx.

import type { WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { MONEY } from '../data/money.ts';
import { dateToEpochDay, epochDayToDate, type Calendar } from '../engine/calendar.ts';
import type { GameTime } from '../engine/clock.ts';
import { investProfit, portfolio, type Account, type GameWorld } from '../engine/player.ts';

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
  wardrobePurchases: { item: WardrobeShopItemId; label: string; date: string; amount: number }[];
  /** 이번 달 초대 복권 당첨금 (V3-3) */
  lottery: {
    amount: number;
    /** 당첨된 장 수 */
    count: number;
  };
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
    wardrobePurchases: [],
    interest: { amount: 0, days: 0 },
  };
  for (const e of a.ledger) {
    const ed = calendar.epochDayOf(e.day);
    if (e.kind === 'living') {
      // 월요일 아침에는 주말치까지 한꺼번에 나간다: 지난달 날짜에 해당하는 몫은 뺀다
      const n = Math.max(1, Math.round(-e.amount / MONEY.livingPerDay));
      let k = 0;
      for (let d = ed - n + 1; d <= ed; d++) if (inMonth(d)) k++;
      b.living.amount += (e.amount * k) / n;
      b.living.days += k;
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
    } else if (e.kind === 'wardrobePurchase' && e.wardrobeItem && e.note) {
      b.wardrobePurchases.push({ item: e.wardrobeItem, label: e.note, date: epochDayToDate(ed), amount: e.amount });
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
