// 이야기 7 「55세 희망퇴직」(life-v3 판). 대본 docs/game-2.0/revamp/stories/7-early-retirement.md의 갈래를
// 실제 계좌 진행(sync)과 함께 첫 카드부터 따라간다. 돈은 월급·위로금·상여 장부로 확인한다.
import { describe, expect, it } from 'vitest';
import { FIRST_EMPLOYER } from '../data/employment.ts';
import { lifeMarkets, seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { MONEY } from '../data/money.ts';
import { RETIRE_OFFER, RETIRE_OFFER_EXIT } from '../data/stories/earlyRetirement.ts';
import { TIME } from '../data/time.ts';
import type { Account } from './account/state.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { compareTime, type GameTime } from './clock.ts';
import { placeAt } from './conditions.ts';
import { retireOfferContext, retireOfferForecast, retireOfferForfeits, retireOfferRebound } from './earlyRetirement.ts';
import { applyEmploymentAction, employmentMode, monthlySalary, paydaySalary } from './employment.ts';
import {
  applyBundleEffect, bundleActive, bundleFactStep, bundleWindows, resolveBundleChoice, storyAutoFacts,
  type BundleChoice,
} from './lifeStoryBundle.ts';
import { loadAccount, newAccount, pickDailyLine, saveAccount, sync } from './player.ts';
import { threeDaysContext, threeDaysStart } from './threeDays.ts';
import type { DailyFlag } from '../data/dailyLines.ts';
import { essentialBudget } from '../ui/budget.ts';

type Plan = Record<string, BundleChoice | 'miss'>;
type Shown = { step: string; title: string; text: string; choices: readonly string[]; date: string };
const STORY = 'retire-offer';

/** 앞의 32자리 시드 중 가을 형편이 원하는 쪽인 첫 시드 */
function seedFor(rebound: boolean): string {
  for (let n = 0; n < 64; n++) {
    const seed = n.toString(16).padStart(32, '0');
    if (retireOfferRebound({ lifeMarketSeed: `life-v3:${seed}:3` }) === rebound) return seed;
  }
  throw new Error('seed');
}
const REBOUND = seedFor(true);
const SLUMP = seedFor(false);

function chapter(seed: string, age: 55 | 67 = 55, legacy = false) {
  const market = legacy ? lifeMarkets[LIFE_AGES.indexOf(age)]! : seededLifeMarketsV3(seed)[LIFE_AGES.indexOf(age)]!;
  const { world, entryDay } = openChapterMarket(market);
  const { calendar } = world;
  const deadline = chapterDeadline(calendar, entryDay);
  const account: Account = { ...newAccount(world, calendar.dateOf(entryDay)), startDay: entryDay };
  account.lifeEventAge = age;
  account.lifeEventDays = deadline.day - entryDay + 1;
  account.retired = age === 67;
  const year = calendar.dateOf(entryDay).slice(0, 4);
  const time = (date: string, minute: number = TIME.wakeMinute): GameTime => ({ day: calendar.indexOf(`${year}-${date}`), minute });
  return { world, calendar, deadline, account, time, year };
}

/**
 * 시각을 앞으로 옮기며 계좌를 진행하고, 희망퇴직 카드를 계획대로 고르거나 넘긴다.
 * `actions`는 그 시각에 할 직장 행동(퇴사 등)이다.
 */
function play(seed: string, plan: Plan, options: {
  facts?: readonly string[]; actions?: readonly { at: GameTime | string; run: (c: ReturnType<typeof chapter>, at: GameTime) => void }[];
  until?: string; reload?: string;
} = {}) {
  const c = chapter(seed);
  const { calendar, deadline, world } = c;
  let { account } = c;
  const ids = [...options.facts ?? []];
  const shown: Shown[] = [];
  const results: Record<string, string> = {};
  const others: string[] = [];
  const actions = (options.actions ?? []).map(action => ({
    ...action, at: typeof action.at === 'string' ? c.time(action.at, 10 * 60) : action.at, done: false,
  }));
  const stop = options.until ? c.time(options.until, TIME.afterClose) : deadline;
  const checkpoints = ['04-25', '04-30', '05-01', '05-24', '10-25'].flatMap(date => [c.time(date), c.time(date, 17 * 60 + 30), c.time(date, 20 * 60)]);
  let reloaded = false;
  // 오래된 장부는 결산 때 덜어 내므로(HISTORY) 돈 기록은 진행하면서 모은다
  const money = new Map<string, { day: number; kind: string; amount: number }>();
  const collect = () => {
    for (const entry of account.ledger) {
      if (entry.kind === 'salary' || entry.kind === 'severance' || entry.kind === 'bonus') {
        money.set(`${entry.day}:${entry.kind}:${entry.amount}`, entry);
      }
    }
  };
  let at: GameTime = { day: account.startDay, minute: TIME.wakeMinute };
  for (let guard = 0; guard < 800; guard++) {
    sync(account, world, at);
    collect();
    if (options.reload && !reloaded && compareTime(at, c.time(options.reload)) >= 0) {
      account = loadAccount(saveAccount(account));
      reloaded = true;
    }
    for (const action of actions) {
      if (!action.done && compareTime(action.at, at) <= 0) {
        action.done = true;
        action.run({ ...c, account }, at);
      }
    }
    for (const fact of storyAutoFacts(55, account, deadline, ids, calendar, at)) {
      ids.push(fact.id);
      if (fact.text) results[fact.id] = fact.text;
    }
    const everything = bundleWindows(55, account, deadline, ids, calendar, undefined, at);
    const windows = everything.filter(window => window.card.story === STORY);
    const active = windows.filter(window => bundleActive(window, at));
    for (const window of active) {
      if (shown.some(card => card.step === window.step)) continue;
      shown.push({ step: window.step, title: window.card.title, text: window.card.text, choices: window.choices,
        date: calendar.dateOf(window.from.day) });
      for (const other of everything) {
        if (other.card.story !== STORY && !other.weekendDate && bundleActive(other, window.from)) others.push(`${window.step}~${other.step}`);
      }
    }
    const pick = active.find(window => {
      const choice = plan[bundleFactStep(window.step)];
      if (choice === undefined) throw new Error(`계획에 없는 카드 ${window.step}`);
      return choice !== 'miss';
    });
    if (pick) {
      const choice = plan[bundleFactStep(pick.step)] as BundleChoice;
      expect(pick.choices, pick.step).toContain(choice);
      const decision = resolveBundleChoice(pick, choice, at, deadline, account)!;
      expect(decision, pick.step).toBeDefined();
      expect(applyBundleEffect(account, pick.step, decision, at)).toBe(true);
      ids.push(decision.id);
      results[decision.id] = decision.action.fact;
      at = decision.to;
      continue;
    }
    const next = [...windows.flatMap(window => [window.from, window.until]), ...checkpoints,
      ...actions.filter(action => !action.done).map(action => action.at)]
      .filter(time => compareTime(time, at) > 0 && compareTime(time, stop) <= 0)
      .sort(compareTime)[0];
    if (!next) break;
    at = next;
  }
  sync(account, world, stop);
  collect();
  const ledger = (kind: string, date?: string) => [...money.values()]
    .filter(entry => entry.kind === kind && (!date || calendar.dateOf(entry.day) === `${c.year}-${date}`))
    .reduce((sum, entry) => sum + entry.amount, 0);
  return { ...c, account, ids, story: ids.filter(id => id.startsWith('retire-offer')), shown, results, others,
    steps: shown.map(card => card.step), ledger,
    salaryAfter: (day: number) => [...money.values()].filter(entry => entry.kind === 'salary' && entry.day > day).length };
}

const OPENING = { 'retire-offer-rumor': 'seen', 'retire-offer-notice': 'seen' } as const;
const EXIT: Plan = { ...OPENING, 'retire-offer-meeting': 'take', 'retire-offer-decide': 'apply',
  'retire-offer-last-day': 'seen', 'retire-offer-after': 'seen' };
const DRAWER: Plan = { ...OPENING, 'retire-offer-meeting': 'take', 'retire-offer-decide': 'drawer', 'retire-offer-after': 'seen' };
const resign = (c: ReturnType<typeof chapter>, at: GameTime) => {
  expect(applyEmploymentAction(c.account, c.world, at, c.deadline, { kind: 'resign' })).toBeDefined();
};

describe('이야기 7 희망퇴직 갈래', () => {
  it('나감: 4월 30일 퇴근 때 여덟 달 치를 받고 나가며 5월부터 월급이 없다', () => {
    const run = play(REBOUND, EXIT);
    expect(run.steps).toEqual(['retire-offer-rumor', 'retire-offer-notice', 'retire-offer-meeting', 'retire-offer-decide',
      'retire-offer-last-day', 'retire-offer-after']);
    expect(run.shown.map(card => card.date.slice(5))).toEqual(['02-26', '03-04', '03-11', '03-19', '04-30', '10-07']);
    expect(run.ids).toContain(RETIRE_OFFER_EXIT);
    expect(run.ids).toContain('retire-offer-kind:rebound');
    expect(run.ledger('salary', '04-25')).toBe(MONEY.salary);
    expect(run.ledger('severance')).toBe(MONEY.salary * 8);
    expect(run.ledger('severance', '04-30')).toBe(MONEY.salary * 8);
    expect(run.ledger('salary', '05-24')).toBe(0);
    expect(run.salaryAfter(run.time('04-30').day)).toBe(0);
    expect(run.ledger('bonus')).toBe(0);
    expect(employmentMode(run.account)).toBe('unemployed');
    expect(run.shown.at(-1)!.title).toBe('막내에게서 온 문자');
    expect(run.shown.at(-1)!.text).toContain('상자를 들어 준 옆 팀 막내의 문자다.');
    expect(run.shown.at(-1)!.text).toContain('수주 됐어요');
    expect(run.others).toEqual([]);
  });

  it('나감·기욺: 가을 문자는 2차 공고 소식이다', () => {
    const run = play(SLUMP, EXIT);
    expect(run.ids).toContain('retire-offer-kind:slump');
    expect(run.shown.at(-1)!.text).toContain('2차 공고 떴어요');
    expect(run.results['retire-offer-after:seen']).toBe('나온 회사가 두 달 치 위로금으로 2차 희망퇴직을 받았다.');
  });

  it('남음·회복: 10월 월급날에 넉 달 치 특별 상여가 함께 들어온다', () => {
    const run = play(REBOUND, DRAWER);
    expect(run.steps).toEqual(['retire-offer-rumor', 'retire-offer-notice', 'retire-offer-meeting', 'retire-offer-decide',
      'retire-offer-after']);
    expect(run.shown.at(-1)!.title).toBe('특별 상여 공지');
    expect(run.ledger('salary', '05-24')).toBe(MONEY.salary);
    expect(run.ledger('bonus', '10-25')).toBe(MONEY.salary * 4);
    expect(run.ledger('bonus')).toBe(MONEY.salary * 4);
    expect(run.ledger('severance')).toBe(0);
    expect(employmentMode(run.account)).toBe('employed');
  });

  it('남음·기욺: 2차 공고를 보고 상여는 없다', () => {
    const run = play(SLUMP, DRAWER);
    expect(run.shown.at(-1)!.title).toBe('2차 공고');
    expect(run.shown.at(-1)!.text).toContain('옆 팀 막내가 묻는다.');
    expect(run.ledger('bonus')).toBe(0);
  });

  it('면담에서 두고 나오거나 면담을 놓치면 마감 전날 밤 카드 없이 남은 갈래로 간다', () => {
    const leave = play(REBOUND, { ...OPENING, 'retire-offer-meeting': 'leave', 'retire-offer-after': 'seen' });
    expect(leave.steps).toEqual(['retire-offer-rumor', 'retire-offer-notice', 'retire-offer-meeting', 'retire-offer-after']);
    const missed = play(REBOUND, { ...OPENING, 'retire-offer-meeting': 'miss', 'retire-offer-after': 'seen' });
    expect(missed.steps).toEqual(['retire-offer-rumor', 'retire-offer-notice', 'retire-offer-meeting', 'retire-offer-after']);
    expect(missed.ids).toContain('retire-offer-meeting:missed');
    expect(missed.ledger('bonus')).toBe(MONEY.salary * 4);
  });

  it('마감을 놓치면 놓침 문장을 남기고 남은 갈래로 간다', () => {
    const run = play(SLUMP, { ...OPENING, 'retire-offer-meeting': 'take', 'retire-offer-decide': 'miss', 'retire-offer-after': 'seen' });
    expect(run.results['retire-offer-decide:missed']).toBe('희망퇴직 신청 마감이 지나갔다.');
    expect(run.steps.at(-1)).toBe('retire-offer-after');
    expect(run.ledger('severance')).toBe(0);
  });

  it('신청 뒤 4월 29일에 퇴사를 잡으면 30일 아침에 나가 위로금이 없다', () => {
    const run = play(REBOUND, EXIT, { actions: [{ at: '04-29', run: resign }] });
    expect(run.steps).not.toContain('retire-offer-last-day');
    expect(run.steps).not.toContain('retire-offer-after');
    expect(run.ledger('severance')).toBe(0);
    expect(run.ids).not.toContain(RETIRE_OFFER_EXIT);
  });

  it('4월 29일에는 퇴사 전에 위로금을 잃는다고 알리고 30일에는 알리지 않는다', () => {
    const run = play(REBOUND, EXIT, { until: '04-29' });
    expect(retireOfferForfeits(run.account, run.calendar, run.time('04-29', 10 * 60))).toBe(true);
    expect(retireOfferForfeits(run.account, run.calendar, run.time('04-30', 10 * 60))).toBe(false);
    const drawer = play(REBOUND, DRAWER, { until: '04-29' });
    expect(retireOfferForfeits(drawer.account, drawer.calendar, drawer.time('04-29', 10 * 60))).toBe(false);
  });

  it('신청 뒤 4월 30일 낮에 퇴사를 잡으면 그날 퇴근 때 위로금을 받고 나가며 퇴사가 겹치지 않는다', () => {
    const run = play(REBOUND, EXIT, { actions: [{ at: '04-30', run: resign }] });
    expect(run.steps).toContain('retire-offer-last-day');
    expect(run.ledger('severance')).toBe(MONEY.salary * 8);
    const changes = run.account.employment!.history.filter(change => change.age === 55);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ mode: 'unemployed', retireOffer: true });
    expect(run.account.employment!.pending).toBeUndefined();
  });

  it('신청하지 않은 판이 3월에 퇴사하면 그 뒤 카드는 뜨지 않는다', () => {
    const run = play(REBOUND, { ...OPENING, 'retire-offer-meeting': 'take', 'retire-offer-decide': 'drawer' },
      { actions: [{ at: '03-12', run: resign }] });
    expect(run.steps).toEqual(['retire-offer-rumor', 'retire-offer-notice', 'retire-offer-meeting']);
    expect(run.ids).not.toContain('retire-offer-decide:missed');
  });

  it('퇴사가 잡힌 마감 전날 밤에는 신청 버튼을 숨기고 카드는 떠나는 아침에 닫는다', () => {
    const resignAt = (c: ReturnType<typeof chapter>, at: GameTime) => resign(c, at);
    const run = play(REBOUND, { ...OPENING, 'retire-offer-meeting': 'take', 'retire-offer-decide': 'miss' },
      { actions: [{ at: { day: chapter(REBOUND).time('03-19').day, minute: 20 * 60 }, run: resignAt }] });
    const decide = run.shown.find(card => card.step === 'retire-offer-decide')!;
    expect(decide.choices).toEqual(['drawer']);
    expect(run.results['retire-offer-decide:missed']).toBeUndefined();
  });

  it('저장하고 다시 불러도 같은 날 같은 돈을 받는다', () => {
    const straight = play(REBOUND, EXIT);
    const reloaded = play(REBOUND, EXIT, { reload: '04-30' });
    expect(reloaded.story).toEqual(straight.story);
    expect(reloaded.ledger('severance')).toBe(straight.ledger('severance'));
    expect(reloaded.ledger('salary')).toBe(straight.ledger('salary'));
  });

  it('무직으로 55세를 시작한 판과 예전 판에는 뜨지 않는다', () => {
    const c = chapter(REBOUND);
    c.account.employment = { version: 1, history: [{ mode: 'unemployed', age: 45, at: { day: 0, minute: TIME.wakeMinute },
      date: '2042-03-02' }], applications: [], completedTradingDays: 0 };
    expect(retireOfferContext(55, c.account, c.calendar, [])).not.toContain(RETIRE_OFFER.eligible);
    expect(bundleWindows(55, c.account, c.deadline, [], c.calendar).filter(window => window.card.story === STORY)).toEqual([]);
    const legacy = chapter(REBOUND, 55, true);
    expect(retireOfferContext(55, legacy.account, legacy.calendar, [])).toEqual([]);
    expect(bundleWindows(55, legacy.account, legacy.deadline, [], legacy.calendar).filter(window => window.card.story === STORY)).toEqual([]);
  });

  it('life-v1·life-v2 시드 판의 55세에는 뜨지 않는다', () => {
    for (const markets of [seededLifeMarkets(REBOUND), seededLifeMarketsV2(REBOUND)]) {
      const { world, entryDay } = openChapterMarket(markets[LIFE_AGES.indexOf(55)]!);
      expect(world.calendar.lifeMarketSeed).toMatch(/^life-v[12]:/);
      const deadline = chapterDeadline(world.calendar, entryDay);
      const account: Account = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: 55,
        lifeEventDays: deadline.day - entryDay + 1 };
      expect(retireOfferContext(55, account, world.calendar, [])).toEqual([]);
      expect(bundleWindows(55, account, deadline, [], world.calendar).filter(window => window.card.story === STORY)).toEqual([]);
    }
  });

  it('45세에 옮긴 직장에서 55세를 시작하면 뜨고, 55세 장에서 옮기면 소문도 공고도 뜨지 않는다', () => {
    const other = { id: 'retire-test-office', name: '옆 회사', salary: MONEY.salary + 500_000 };
    const before = chapter(REBOUND);
    before.account.employment = { version: 1, history: [{ mode: 'employed', employer: other, age: 45,
      at: { day: 0, minute: TIME.wakeMinute }, date: '2042-03-02' }], applications: [], completedTradingDays: 0 };
    expect(retireOfferContext(55, before.account, before.calendar, [])).toContain(RETIRE_OFFER.eligible);
    expect(bundleWindows(55, before.account, before.deadline, [], before.calendar, undefined, before.time('02-26', 16 * 60))
      .some(window => window.step === 'retire-offer-rumor')).toBe(true);
    const moved = chapter(REBOUND);
    const day = moved.account.startDay + 5;
    moved.account.employment = { version: 1, history: [{ mode: 'employed', employer: other, age: 55,
      at: { day, minute: TIME.wakeMinute }, date: moved.calendar.dateOf(day) }], applications: [], completedTradingDays: 0 };
    expect(retireOfferContext(55, moved.account, moved.calendar, [])).toContain(RETIRE_OFFER.leaving);
    for (const date of ['02-26', '03-04']) {
      expect(bundleWindows(55, moved.account, moved.deadline, ['retire-offer-rumor:missed'], moved.calendar, undefined,
        moved.time(date, 16 * 60)).filter(window => window.card.story === STORY)).toEqual([]);
    }
  });

  it('소문을 놓쳐도 공고부터 이어지고 같은 위로금을 받는다', () => {
    const missed = play(REBOUND, { ...EXIT, 'retire-offer-rumor': 'miss' });
    expect(missed.story[0]).toBe('retire-offer-rumor:missed');
    expect(missed.steps).toEqual(['retire-offer-rumor', 'retire-offer-notice', 'retire-offer-meeting', 'retire-offer-decide',
      'retire-offer-last-day', 'retire-offer-after']);
    expect(missed.ledger('severance')).toBe(play(REBOUND, EXIT).ledger('severance'));
    expect(missed.ledger('severance')).toBeGreaterThan(0);
  });

  it('소문은 탕비실 그림이라 02-26 근무 시간(15:40~18:00)에만 열리고, 면담은 23:00까지 연다', () => {
    const c = chapter(REBOUND);
    const windows = bundleWindows(55, c.account, c.deadline, [], c.calendar, undefined, c.time('02-26', 15 * 60 + 40));
    const rumor = windows.find(window => window.step === 'retire-offer-rumor')!;
    expect(rumor.from).toEqual(c.time('02-26', 15 * 60 + 40));
    expect(rumor.until).toEqual(c.time('02-26', 18 * 60));
    expect(placeAt(rumor.until.minute - 1).id).toBe('office');
    expect(bundleActive(rumor, c.time('02-26', 18 * 60))).toBe(false);
    expect(resolveBundleChoice(rumor, 'seen', c.time('02-26', 19 * 60), c.deadline, c.account)).toBeUndefined();
    const later = bundleWindows(55, c.account, c.deadline, ['retire-offer-rumor:seen', 'retire-offer-notice:seen'], c.calendar, undefined,
      c.time('03-11', 15 * 60));
    expect(later.find(window => window.step === 'retire-offer-meeting')!.until).toEqual(c.time('03-11', 23 * 60));
  });

  it('공고는 회사 모니터 그림이라 03-04 근무 시간(14:00~18:00)에만 열린다', () => {
    const c = chapter(REBOUND);
    const windows = bundleWindows(55, c.account, c.deadline, ['retire-offer-rumor:seen'], c.calendar, undefined, c.time('03-04', 14 * 60));
    const notice = windows.find(window => window.step === 'retire-offer-notice')!;
    expect(notice.from).toEqual(c.time('03-04', 14 * 60));
    expect(notice.until).toEqual(c.time('03-04', 18 * 60));
    expect(placeAt(notice.from.minute).id).toBe('office');
    expect(placeAt(notice.until.minute - 1).id).toBe('office');
    expect(bundleActive(notice, c.time('03-04', 17 * 60 + 59))).toBe(true);
    expect(bundleActive(notice, c.time('03-04', 18 * 60))).toBe(false);
    expect(bundleActive(notice, c.time('03-04', 19 * 60 + 30))).toBe(false);
    expect(resolveBundleChoice(notice, 'seen', c.time('03-04', 19 * 60 + 30), c.deadline, c.account)).toBeUndefined();
  });

  it('근무 중에 공고를 못 보면 놓침 문장 없이 면담부터 이어지고 같은 위로금을 받는다', () => {
    const missed = play(REBOUND, { ...EXIT, 'retire-offer-notice': 'miss' });
    expect(missed.story).toContain('retire-offer-notice:missed');
    expect(missed.results['retire-offer-notice:missed']).toBeUndefined();
    expect(missed.steps).toEqual(['retire-offer-rumor', 'retire-offer-notice', 'retire-offer-meeting', 'retire-offer-decide',
      'retire-offer-last-day', 'retire-offer-after']);
    expect(missed.shown.map(card => card.date.slice(5))).toEqual(['02-26', '03-04', '03-11', '03-19', '04-30', '10-07']);
    expect(missed.ledger('severance')).toBe(play(REBOUND, EXIT).ledger('severance'));
    expect(missed.ledger('severance')).toBeGreaterThan(0);
    const stay = play(SLUMP, { ...DRAWER, 'retire-offer-notice': 'miss' });
    expect(stay.steps.at(-1)).toBe('retire-offer-after');
    expect(stay.ledger('severance')).toBe(0);
  });

  it('후배 기록이 그 직장의 것이면 막내 대신 후배가 묻는다', () => {
    const run = play(SLUMP, EXIT, { facts: ['career-coworker-checked'] });
    expect(run.shown[0]!.text).toContain('월말 일을 함께 맡았던 후배가');
    expect(run.results['retire-offer-rumor:seen']).toContain('후배가 안 갈 거냐고');
    expect(run.shown.find(card => card.step === 'retire-offer-last-day')!.text).toContain('함께 월말 일을 맡았던 후배가');
    expect(run.shown.at(-1)!.title).toBe('후배에게서 온 문자');
    expect(run.shown.at(-1)!.text).toContain('상자를 들어 준 후배의 문자다.');
  });

  it('상자 장면을 놓친 판의 가을 문자는 상자 이야기를 하지 않는다', () => {
    const run = play(REBOUND, { ...EXIT, 'retire-offer-last-day': 'miss' });
    expect(run.ids).toContain(RETIRE_OFFER_EXIT);
    expect(run.shown.at(-1)!.text.startsWith('옆 팀 막내의 문자다.')).toBe(true);
  });

  it('한 번에 한 이야기 카드만 연다(희망퇴직 카드끼리 겹치지 않는다)', () => {
    for (const plan of [EXIT, DRAWER]) {
      const run = play(REBOUND, plan);
      const days = run.shown.map(card => card.date);
      expect(new Set(days).size).toBe(days.length);
    }
  });

  it('점심 내기는 희망퇴직 카드 날에 쉬고, 나간 판에서는 마지막 출근 뒤로 열리지 않는다', () => {
    for (const seed of [REBOUND, SLUMP]) {
      const exit = play(seed, EXIT);
      const stay = play(seed, DRAWER);
      const exitDay = exit.time('04-30').day;
      for (const run of [exit, stay]) {
        const cardDays = new Set(run.shown.map(card => card.date));
        const bets = (run.account.lunchBets ?? []).map(bet => run.calendar.dateOf(bet.day));
        expect(bets.length).toBeGreaterThan(0);
        expect(bets.filter(date => cardDays.has(date))).toEqual([]);
      }
      expect((exit.account.lunchBets ?? []).filter(bet => bet.day >= exitDay)).toEqual([]);
      expect((stay.account.lunchBets ?? []).some(bet => bet.day > exitDay)).toBe(true);
    }
  });
});

