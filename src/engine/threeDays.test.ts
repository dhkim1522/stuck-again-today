// 이야기 2 「다시 일어서는 사흘」이 다른 이야기의 날짜를 미는 규칙(대본 0편 5절). 계좌의 파산 기록만으로 같은 날짜가 나와야 한다.
import { expect, it } from 'vitest';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { RUNNING_DATING, RUNNING_ENDED } from '../data/romanceStoryCopy.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { bundleWindows, type BundleStep } from './lifeStoryBundle.ts';
import { newAccount } from './player.ts';
import { threeDaysActive, threeDaysContext, threeDaysOutfit, threeDaysStart } from './threeDays.ts';
import type { WardrobeShopItemId } from '../data/wardrobeShop.ts';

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

it('55세 희망퇴직의 소문과 공고는 사흘이 끝난 다음 거래일로 하루씩 밀리고 면담과 마감은 그대로다', () => {
  const run = setup(55);
  const rumor = run.find(undefined, [], 'retire-offer-rumor')!;
  expect(run.calendar.dateOf(rumor.from.day)).toBe('2052-02-26');
  expect(run.calendar.dateOf(run.find(undefined, ['retire-offer-rumor:seen'], 'retire-offer-notice')!.from.day)).toBe('2052-03-04');
  const notice = ['retire-offer-rumor:seen'];
  const noticeOpen = run.find(undefined, notice, 'retire-offer-notice')!;
  // 소문이 사흘의 둘째 날이 되게 파산한다. 사흘은 소문 날 앞날부터 나흘이다
  const bankrupt = rumor.from.day - 2;
  const account = run.account(bankrupt);
  const last = threeDaysStart(account, run.calendar)! + 3;
  expect(threeDaysActive(account, run.calendar, rumor.from.day)).toBe(true);
  const moved = run.find(bankrupt, [], 'retire-offer-rumor')!;
  expect(moved.from).toEqual({ day: last + 1, minute: rumor.from.minute });
  expect(moved.until.day - moved.from.day).toBe(rumor.until.day - rumor.from.day);
  // 공고는 제 날(03-04)이 사흘 밖이고 소문보다 뒤라 그대로다
  expect(run.find(bankrupt, notice, 'retire-offer-notice')!.from).toEqual(noticeOpen.from);
  // 사흘이 공고 날에 걸리면 공고만 민다. 소문은 제 날이다
  const late = noticeOpen.from.day - 1;
  expect(run.find(late, [], 'retire-offer-rumor')!.from).toEqual(rumor.from);
  const lateLast = threeDaysStart(run.account(late), run.calendar)! + 3;
  expect(run.find(late, notice, 'retire-offer-notice')!.from).toEqual({ day: lateLast + 1, minute: noticeOpen.from.minute });
  // 면담과 마감 날짜는 어느 판에서도 옮기지 않는다
  const meeting = ['retire-offer-rumor:seen', 'retire-offer-notice:seen'];
  const meetingOpen = run.find(undefined, meeting, 'retire-offer-meeting')!;
  expect(run.calendar.dateOf(meetingOpen.from.day)).toBe('2052-03-11');
  for (const day of [bankrupt, late]) expect(run.find(day, meeting, 'retire-offer-meeting')!.from).toEqual(meetingOpen.from);
});

it('옷 길은 첫날의 계절에 입을 윗옷 중 가장 비싼 옷을 반값(천 원 단위)에 내놓는다. 올린 뒤에는 그 옷이다', () => {
  const run = setup(55);
  /** 그 달 10일 이후 첫 거래일 전날에 파산해 첫날이 그 달이 되게 한다 */
  const inMonth = (month: string) => {
    const first = run.deadline.day - [...Array(run.deadline.day).keys()].reverse()
      .find(back => run.calendar.dateOf(run.deadline.day - back) >= `2052-${month}-10`)!;
    return first - 1;
  };
  const owned: WardrobeShopItemId[] = ['teal-short-coat', 'camel-trench', 'cream-striped-knit', 'brick-bucket-hat'];
  const pick = (month: string, wardrobe = owned) => {
    const account = { ...run.account(inMonth(month)), ownedWardrobe: wardrobe };
    expect(run.calendar.dateOf(threeDaysStart(account, run.calendar)!).slice(5, 7), month).toBe(month);
    const outfit = threeDaysOutfit(account, run.calendar);
    return outfit && [outfit.item.id, outfit.value];
  };
  // 겨울·가을에는 숏코트, 봄에는 얇은 겉옷까지 들어도 트렌치보다 비싼 숏코트는 빠진다
  expect(pick('01')).toEqual(['teal-short-coat', 49_000]);
  expect(pick('10')).toEqual(['teal-short-coat', 49_000]);
  expect(pick('04')).toEqual(['camel-trench', 44_000]);
  // 여름에는 긴소매·니트·겉옷이 모두 빠지고, 모자만 있는 판처럼 옷 길이 없다
  expect(pick('07')).toBeUndefined();
  expect(pick('01', ['brick-bucket-hat'])).toBeUndefined();
  // 겨울에 얇은 겉옷만 있으면 내놓을 옷이 없고, 안에 입는 니트는 남는다
  expect(pick('01', ['camel-trench'])).toBeUndefined();
  expect(pick('01', ['camel-trench', 'cream-striped-knit'])).toEqual(['cream-striped-knit', 17_000]);
  const winter = { ...run.account(inMonth('01')), ownedWardrobe: owned };
  expect(threeDaysContext(winter, run.calendar)).toContain('@three-days:clothes');
  expect(threeDaysContext({ ...winter, ownedWardrobe: ['camel-trench'] }, run.calendar)).not.toContain('@three-days:clothes');
  // 올린 뒤에는 옷장이 바뀌어도 올린 옷과 값이 그대로다. 그 옷이 옷장에 있을 때만 「되산다」가 숨는다
  const listed = { ...winter, ownedWardrobe: [] as WardrobeShopItemId[],
    outfitSale: { item: 'cream-striped-knit' as const, value: 17_000, day: 1 } };
  expect(threeDaysOutfit(listed, run.calendar)).toMatchObject({ item: { id: 'cream-striped-knit' }, value: 17_000 });
  expect(threeDaysContext(listed, run.calendar)).not.toContain('@three-days:outfit-owned');
  expect(threeDaysContext({ ...listed, ownedWardrobe: ['cream-striped-knit'] }, run.calendar)).toContain('@three-days:outfit-owned');
});
