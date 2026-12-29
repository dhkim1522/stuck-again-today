// 새 판(life-v3)의 잠자기: 그날 밤 열릴 이야기 카드가 남아 있으면 아침 대신 그 카드 시각까지만 간다(dailyStop.ts nightStoryStop).
import { describe, expect, it } from 'vitest';
import { CAREER_SCHEDULE } from '../data/careerSchedule.ts';
import { seededLifeMarkets, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { RUNNING_DATING, RUNNING_ENDED } from '../data/romanceStoryCopy.ts';
import { RETURNED_PARTNER_HAEWON } from '../data/stories/returned.ts';
import { TIME } from '../data/time.ts';
import { careerWindow } from './careerStory.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { nightStoryStop } from './dailyStop.ts';
import { bundleWindows, type BundleStep } from './lifeStoryBundle.ts';
import { newAccount } from './player.ts';

const SEED = '0123456789abcdef0123456789abcdef';
type Age = (typeof LIFE_AGES)[number];

/** 그 나이 장을 열고, `bankrupt`를 준 거래일에 첫 파산이 난 계좌를 만든다(threeDays.test.ts와 같은 짜임) */
function setup(age: Age, legacy = false) {
  const markets = legacy ? seededLifeMarkets(SEED) : seededLifeMarketsV3(SEED);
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
  const find = (ids: readonly string[], step: BundleStep, bankrupt?: number) =>
    bundleWindows(age, account(bankrupt), deadline, ids, calendar, undefined, { day: entryDay, minute: 0 })
      .find(window => window.step === step);
  const stop = (ids: readonly string[], at: { day: number; minute: number }, bankrupt?: number) =>
    nightStoryStop(account(bankrupt), world, at, deadline, ids);
  return { world, calendar, deadline, entryDay, account, find, stop };
}

const RUNNING = [RUNNING_DATING, RUNNING_ENDED];

describe('잠자기 전 그날 밤 이야기 카드', () => {
  it('35세 「밤 열 시의 메시지」: 결산 뒤 잠자기는 22:10까지만 가고, 그 시각부터 다시 누르면 아침으로 간다', () => {
    const run = setup(35);
    const facts = [...RUNNING, 'returned-board:seen'];
    const contact = run.find(facts, 'returned-contact')!;
    expect(contact.from.minute).toBe(22 * 60 + 10);
    const evening = { day: contact.from.day, minute: TIME.afterClose + 5 };
    expect(run.stop(facts, evening)).toEqual({ at: contact.from, id: 'returned-contact' });
    // 대리운전에서 돌아온 22:00에도 같은 카드까지
    expect(run.stop(facts, { day: contact.from.day, minute: 22 * 60 })?.at).toEqual(contact.from);
    // 카드가 열린 시각(고르지 않고 닫은 뒤)과 그 뒤에는 멈추지 않는다
    expect(run.stop(facts, contact.from)).toBeUndefined();
    expect(run.stop([...facts, 'returned-contact:reply'], evening)).toBeUndefined();
    // 그 전날 밤에는 멈추지 않는다
    expect(run.stop(facts, { day: contact.from.day - 1, minute: TIME.afterClose })).toBeUndefined();
  });

  it('35세 「해원과의 통화」는 다음 날 21:00에 연다', () => {
    const run = setup(35);
    const facts = [...RUNNING, 'returned-board:seen', 'returned-contact:reply', RETURNED_PARTNER_HAEWON];
    const tell = run.find(facts, 'returned-tell')!;
    // 사귀는 사람이 없는 판에는 열리지 않으니 멈추지 않는다
    expect(run.stop(facts.slice(0, 4), { day: tell.from.day, minute: TIME.afterClose })).toBeUndefined();
    expect(tell.from.minute).toBe(21 * 60);
    expect(run.stop(facts, { day: tell.from.day, minute: TIME.afterClose })).toEqual({ at: tell.from, id: 'returned-tell' });
  });

  it('45세 「밤 열 시의 메시지」도 22:10에 연다', () => {
    const run = setup(45);
    const facts = ['returned-cafe:seen'];
    const contact = bundleWindowsAll(run, facts).find(window => window.step === 'returned-contact-45');
    if (!contact) return expect.fail('45세 메시지 카드가 열리지 않는 기록');
    expect(run.stop(facts, { day: contact.from.day, minute: TIME.afterClose })).toEqual({ at: contact.from, id: 'returned-contact-45' });
  });

  it('사흘의 「면접 날의 문자」는 셋째 날 21:00에 연다', () => {
    const run = setup(35);
    const plain = run.find([], 'three-days-start-35' as BundleStep);
    const day = plain?.from.day ?? run.entryDay + 40;
    const bankrupt = day;
    const facts = ['three-days-day2:honest'];
    const text = run.find(facts, 'three-days-clothes3-35', bankrupt);
    if (!text) return expect.fail('사흘의 셋째 날 문자 카드가 열리지 않는 기록');
    expect(text.from.minute).toBe(21 * 60);
    expect(run.stop(facts, { day: text.from.day, minute: TIME.afterClose }, bankrupt)).toEqual({ at: text.from, id: 'three-days-clothes3-35' });
  });

  it('카드가 열리지 않는 기록, 결산 전, 구판에서는 멈추지 않는다', () => {
    const run = setup(35);
    const facts = [...RUNNING, 'returned-board:seen'];
    const contact = run.find(facts, 'returned-contact')!;
    // 모임 글을 보지 않은 판(카드 조건이 맞지 않음)
    expect(run.stop(RUNNING, { day: contact.from.day, minute: TIME.afterClose })).toBeUndefined();
    // 결산 전에는 잠자기가 없다
    expect(run.stop(facts, { day: contact.from.day, minute: TIME.afterClose - 1 })).toBeUndefined();
    // 구판(life-v1)
    const legacy = setup(35, true);
    const old = legacy.find(facts, 'returned-contact');
    expect(legacy.stop(facts, { day: old?.from.day ?? contact.from.day, minute: TIME.afterClose })).toBeUndefined();
  });
});

describe('월말 일의 시각', () => {
  it('새 판의 「월말 표의 마지막 줄」은 첫날 장 마감 뒤 회사에서, 구판은 첫날 아침에 열린다', () => {
    for (const legacy of [false, true]) {
      const run = setup(29, legacy);
      const account = { ...run.account(), employment: undefined };
      const window = careerWindow(29, run.entryDay, run.deadline, [], run.calendar, account);
      expect(window?.step).toBe('career-month-end');
      expect(window!.from.minute).toBe(legacy ? TIME.wakeMinute : CAREER_SCHEDULE.workMinute);
      expect(window!.until.minute).toBe(TIME.wakeMinute);
      expect(run.calendar.dateOf(window!.from.day) >= `${run.calendar.dateOf(run.entryDay).slice(0, 4)}-${CAREER_SCHEDULE.work[29].from}`).toBe(true);
    }
  });
});

function bundleWindowsAll(run: ReturnType<typeof setup>, ids: readonly string[]) {
  return bundleWindows(45, run.account(), run.deadline, ids, run.calendar, undefined, { day: run.entryDay, minute: 0 });
}