describe('돈이 들어온 날의 오늘의 한 줄', () => {
  const recordOn = (run: ReturnType<typeof play>, date: string) =>
    run.account.days.find(day => day.date === `${run.year}-${date}`);

  it('위로금 날과 상여 날의 결산은 그 일을 말한다', () => {
    const exit = play(REBOUND, EXIT, { until: '04-30' });
    expect(recordOn(exit, '04-30')?.lineRule).toBe('retire-offer-severance');
    expect(recordOn(exit, '04-30')?.flags).toContain('severance');
    const stay = play(REBOUND, DRAWER, { until: '10-25' });
    expect(recordOn(stay, '10-25')?.lineRule).toBe('retire-offer-bonus');
  });

  it('반대매매·상하한가·손익이 큰 날이 먼저이고 월급날·첫 매수보다는 앞선다', () => {
    const base = { pnl: 0, lossStreak: 0, winStreak: 0, special: [] as string[], weather: 'clear', traded: false };
    const pick = (flags: DailyFlag[], extra: Partial<typeof base> = {}) =>
      pickDailyLine('seed', '2052-04-30', { ...base, ...extra, flags }, []).rule;
    expect(pick(['severance'])).toBe('retire-offer-severance');
    expect(pick(['bonus'], { special: ['payday'] })).toBe('retire-offer-bonus');
    expect(pick(['severance', 'firstBuy'], { traded: true })).toBe('retire-offer-severance');
    expect(pick(['severance', 'marginCall'])).toBe('margin-call');
    expect(pick(['severance', 'lowerHeld'])).toBe('lower-held');
    expect(pick(['severance'], { pnl: -6 })).toBe('pnl-big-down');
    expect(pick(['bonus'], { pnl: 6, special: ['payday'] })).toBe('pnl-big-up');
  });
});

