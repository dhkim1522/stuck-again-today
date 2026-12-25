// 이야기 1 「점심 내기」(life-v3 판). 대본 docs/game-2.0/revamp/stories/1-lunch-bet.md의 일정·순위·결산을 엔진에서 확인한다.
import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { LUNCH_BET_CARD, LUNCH_BET_RULES, type LunchBetAge } from '../data/stories/lunchBet.ts';
import { TIME } from '../data/time.ts';
import type { Account, GameWorld } from './account/state.ts';
import { specialDaysOf } from './conditions.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import type { ChapterMarket } from './chapterProgress.ts';
import { retireEmployment } from './employment.ts';
import { FIRST_EMPLOYER } from '../data/employment.ts';
import { bundleCardDays } from './lifeStoryBundle.ts';
import {
  applyLunchChoice, isLunchScheduled, lunchBetOn, lunchRival, lunchClose, lunchSettleStep, lunchStandings, lunchTotals, validLunchBet,
  type LunchBet,
} from './lunchBet.ts';
import { newAccount, sync } from './player.ts';

const SEED = '0123456789abcdef0123456789abcdef';
const V3 = seededLifeMarketsV3(SEED);
const AGES = LUNCH_BET_RULES.ages;

function chapter(age: LunchBetAge, markets: readonly ChapterMarket[] = V3) {
  const { world, entryDay } = openChapterMarket(markets[LIFE_AGES.indexOf(age)]!, HOLIDAYS);
  const deadline = chapterDeadline(world.calendar, entryDay);
  const account: Account = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: age,
    lifeEventDays: deadline.day - entryDay + 1 };
  const days = () => {
    const out: number[] = [];
    for (let day = entryDay; day <= deadline.day; day++) if (isLunchScheduled(account, world, day)) out.push(day);
    return out;
  };
  return { world, account, deadline, entryDay, days };
}

/** 그날 아침부터 12:10까지 흘려 내기를 연다. 이전 날의 결산도 함께 지나간다. */
function noon(world: GameWorld, account: Account, day: number, minute: number = LUNCH_BET_RULES.offerMinute) {
  sync(account, world, { day, minute });
  return lunchBetOn(account, day);
}

describe('일정', () => {
  const first = { 29: '01-22', 35: '01-20', 45: '01-21', 55: '01-16' } as const;
  it.each(AGES)('%i세 첫 회는 대본의 날짜이고, 쉬는 날을 피해 많아야 24번 열린다', age => {
    const { world, deadline, entryDay, days } = chapter(age);
    const scheduled = days();
    expect(world.calendar.dateOf(scheduled[0]!).slice(5)).toBe(first[age]);
    expect(scheduled.length).toBeGreaterThan(10);
    expect(scheduled.length).toBeLessThanOrEqual(LUNCH_BET_RULES.maxPerChapter);
    const rest = new Set([deadline.day, ...bundleCardDays(age, entryDay, deadline, world.calendar)]);
    for (const day of scheduled) {
      expect(rest.has(day), world.calendar.dateOf(day)).toBe(false);
      expect(specialDaysOf(world.calendar, day, entryDay), world.calendar.dateOf(day)).not.toContain('payday');
    }
  });

  it('v1·v2 판과 67세 장에는 열리지 않는다', () => {
    for (const markets of [seededLifeMarkets(SEED), seededLifeMarketsV2(SEED)]) {
      for (const age of AGES) {
        const { world, account, deadline, days } = chapter(age, markets);
        expect(days()).toEqual([]);
        sync(account, world, deadline);
        expect(account.lunchBets).toBeUndefined();
      }
    }
    const { world, entryDay } = openChapterMarket(V3[4]!, HOLIDAYS);
    const account = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: 67, lifeEventDays: 200 };
    for (let day = entryDay; day < entryDay + 200; day++) expect(isLunchScheduled(account, world, day)).toBe(false);
  });

  it('무직이면 뜨지 않는다', () => {
    const { world, account, days, entryDay } = chapter(55);
    const day = days()[0]!;
    expect(retireEmployment(account, world.calendar, { day: entryDay, minute: TIME.wakeMinute })).toBe(true);
    expect(noon(world, account, day)).toBeUndefined();
  });

  it('그날 반대매매가 났으면 열지 않는다', () => {
    const { world, account, days } = chapter(35);
    const day = days()[0]!;
    sync(account, world, { day, minute: TIME.regularOpen });
    account.ledger.push({ day, minute: TIME.regularOpen, kind: 'sell', amount: 1, stock: 'hanbit-semi', qty: 1, price: 1, forced: true });
    expect(noon(world, account, day)).toBeUndefined();
  });

  it('이 장에 옮긴 직장은 입사 5거래일 뒤부터 새로 세고, 29세에도 상대가 막내로 바뀐다', () => {
    const { world, account, days, entryDay } = chapter(29);
    const joined = entryDay + 40;
    account.employment = { version: 1, applications: [], completedTradingDays: 0, history: [{
      mode: 'employed', employer: { ...FIRST_EMPLOYER, id: 'next-office' }, age: 29, at: { day: joined, minute: TIME.regularOpen },
      date: world.calendar.dateOf(joined) }] };
    const scheduled = days();
    expect(scheduled[0]).toBeGreaterThanOrEqual(joined + LUNCH_BET_RULES.transferDelay);
    const bet = noon(world, account, scheduled[0]!)!;
    expect(bet.workplace).toBe(`next-office:29:${world.calendar.dateOf(joined)}`);
    expect(lunchRival(bet, 29)).toBe('junior');
    expect(lunchRival({ workplace: 'first-office' }, 29)).toBe('peer');
    expect(lunchRival({ workplace: 'first-office' }, 35)).toBe('junior');
  });
});

