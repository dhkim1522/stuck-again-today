// 이야기 2 「다시 일어서는 사흘」이 다른 이야기의 날짜를 미는 규칙(대본 0편 5절). 계좌의 파산 기록만으로 같은 날짜가 나와야 한다.
import { expect, it } from 'vitest';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { RUNNING_DATING, RUNNING_ENDED } from '../data/romanceStoryCopy.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { bundleWindows, type BundleStep } from './lifeStoryBundle.ts';
import { newAccount } from './player.ts';
import { threeDaysActive, threeDaysStart } from './threeDays.ts';

const markets = seededLifeMarketsV3('0123456789abcdef0123456789abcdef');
type Age = (typeof LIFE_AGES)[number];

/** 그 나이 장을 열고, `bankrupt`를 준 거래일에 첫 파산이 난 계좌를 만든다 */
function setup(age: Age) {
  const { world, entryDay } = openChapterMarket(markets[LIFE_AGES.indexOf(age)]!);
  const { calendar } = world;
  const deadline = chapterDeadline(calendar, entryDay);
  const base = { ...newAccount(world, calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: age,
    lifeEventDays: deadline.day - entryDay + 1 };
  const account = (bankrupt?: number) => bankrupt === undefined ? base : {
    ...base,
    recovery: { phase: 'recovered' as const, remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false, events: [
      { kind: 'grace' as const, age, date: calendar.dateOf(bankrupt - 5), minute: 1200, amount: 0 },
      { kind: 'bankrupt' as const, age, date: calendar.dateOf(bankrupt), minute: 1200, amount: 1, before: 2, adjusted: 1, liquidated: 0 },
    ] },
  };
  const windows = (bankrupt: number | undefined, ids: readonly string[]) =>
    bundleWindows(age, account(bankrupt), deadline, ids, calendar, undefined, { day: entryDay, minute: 0 });
  const find = (bankrupt: number | undefined, ids: readonly string[], step: BundleStep) =>
    windows(bankrupt, ids).find(window => window.step === step);
  const date = (bankrupt: number | undefined, ids: readonly string[], step: BundleStep) => {
    const open = find(bankrupt, ids, step);
    return open && (open.weekendDate ?? calendar.dateOf(open.from.day));
  };
  return { account, calendar, date, deadline, find, windows };
}

it('45세 통장의 첫 전화가 사흘에 걸리면 이야기 전체를 한 주 민다. 12월의 카드는 그대로다', () => {
  const run = setup(45);
  const call = run.find(undefined, [], 'passbook-call')!;
  // 첫 전화가 사흘의 둘째 날이 되게 파산한다
  const bankrupt = call.from.day - 2;
  expect(threeDaysActive(run.account(bankrupt), run.calendar, call.from.day)).toBe(true);
  const chain: [string[], BundleStep, string, string][] = [
    [[], 'passbook-call', '2042-10-10', '2042-10-17'],
    [['passbook-call:go'], 'passbook-home', '2042-10-11', '2042-10-18'],
    [['passbook-call:go', 'passbook-home:yes'], 'passbook-open', '2042-10-13', '2042-10-20'],
    [['passbook-call:go', 'passbook-home:yes', 'passbook-open:ask', 'passbook-story:sell'], 'passbook-sold', '2042-10-17', '2042-10-24'],
  ];
  for (const [ids, step, before, after] of chain) {
    expect(run.date(undefined, ids, step), step).toBe(before);
    expect(run.date(bankrupt, ids, step), step).toBe(after);
  }
  expect(run.date(bankrupt, ['passbook-call:later'], 'passbook-parcel')).toBe('2042-12-02');
  const december = ['passbook-call:later', 'passbook-parcel:seen'];
  expect(run.date(bankrupt, december, 'passbook-father-call')).toBe(run.date(undefined, december, 'passbook-father-call'));
});

it('사흘이 첫 전화보다 먼저 끝나거나 늦게 시작하면 통장은 제 날짜다', () => {
  const run = setup(45);
  const call = run.find(undefined, [], 'passbook-call')!;
  for (const bankrupt of [call.from.day - 5, call.from.day]) {
    expect(threeDaysActive(run.account(bankrupt), run.calendar, call.from.day)).toBe(false);
    expect(run.date(bankrupt, [], 'passbook-call')).toBe('2042-10-10');
  }
});

it('35세 「돌아온 사람」의 모임 글과 뒤 카드가 같은 주만큼 밀린다', () => {
  const run = setup(35);
  const facts = [RUNNING_DATING, RUNNING_ENDED];
  const board = run.find(undefined, facts, 'returned-board')!;
  const bankrupt = board.from.day - 1;
  expect(run.date(undefined, facts, 'returned-board')).toBe('2032-11-01');
  expect(run.date(bankrupt, facts, 'returned-board')).toBe('2032-11-08');
  const contact = [...facts, 'returned-board:seen'];
  const shift = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
  expect(run.date(bankrupt, contact, 'returned-contact')).toBe(shift(run.date(undefined, contact, 'returned-contact')!));
});

it('35세 응모 안내는 사흘 동안 열지 않고, 기한이 남으면 사흘 다음 거래일에 연다', () => {
  const run = setup(35);
  const entry = run.find(undefined, [], 'draw-35-entry')!;
  expect(run.calendar.dateOf(entry.from.day)).toBe('2032-08-09');
  // 사흘이 응모 첫날에 걸쳐 끝나면 남은 기한만 연다. 발표(08-12)는 그대로다
  const moved = run.find(entry.from.day - 3, [], 'draw-35-entry')!;
  expect(moved.from).toEqual({ day: entry.from.day + 2, minute: entry.from.minute });
  expect(moved.until).toEqual(entry.until);
  // 사흘이 기한을 다 덮으면 응모 안내는 오지 않는다
  expect(run.find(entry.from.day - 1, [], 'draw-35-entry')).toBeUndefined();
  // 이미 열린 안내는 그대로 둔다
  expect(run.find(entry.from.day, [], 'draw-35-entry')!.from).toEqual(entry.from);
});

it('장 끝이 여섯 거래일 안으로 남은 파산과 나이가 다른 파산은 사흘을 열지 않는다', () => {
  const run = setup(29);
  const last = run.deadline.day;
  expect(threeDaysStart(run.account(last - 6), run.calendar)).toBe(last - 5);
  expect(threeDaysStart(run.account(last - 5), run.calendar)).toBeUndefined();
  const account = run.account(100);
  account.recovery!.events[1]!.age = 35;
  expect(threeDaysStart(account, run.calendar)).toBeUndefined();
});