describe('다가오는 위로금과 상여', () => {
  const exitDay = (run: ReturnType<typeof play>) => run.time('04-30').day;
  const october = (run: ReturnType<typeof play>) => [...Array(12).keys()]
    .map(n => run.time(`10-${String(n + 20).padStart(2, '0')}`).day)
    .find(day => day >= 0 && paydaySalary(run.account, run.calendar, day) > 0)!;

  it('신청한 판은 4월 30일 위로금을, 남은 회복 판은 10월 월급날 상여를 미리 안다', () => {
    // 멈추는 날이 장날이어야 그날까지 진행한다
    for (const seed of [REBOUND, SLUMP]) {
      const c = chapter(seed);
      for (const date of ['04-29', '05-02', '10-17']) expect(c.time(date).day, `${seed} ${date}`).toBeGreaterThan(0);
    }
    const exit = play(REBOUND, EXIT, { until: '04-29' });
    expect(retireOfferForecast(exit.account, exit.calendar, exitDay(exit), false))
      .toEqual({ kind: 'severance', amount: monthlySalary(exit.account) * 8, minute: 17 * 60 + 30 });
    expect(retireOfferForecast(exit.account, exit.calendar, exitDay(exit) - 1, false)).toBeUndefined();
    const stay = play(REBOUND, DRAWER, { until: '10-17' });
    const payday = october(stay);
    expect(retireOfferForecast(stay.account, stay.calendar, exitDay(stay), false)).toBeUndefined();
    expect(retireOfferForecast(stay.account, stay.calendar, payday, true))
      .toEqual({ kind: 'bonus', amount: monthlySalary(stay.account) * 4, minute: MONEY.morningMinute });
  });

  it('기운 해, 신청하고 먼저 떠난 판, 이미 받은 뒤에는 내다보지 않는다', () => {
    const slump = play(SLUMP, DRAWER, { until: '10-17' });
    expect(retireOfferForecast(slump.account, slump.calendar, october(slump), true)).toBeUndefined();
    const left = play(REBOUND, EXIT, { until: '04-29', actions: [{ at: '04-29', run: resign }] });
    expect(retireOfferForecast(left.account, left.calendar, exitDay(left), false)).toBeUndefined();
    const paid = play(REBOUND, EXIT, { until: '05-02' });
    expect(retireOfferForecast(paid.account, paid.calendar, exitDay(paid), false)).toBeUndefined();
  });
});