describe('고르기와 결산', () => {
  it('고른 순간부터 정규장 종가까지 재고, 정산 종가는 20:00 화면의 종가와 같다', () => {
    const { world, account, days } = chapter(29);
    const day = days()[0]!;
    const bet = noon(world, account, day)!;
    expect(bet).toMatchObject({ day, workplace: 'first-office', line: 0 });
    expect(bet.choice).toBeUndefined();
    const at = { day, minute: 745 };
    sync(account, world, at);
    expect(applyLunchChoice(account, world, at, 'pick-0')).toBe(false);
    expect(applyLunchChoice(account, world, at, 'join')).toBe(true);
    expect(applyLunchChoice(account, world, at, 'join')).toBe(false);
    expect(bet.options).toHaveLength(2);
    expect(new Set(bet.options).size).toBe(2);
    expect(applyLunchChoice(account, world, at, 'pick-1')).toBe(true);
    expect(applyLunchChoice(account, world, at, 'pick-0')).toBe(false);
    const pick = bet.pick!;
    expect(pick.me).toBe(bet.options![1]);
    expect(new Set([pick.me, pick.up, pick.down]).size).toBe(3);
    expect(pick.prices).toEqual([pick.me, pick.up, pick.down].map(id => world.price(id, at)));
    sync(account, world, { day, minute: TIME.afterClose - 1 });
    expect(bet.result).toBeUndefined();
    sync(account, world, { day, minute: TIME.afterClose });
    const ids = [pick.me, pick.up, pick.down];
    // 화면 종가(quote)와 같은지는 src/ui/lunchBet.test.ts에서 본다.
    for (const id of ids) expect(lunchClose(world, day, id)).toBe(world.day(day).stocks[id]!.regularClose);
    expect(lunchClose(world, day, pick.me)).toBe(world.price(pick.me, { day, minute: TIME.regularClose }));
    const close = ids.map(id => world.day(day).stocks[id]!.regularClose) as [number, number, number];
    expect(bet.result).toMatchObject(lunchStandings(pick, close));
    const flows = account.ledger.filter(entry => entry.card === LUNCH_BET_CARD);
    expect(flows).toEqual(bet.result!.paid ? [expect.objectContaining({ amount: -LUNCH_BET_RULES.cost, minute: TIME.afterClose })] : []);
    expect(bet.result!.paid).toBe(bet.result!.loser === 'me');
  });

  it('빠지면 기록만 남고, 13:00 뒤에는 고를 수 없다', () => {
    const { world, account, days } = chapter(45);
    const [day, next] = days();
    noon(world, account, day!);
    expect(applyLunchChoice(account, world, { day: day!, minute: LUNCH_BET_RULES.offerMinute }, 'pass')).toBe(true);
    sync(account, world, { day: day!, minute: TIME.afterClose + 1 });
    expect(lunchBetOn(account, day!)).toEqual({ day, workplace: 'first-office', line: 0, choice: 'pass' });
    noon(world, account, next!);
    const late = { day: next!, minute: LUNCH_BET_RULES.pickUntil };
    sync(account, world, late);
    expect(applyLunchChoice(account, world, late, 'join')).toBe(false);
    expect(lunchBetOn(account, next!)!.line).not.toBe(0);
  });

  it('한 장을 끝까지 하면 매번 결과가 남고, 건 날마다 문구 줄이 앞날과 겹치지 않는다', () => {
    const { world, account, days, deadline } = chapter(35);
    for (const day of days()) {
      noon(world, account, day);
      const at = { day, minute: 740 };
      sync(account, world, at);
      expect(applyLunchChoice(account, world, at, 'join')).toBe(true);
      expect(applyLunchChoice(account, world, at, 'pick-0')).toBe(true);
    }
    sync(account, world, deadline);
    const bets = account.lunchBets!;
    expect(bets.every(bet => bet.result)).toBe(true);
    bets.slice(1).forEach((bet, i) => expect(bet.line).not.toBe(bets[i]!.line));
    expect(bets.every(validLunchBet)).toBe(true);
    const totals = lunchTotals(account);
    expect(totals.played).toBe(bets.length);
    expect(totals.paid).toBe(bets.filter(bet => bet.result!.rank === 3 && bet.result!.paid).length);
    expect(new Set(bets.map(bet => bet.result!.rank)).size).toBeGreaterThan(1);
  });
});