describe('앞으로 한 달 살림의 위로금', () => {
  /** 4월 29일 밤, 현금이 0인 계좌로 본 앞으로 한 달 살림 */
  const forecastOf = (run: ReturnType<typeof play>, minute: number = TIME.afterClose, date = '04-29') =>
    essentialBudget({ ...run.account, cash: 0 }, run.calendar, run.time(date, minute), run.deadline);

  it('신청한 판은 위로금을 잔액에만 넣고, 서랍에 넣은 판과 먼저 떠나기로 한 판은 넣지 않는다', () => {
    const applied = play(REBOUND, EXIT, { until: '04-29' });
    const drawer = play(REBOUND, DRAWER, { until: '04-29' });
    const left = play(REBOUND, EXIT, { until: '04-29', actions: [{ at: '04-29', run: resign }] });
    const a = forecastOf(applied);
    const d = forecastOf(drawer);
    const l = forecastOf(left);
    expect(d.shortfall).toBeGreaterThan(0);
    expect(a.shortfall).toBe(0);
    expect(l.shortfall).toBeGreaterThan(0);
    // 예정 월급 칸에는 위로금을 섞지 않는다. 신청한 판은 나간 뒤의 5월 월급날도 세지 않는다(위로금이 대신한다).
    const salary = monthlySalary(applied.account);
    for (const budget of [a, d, l]) expect(budget.income).toBeLessThan(salary * 8);
    expect(a.income).toBe(0);
    expect(a.nextPayday).toBeUndefined();
    expect(d.income).toBe(salary);
    expect(d.nextPayday).toBe(`${applied.year}-05-24`);
    // 4월 30일 17:30 전에는 그날 들어올 위로금도 넣고, 그 뒤에는 장부의 현금으로 본다
    const today = forecastOf(applied, 10 * 60, '04-30');
    expect(today.shortfall).toBe(0);
    expect(today.income).toBe(0);
    expect(forecastOf(applied, 17 * 60 + 30, '04-30').shortfall).toBeGreaterThan(0);
  });
});

describe('나간 판의 은퇴 소식', () => {
  it('지안 카드는 마지막 월급날이 아니라 5월 1일에 퇴직 소식으로 뜬다', () => {
    const c = play(REBOUND, EXIT, { until: '05-01' });
    const facts = [...c.ids, 'running-weekend:yes', 'running-relationship:dating'];
    const windows = bundleWindows(55, c.account, c.deadline, facts, c.calendar, undefined, c.time('05-01', 19 * 60));
    const running = windows.find(window => window.step === 'running-retirement');
    if (!running) return expect(windows.map(window => window.step)).toContain('running-retirement');
    expect(c.calendar.dateOf(running.from.day).slice(5)).toBe('05-01');
    expect(running.from.minute).toBe(18 * 60 + 15);
    expect(running.card.text).toBe('4월 30일이 마지막 출근이었다. 지안에게는 아직 말하지 못했다. 이제 전할까.');
    expect(running.card.choices.send!.fact).toBe('지안에게 회사를 나왔다고 전했다.');
  });

  it('나간 판의 마지막 출근은 판마다 4월 30일이라 05-01 뒤 사흘 안에 열어도 본문이 맞다', () => {
    for (const seed of [REBOUND, SLUMP]) {
      const c = play(seed, EXIT, { until: '05-01' });
      const exits = c.account.employment?.history.filter(change => change.retireOffer) ?? [];
      expect(exits.map(change => change.date.slice(5))).toEqual(['04-30']);
      expect(c.calendar.indexOf(exits[0]!.date)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('나간 뒤 무직인 판의 사흘', () => {
  it('희망퇴직으로 나간 뒤 파산하면 사흘이 무직 판(@three-days:jobless)으로 열리고 일정은 그대로다', () => {
    const c = play(REBOUND, EXIT, { until: '05-24' });
    expect(c.steps.at(-1)).toBe('retire-offer-last-day');
    expect(employmentMode(c.account)).toBe('unemployed');
    // 나가고 한 달쯤 뒤(6월 하순)에 파산한다
    const bankrupt = c.time('05-24').day + 20;
    const account: Account = { ...c.account, recovery: { phase: 'recovered', remaining: null, adjusted: 0, saved: 0, shifts: 0,
      firstRebuy: false, events: [
        { kind: 'grace', age: 55, date: c.calendar.dateOf(bankrupt - 5), minute: 1200, amount: 0 },
        { kind: 'bankrupt', age: 55, date: c.calendar.dateOf(bankrupt), minute: 1200, amount: 1, before: 2, adjusted: 1, liquidated: 0 },
      ] } };
    expect(threeDaysStart(account, c.calendar)).toBe(bankrupt + 1);
    const context = threeDaysContext(account, c.calendar);
    expect(context).toContain('@three-days:jobless');
    expect(context).not.toContain('@three-days:first-job');
    const at = { day: bankrupt + 1, minute: TIME.wakeMinute };
    const windows = bundleWindows(55, account, c.deadline, c.ids, c.calendar, undefined, at);
    const start = windows.find(window => window.step === 'three-days-start-55')!;
    expect(start.from.day).toBe(bankrupt + 1);
    // 출근 알람이 없는 판의 첫 문장(후보 6). 조정한 판이라 빚은 절반이다
    expect(start.card.text).toBe('파산 절차가 끝났다. 남은 빚은 절반을 덜어 냈고 당분간 주식은 살 수 없다. 지우지 않은 알람이 일곱 시에 울렸다.');
    // 마지막 출근 뒤의 문자(10-07)는 사흘과 겹치지 않아 제 날짜다
    const after = windows.find(window => window.step === 'retire-offer-after');
    expect(after && c.calendar.dateOf(after.from.day).slice(5)).toBe('10-07');
  });
});

describe('무직 판 사흘 첫 카드의 알람', () => {
  it('반대매매로 시작한 무직 판은 시각 없이 「지우지 않은 알람이 울렸다.」로 끝나고, 조정이 없으면 빚이 그대로다', () => {
    const c = play(REBOUND, EXIT, { until: '05-24' });
    const bankrupt = c.time('05-24').day + 20;
    const account: Account = { ...c.account,
      ledger: [...c.account.ledger, { day: bankrupt - 8, minute: 600, kind: 'sell', stock: 'x', qty: 1, price: 1, amount: 1, forced: true } as Account['ledger'][number]],
      recovery: { phase: 'recovered', remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false, events: [
        { kind: 'grace', age: 55, date: c.calendar.dateOf(bankrupt - 5), minute: 1200, amount: 0 },
        { kind: 'bankrupt', age: 55, date: c.calendar.dateOf(bankrupt), minute: 1200, amount: 1, before: 2, adjusted: 0, liquidated: 0 },
      ] } };
    expect(threeDaysContext(account, c.calendar)).toEqual(expect.arrayContaining(['@three-days:credit', '@three-days:kept', '@three-days:jobless']));
    const windows = bundleWindows(55, account, c.deadline, c.ids, c.calendar, undefined, { day: bankrupt + 1, minute: TIME.wakeMinute });
    expect(windows.find(window => window.step === 'three-days-start-55')!.card.text)
      .toBe('반대매매 문자로 시작한 일이 파산으로 끝났다. 빚은 덜지 못한 채 남았고 당분간 주식은 살 수 없다. 지우지 않은 알람이 울렸다.');
  });
});

describe('67세 그 회사의 소식', () => {
  function later(seed: string, facts: readonly string[], kind: 'exited' | 'stayed' | 'left') {
    const c = chapter(seed, 67);
    c.account.employment = { version: 1, completedTradingDays: 0, applications: [], history: kind === 'exited'
      ? [{ mode: 'unemployed', age: 55, at: { day: 86, minute: 17 * 60 + 30 }, date: '2052-04-30', retireOffer: true }]
      : kind === 'left' ? [{ mode: 'unemployed', age: 55, at: { day: 120, minute: TIME.wakeMinute }, date: '2052-06-18' }]
      : [{ mode: 'retired', age: 55, at: { day: 250, minute: TIME.afterClose }, date: '2053-01-07' }] };
    const at = c.time('04-08', 15 * 60);
    const ids = [...facts, ...storyAutoFacts(67, c.account, c.deadline, facts, c.calendar, at).map(fact => fact.id)];
    return bundleWindows(67, c.account, c.deadline, ids, c.calendar, undefined, at).find(window => window.step === 'retire-offer-later');
  }
  it('나간 판은 그 회사의 기사를, 남은 판은 퇴직자 모임 안내장을 본다', () => {
    expect(later(SLUMP, ['retire-offer-decide:apply', RETIRE_OFFER_EXIT, 'retire-offer-kind:slump'], 'exited')!.card.text)
      .toBe('그 회사가 또 사람을 줄인다는 기사가 났다. 이번에는 위로금 얘기가 없다. 나는 여덟 달 치를 받고 나왔다.');
    expect(later(REBOUND, ['retire-offer-decide:apply', RETIRE_OFFER_EXIT, 'retire-offer-kind:rebound'], 'exited')!.card.title).toBe('그 회사의 기사');
    expect(later(REBOUND, ['retire-offer-decide:drawer', 'retire-offer-meeting:take', 'retire-offer-kind:rebound'], 'stayed')!
      .card.text).toContain('‘님’ 자');
    expect(later(SLUMP, ['retire-offer-decide:drawer', 'retire-offer-meeting:take', 'retire-offer-kind:slump'], 'stayed')!
      .card.text).toContain('희망퇴직을 마다하고');
    expect(later(SLUMP, ['retire-offer-meeting:missed', 'retire-offer-kind:slump'], 'stayed')!
      .card.text).toContain('희망퇴직을 신청하지 않고');
  });
  it('55세 장을 그 직장에서 마치지 않은 판과 신청하고 먼저 떠난 판에는 뜨지 않는다', () => {
    expect(later(REBOUND, ['retire-offer-decide:drawer', 'retire-offer-meeting:take', 'retire-offer-kind:rebound'], 'left')).toBeUndefined();
    expect(later(REBOUND, ['retire-offer-decide:apply', 'retire-offer-meeting:take', 'retire-offer-kind:rebound'], 'left')).toBeUndefined();
  });
  it('이야기를 보지 못한 예전 저장의 67세 판에는 뜨지 않는다', () => {
    expect(later(REBOUND, [], 'stayed')).toBeUndefined();
  });
});

describe('위로금 계산', () => {
  it('지금 월급의 여덟 배이고 첫 직장 월급 기준이다', () => {
    const c = chapter(REBOUND);
    expect(monthlySalary(c.account)).toBe(FIRST_EMPLOYER.salary);
    expect(paydaySalary(c.account, c.calendar, c.time('04-25').day)).toBe(FIRST_EMPLOYER.salary);
  });
});