describe('결말', () => {
  /** 오늘 정산 종가에서 거꾸로 고른 가격을 정해 원하는 등락률을 만든다. */
  function settle(changes: [number, number, number], options: { cash?: number; history?: LunchBet['result'][] } = {}) {
    const { world, account, days } = chapter(29);
    const day = days()[3]!;
    sync(account, world, { day, minute: 760 });
    const [me, up, down] = ['hanbit-semi', 'woozu-elec', 'mirae-chips'];
    const prices = [me, up, down].map((id, i) => lunchClose(world, day, id) / (1 + changes[i]!)) as [number, number, number];
    account.lunchBets = [
      ...(options.history ?? []).map((result, i) => ({ day: day - 10 + i, workplace: 'first-office', line: 1 as const, result })),
      { day, workplace: 'first-office', line: 0, choice: 'join', options: [me, up], pick: { minute: 760, me, up, down, prices } },
    ];
    if (options.cash !== undefined) account.cash = options.cash;
    const cash = account.cash;
    lunchSettleStep(account, world, day);
    return { result: lunchBetOn(account, day)!.result!, spent: cash - account.cash };
  }
  const win = { rank: 1 as const, loser: 'up' as const, changes: [0, 0, 0] as [number, number, number], paid: false, broke: false };

  it('1등에 동료가 꼴찌, 1등에 동기가 꼴찌', () => {
    expect(settle([0.05, -0.02, 0.01])).toMatchObject({ result: { rank: 1, loser: 'up', paid: false, broke: false }, spent: 0 });
    expect(settle([0.05, 0.02, -0.01])).toMatchObject({ result: { rank: 1, loser: 'down', paid: false }, spent: 0 });
  });
  it('2등은 돈이 오가지 않는다', () => {
    expect(settle([0.01, 0.03, -0.02])).toMatchObject({ result: { rank: 2, loser: 'down', paid: false }, spent: 0 });
  });
  it('꼴찌면 커피값 9,000원을 결산에 낸다', () => {
    expect(settle([-0.04, 0.01, 0])).toMatchObject({ result: { rank: 3, loser: 'me', paid: true }, spent: LUNCH_BET_RULES.cost });
  });
  it('꼴찌인데 돈이 모자라면 내지 못한다', () => {
    expect(settle([-0.04, 0.01, 0], { cash: 5000 })).toMatchObject({ result: { rank: 3, paid: false }, spent: 0 });
  });
  it('세 번 이긴 뒤 1등을 놓치면 연승이 끊긴다', () => {
    expect(settle([0.01, 0.03, -0.02], { history: [win, win, win] }).result).toMatchObject({ rank: 2, broke: true });
    expect(settle([0.05, 0.03, -0.02], { history: [win, win, win] }).result).toMatchObject({ rank: 1, broke: false });
    expect(settle([0.01, 0.03, -0.02], { history: [win, win] }).result).toMatchObject({ rank: 2, broke: false });
  });
  it('같은 등락률이면 나, 동료, 동기 순으로 위다', () => {
    expect(settle([0.01, 0.01, 0.01]).result).toMatchObject({ rank: 1, loser: 'down' });
  });
});
