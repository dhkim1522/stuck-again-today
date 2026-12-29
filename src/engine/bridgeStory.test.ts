// 큰일 뒤의 빈자리를 잇는 장면(다1~다9, life-v3 판). 대본 docs/game-2.0/revamp/stories/8-bridge-scenes.md의
// 0절 조건표와 13절 결정대로 여는지, 사람별 글과 닫힘·놓침·생애 한 번 기록을 확인한다.
import { describe, expect, it } from 'vitest';
import { FIRST_EMPLOYER } from '../data/employment.ts';
import { seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { REUNION_DATING, RUNNING_DATING, RUNNING_ENDED } from '../data/romanceStoryCopy.ts';
import { BRIDGE_CARDS, bridgeNoticeWith, bridgeTellWith } from '../data/stories/bridge.ts';
import { RETURNED_LET_PARTNER, RETURNED_PARTNER_HAEWON } from '../data/stories/returned.ts';
import { TIME } from '../data/time.ts';
import type { Account, DayRecord } from './account/state.ts';
import { bridgePartner } from './bridgeStory.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { compareTime, type GameTime } from './clock.ts';
import { nightStoryStop } from './dailyStop.ts';
import type { EmploymentState, EmploymentTransition } from './employment.ts';
import {
  bridgeCardDays, bundleActive, bundleFactStep, bundleWindows, resolveBundleChoice, storyAutoFacts, type BundleChoice,
  type BundleWindow,
} from './lifeStoryBundle.ts';
import type { RecoveryEvent } from './recovery.ts';
import { loadAccount, newAccount, saveAccount } from './player.ts';

const SEED = '0123456789abcdef0123456789abcdef';
type Age = (typeof LIFE_AGES)[number];
type Plan = Record<string, BundleChoice | 'miss'>;
type Shown = { step: string; date: string; minute: number; title: string; text: string; art: string; choices: readonly string[] };

const JIAN = [RUNNING_DATING];
const JIAN_ENDED = [RUNNING_DATING, RUNNING_ENDED];
const HAEWON = [...JIAN_ENDED, REUNION_DATING];
const BLIND = [...JIAN_ENDED, 'blind-date-weekend-yes', 'blind-date-relationship-dating'];
const NOBODY: string[] = [];

function chapter(age: Age, markets = seededLifeMarketsV3(SEED)) {
  const { world, entryDay } = openChapterMarket(markets[LIFE_AGES.indexOf(age)]!);
  const { calendar } = world;
  const deadline = chapterDeadline(calendar, entryDay);
  const base: Account = { ...newAccount(world, calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: age,
    lifeEventDays: deadline.day - entryDay + 1, retired: age === 67 };
  const year = calendar.dateOf(entryDay).slice(0, 4);
  const day = (date: string) => calendar.indexOf(`${year}-${date}`);
  return { age, world, calendar, deadline, entryDay, base, day };
}
type Chapter = ReturnType<typeof chapter>;

const event = (c: Chapter, kind: RecoveryEvent['kind'], day: number, age: number = c.age): RecoveryEvent =>
  ({ kind, age, date: c.calendar.dateOf(day), minute: 1200, amount: 1, before: 2, adjusted: 1, liquidated: 0 });
const recovery = (events: RecoveryEvent[]): Account['recovery'] =>
  ({ phase: 'normal', remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false, events });
const forcedSell = (day: number) => ({ day, minute: 540, kind: 'sell' as const, stock: 'x', qty: 1, price: 1, amount: 1, forced: true });
const record = (c: Chapter, day: number, total: number, cash = total): DayRecord => ({
  day, date: c.calendar.dateOf(day), before: total, total, cash, cashFlow: 0, pnl: 0, pnlRate: 0, flags: [], lossStreak: 0, winStreak: 0,
  line: '', lineRule: '', holdings: [],
}) as unknown as DayRecord;
const transition = (mode: 'employed' | 'unemployed' | 'investor', age: number, day: number, extra: Partial<EmploymentTransition> = {}) =>
  ({ ...mode === 'employed' ? { mode, employer: FIRST_EMPLOYER } : { mode }, age, at: { day, minute: TIME.afterClose }, date: '', ...extra }) as EmploymentTransition;
const employment = (history: EmploymentTransition[], extra: Partial<EmploymentState> = {}): EmploymentState =>
  ({ version: 1, history, applications: [], completedTradingDays: 0, ...extra });

function bridges(c: Chapter, account: Account, ids: readonly string[], at: GameTime): BundleWindow[] {
  return bundleWindows(c.age, { ...account, at }, c.deadline, ids, c.calendar, undefined, at).filter(window => window.card.story === 'bridge');
}

/** 시각을 앞으로 옮기며 엔진이 보여 주는 다 카드를 계획대로 고르거나 넘긴다(returnedStory.test.ts와 같은 짜임) */
function play(c: Chapter, account: Account, facts: readonly string[], plan: Plan = {}, from = c.entryDay) {
  const ids = [...facts];
  const shown: Shown[] = [];
  const results: Record<string, string> = {};
  let at: GameTime = { day: from, minute: TIME.wakeMinute };
  for (let guard = 0; guard < 200; guard++) {
    for (const fact of storyAutoFacts(c.age, { ...account, at }, c.deadline, ids, c.calendar, at)) {
      ids.push(fact.id);
      if (fact.text) results[fact.id] = fact.text;
    }
    const windows = bridges(c, account, ids, at);
    const active = windows.filter(window => bundleActive(window, at));
    for (const window of active) {
      if (shown.some(card => card.step === window.step)) continue;
      shown.push({ step: window.step, date: c.calendar.dateOf(window.from.day), minute: window.from.minute, title: window.card.title,
        text: window.card.text, art: window.card.art, choices: window.choices });
    }
    const pick = active.find(window => (plan[bundleFactStep(window.step)] ?? 'miss') !== 'miss');
    if (pick) {
      const decision = resolveBundleChoice(pick, plan[bundleFactStep(pick.step)] as BundleChoice, at, c.deadline)!;
      expect(decision, pick.step).toBeDefined();
      ids.push(decision.id);
      results[decision.id] = decision.action.fact;
      at = decision.to;
      continue;
    }
    const next = windows.flatMap(window => [window.from, window.until])
      .filter(time => compareTime(time, at) > 0 && compareTime(time, c.deadline) < 0).sort(compareTime)[0];
    if (!next) break;
    at = next;
  }
  // 장 끝에 남는 놓침·닫힘
  for (const fact of storyAutoFacts(c.age, { ...account, at: c.deadline }, c.deadline, ids, c.calendar, c.deadline)) ids.push(fact.id);
  // 지안과 만나지 않는 판의 다7은 그날이 지나면 소리 없이 닫힌다(모든 판). 다른 장면을 볼 때는 빼고 센다
  const jianClosed = (id: string) => id.startsWith('bridge-jian-') && id.endsWith(':closed');
  return { ids, shown, results, bridge: ids.filter(id => id.startsWith('bridge-') && !jianClosed(id)), all: ids.filter(id => id.startsWith('bridge-')) };
}

/** 그 장에서 다른 이야기 카드도, 18시대 카드도 없는 평범한 거래일(엔진의 다 카드 계산으로 찾는다) */
function quietDay(c: Chapter, account: (day: number) => Account, step: string, ids: readonly string[], after = c.entryDay + 5) {
  for (let day = after; day < c.deadline.day - 20; day++) {
    const found = bridges(c, account(day), ids, { day, minute: TIME.wakeMinute }).find(window => window.step === step);
    if (found && found.from.day === day) return day;
  }
  throw new Error(`${step}: 열리는 날이 없다`);
}

describe('사람 판정(0절)', () => {
  it('돌아온 지안 → 해원 → 소개팅 상대 → 지안 → 혼자 순서로 고른다', () => {
    expect(bridgePartner(NOBODY)).toBe('none');
    expect(bridgePartner(JIAN)).toBe('jian');
    expect(bridgePartner(JIAN_ENDED)).toBe('none');
    expect(bridgePartner(HAEWON)).toBe('haewon');
    expect(bridgePartner(BLIND)).toBe('blind');
    expect(bridgePartner([...HAEWON, RETURNED_PARTNER_HAEWON, RETURNED_LET_PARTNER])).toBe('none');
    expect(bridgePartner([...JIAN_ENDED, 'returned-board:seen', 'returned-again:go'])).toBe('jian');
  });
});

describe('다1 반대매매가 난 날 밤', () => {
  const c = chapter(35);
  const account = (day: number): Account => ({ ...c.base, ledger: [forcedSell(day)] });
  const day = quietDay(c, account, 'bridge-margin-night-35', NOBODY);

  it('혼자인 판은 엄마의 메시지, 21:30~23:30. 전화를 걸면 10분이 지나 활동 결과로 남는다', () => {
    const run = play(c, account(day), NOBODY, { 'bridge-margin-night-35': 'more' });
    const card = run.shown.find(item => item.step === 'bridge-margin-night-35')!;
    expect(card).toMatchObject({ date: c.calendar.dateOf(day), minute: 21 * 60 + 30, title: '밤에 온 메시지' });
    expect(card.text).toContain('엄마의 메시지');
    expect(run.ids).toContain('bridge-margin-night-35:more');
    const window = bridges(c, account(day), NOBODY, { day, minute: 21 * 60 + 30 }).find(item => item.step === 'bridge-margin-night-35')!;
    expect(window.until).toEqual({ day, minute: 23 * 60 + 30 });
    expect(window.card.choices.more).toMatchObject({ kind: 'activity', minutes: 10 });
  });

  it('사람마다 글이 다르다. 지안의 「끈 색을 묻는다」는 시간이 들지 않는 선택이다', () => {
    const jian = bridges(c, account(day), JIAN, { day, minute: 21 * 60 + 30 }).find(item => item.step === 'bridge-margin-night-35')!;
    expect(jian.card.text).toContain('지안의 메시지');
    expect(jian.card.choices.more).toMatchObject({ label: '끈 색을 묻는다', kind: 'choice', minutes: 0 });
    for (const [facts, name] of [[HAEWON, '해원'], [BLIND, '이 사람']] as const) {
      const window = bridges(c, account(day), facts, { day, minute: 21 * 60 + 30 }).find(item => item.step === 'bridge-margin-night-35')!;
      expect(window.card.text).toContain(`${name}의 메시지`);
    }
  });

  it('놓치면 놓침 문장이 남고, 다음 반대매매에는 다시 뜨지 않는다', () => {
    const run = play(c, { ...account(day), ledger: [forcedSell(day), forcedSell(day + 3)] }, NOBODY);
    expect(run.bridge).toEqual(['bridge-margin-night-35:missed']);
    expect(run.results['bridge-margin-night-35:missed']).toBe('밤에 온 메시지에 답하지 못했다.');
  });

  it('29세와 67세에는 없고, 그 나이에 이미 파산했으면 열지 않고 닫는다', () => {
    for (const age of [29, 67] as const) {
      const other = chapter(age);
      expect(play(other, { ...other.base, ledger: [forcedSell(other.entryDay + 10)] }, NOBODY).bridge).toEqual([]);
    }
    const run = play(c, { ...account(day), recovery: recovery([event(c, 'bankrupt', day - 1)]) }, NOBODY);
    expect(run.bridge).toContain('bridge-margin-night-35:closed');
    expect(run.shown.map(card => card.step)).not.toContain('bridge-margin-night-35');
  });

  it('잠자기는 그날 21:30에 멈춘다(밤 이야기 멈춤)', () => {
    const stop = nightStoryStop({ ...account(day), at: { day, minute: TIME.afterClose } }, c.world, { day, minute: TIME.afterClose }, c.deadline, NOBODY);
    expect(stop).toEqual({ at: { day, minute: 21 * 60 + 30 }, id: 'bridge-margin-night-35' });
  });
});

describe('다2 파산 며칠 뒤, 만나는 사람에게', () => {
  const c = chapter(35);
  const account = (day: number): Account => ({ ...c.base, recovery: recovery([event(c, 'bankrupt', day)]) });
  const bankrupt = c.day('06-02');

  it('파산한 날에서 다섯째 거래일 19:30에 지안에게 연다. 누구에게 열었는지 숨은 기록으로 남는다', () => {
    const run = play(c, account(bankrupt), JIAN, { 'bridge-tell-35': 'tell' });
    const card = run.shown.find(item => item.step === 'bridge-tell-35')!;
    expect(card.minute).toBe(19 * 60 + 30);
    expect(c.calendar.indexOf(card.date)).toBeGreaterThanOrEqual(bankrupt + 5);
    expect(c.calendar.indexOf(card.date)).toBeLessThanOrEqual(bankrupt + 15);
    expect(card.text).toContain('지안이다');
    expect(run.ids).toContain(bridgeTellWith('jian', 35));
    expect(run.ids).toContain('bridge-tell-35:tell');
    // 다2 뒤: 열째 거래일에 그 말을 기억하는 한 장
    const after = run.shown.find(item => item.step === 'bridge-tell-after-35')!;
    expect(c.calendar.indexOf(after.date)).toBeGreaterThanOrEqual(c.calendar.indexOf(card.date) + 10);
    expect(after.minute).toBe(19 * 60 + 30);
  });

  it('혼자인 판은 열지 않고 닫는다', () => {
    const run = play(c, account(bankrupt), NOBODY);
    expect(run.shown).toEqual([]);
    expect(run.bridge).toContain('bridge-tell-35:closed');
  });

  it('놓쳐도 그 사람에게는 열었던 것으로 남아, 45세에 같은 사람에게 다시 뜨지 않는다. 다른 사람에게는 뜬다', () => {
    const run = play(c, account(bankrupt), HAEWON);
    expect(run.bridge).toContain('bridge-tell-35:missed');
    expect(run.bridge).toContain(bridgeTellWith('haewon', 35));
    const c45 = chapter(45);
    const later = { ...c45.base, recovery: recovery([event(c, 'bankrupt', bankrupt, 35), event(c45, 'bankrupt', c45.day('06-02'))]) };
    const again = play(c45, later, [...HAEWON, ...run.bridge]);
    expect(again.shown.map(card => card.step)).not.toContain('bridge-tell-45');
    expect(again.bridge).toContain('bridge-tell-45:closed');
    const other = play(c45, later, [...BLIND, ...run.bridge], { 'bridge-tell-45': 'hide' });
    expect(other.shown.find(card => card.step === 'bridge-tell-45')?.text).toContain('이 사람의 메시지');
  });

  it('다2 뒤는 그 사이 헤어진 판에서 열지 않는다', () => {
    const run = play(c, account(bankrupt), JIAN, { 'bridge-tell-35': 'hide' });
    const told = run.ids.filter(id => !id.startsWith('bridge-tell-after'));
    const tellDay = c.calendar.indexOf(run.shown.find(item => item.step === 'bridge-tell-35')!.date);
    const ended = play(c, account(bankrupt), [...told.filter(id => !id.startsWith('bridge-tell-after')), RUNNING_ENDED], {}, tellDay + 1);
    expect(ended.shown.map(card => card.step)).not.toContain('bridge-tell-after-35');
    expect(ended.bridge).toContain('bridge-tell-after-35:closed');
  });
});

describe('다3 퇴사하고 맞는 첫 평일', () => {
  const c = chapter(35);
  const account = (day: number, extra: Partial<EmploymentTransition> = {}): Account => ({ ...c.base,
    employment: employment([transition('employed', 29, 0), transition('unemployed', 35, day, extra)]) });

  it('그날 18:30에 연다. 사람마다 글이 다르다', () => {
    const day = quietDay(c, account, 'bridge-first-weekday-35', NOBODY);
    const run = play(c, account(day), NOBODY, { 'bridge-first-weekday-35': Object.keys(BRIDGE_CARDS['bridge-first-weekday-35'].choices)[0] as BundleChoice });
    expect(run.shown[0]).toMatchObject({ step: 'bridge-first-weekday-35', date: c.calendar.dateOf(day), minute: 18 * 60 + 30 });
    const jian = bridges(c, account(day), JIAN, { day, minute: 18 * 60 + 30 }).find(item => item.step === 'bridge-first-weekday-35')!;
    expect(jian.card.text).not.toBe(run.shown[0]!.text);
  });

  it('희망퇴직으로 나간 판에는 없다', () => {
    const day = quietDay(c, account, 'bridge-first-weekday-35', NOBODY);
    expect(play(c, account(day, { retireOffer: true }), NOBODY).bridge).toEqual([]);
  });
});

describe('다4 일도 돈도 없이 두 달', () => {
  const c = chapter(45);
  const idle = (total: number): Account => {
    const days = Array.from({ length: 80 }, (_, index) => record(c, c.entryDay + index, total));
    return { ...c.base, days, employment: employment([transition('employed', 29, 0), transition('unemployed', 35, 30)]) };
  };

  it('앞 나이부터 무직이면 장 첫날에서 마흔째 거래일 21:10에 연다', () => {
    const run = play(c, idle(1_000_000), NOBODY);
    const card = run.shown.find(item => item.step === 'bridge-two-months-45')!;
    expect(card.minute).toBe(21 * 60 + 10);
    expect(c.calendar.indexOf(card.date)).toBeGreaterThanOrEqual(c.entryDay + 39);
    expect(run.bridge).toContain('bridge-two-months-45:missed');
  });

  it('통장이 비었으면 다른 글, 고정비 석 달 치가 있으면 닫는다', () => {
    const broke = play(c, idle(0), NOBODY).shown.find(item => item.step === 'bridge-two-months-45')!;
    const plain = play(c, idle(1_000_000), NOBODY).shown.find(item => item.step === 'bridge-two-months-45')!;
    expect(broke.text).not.toBe(plain.text);
    const rich = play(c, idle(100_000_000), NOBODY);
    expect(rich.shown).toEqual([]);
    expect(rich.bridge).toContain('bridge-two-months-45:closed');
  });

  it('앞 장에서 이미 이 셈을 해 본 판은 그 일을 아는 글을 쓴다. 닫히기만 한 판은 처음 글이다', () => {
    const text = (total: number, facts: readonly string[]) =>
      play(c, idle(total), facts).shown.find(item => item.step === 'bridge-two-months-45')!.text;
    const first = text(1_000_000, NOBODY);
    const again = text(1_000_000, ['bridge-two-months-35:missed']);
    expect(again).not.toBe(first);
    expect(again).toContain('지난번에도');
    const againBroke = text(0, ['bridge-two-months-35:missed']);
    expect(againBroke).toContain('지난번에도');
    expect(againBroke).not.toBe(again);
    expect(againBroke).not.toBe(text(0, NOBODY));
    expect(text(1_000_000, ['bridge-two-months-35:closed'])).toBe(first);
  });

  it('재직 중이거나 67세면 없다. 결산 전(그날 기록이 없음)에는 아직 정하지 않는다', () => {
    expect(play(c, { ...idle(0), employment: undefined }, NOBODY).bridge).toEqual([]);
    const c67 = chapter(67);
    expect(play(c67, { ...c67.base, employment: employment([transition('unemployed', 55, 0)]) }, NOBODY).bridge).toEqual([]);
    expect(play(c, { ...idle(0), days: [] }, NOBODY).bridge).toEqual([]);
  });
});

describe('다5 밀린 돈을 다 갚은 날 밤', () => {
  const c = chapter(45);
  const ENOUGH = 2_000_000;
  /** 사건 날부터 장 끝까지 매 거래일 결산이 있는 판. cash(day)로 그날 현금을 정한다 */
  const account = (events: RecoveryEvent[], cash: (day: number) => number): Account => {
    const from = Math.min(...events.map(item => c.calendar.indexOf(item.date)));
    const days = Array.from({ length: c.deadline.day - from + 1 }, (_, index) => record(c, from + index, cash(from + index), cash(from + index)));
    return { ...c.base, recovery: recovery(events), days };
  };
  const paidDay = c.day('06-09');

  it('다 갚고 한 달 치가 남은 날 21:10에 연다. 유예만 풀린 판(cleared)은 없다', () => {
    const run = play(c, account([event(c, 'recovered', paidDay)], () => ENOUGH), NOBODY);
    expect(run.shown[0]).toMatchObject({ step: 'bridge-paid-off-45', date: c.calendar.dateOf(paidDay), minute: 21 * 60 + 10 });
    expect(play(c, account([event(c, 'cleared', paidDay)], () => ENOUGH), NOBODY).bridge).toEqual([]);
  });

  it('갚은 날 모자랐어도 장 안에 한 달 치가 모이면 그 저녁에 연다', () => {
    const later = paidDay + 20;
    const run = play(c, account([event(c, 'recovered', paidDay)], day => day >= later ? ENOUGH : 4_465), NOBODY);
    expect(run.shown[0]).toMatchObject({ step: 'bridge-paid-off-45', date: c.calendar.dateOf(later) });
  });

  it('4,465원으로 다 갚고 다음 날 다시 밀려 8일 뒤 또 파산한 판에는 열지 않는다', () => {
    const events = [event(c, 'bankrupt', paidDay - 30), event(c, 'recovered', paidDay), event(c, 'bankrupt', paidDay + 8)];
    const run = play(c, account(events, day => day === paidDay ? 4_465 : day > paidDay ? -50_000 : 0), NOBODY);
    expect(run.shown).toEqual([]);
    expect(run.bridge).toContain('bridge-paid-off-45:closed');
  });

  it('끝까지 한 달 치가 모이지 않거나 현금이 마이너스면 장 끝에 닫는다', () => {
    for (const cash of [4_465, -1]) {
      const run = play(c, account([event(c, 'recovered', paidDay)], () => cash), NOBODY);
      expect(run.shown).toEqual([]);
      expect(run.bridge).toContain('bridge-paid-off-45:closed');
    }
  });

  it('다시 파산한 판은 그 뒤의 완납부터 센다', () => {
    const again = paidDay + 30;
    const events = [event(c, 'recovered', paidDay), event(c, 'bankrupt', paidDay + 8), event(c, 'recovered', again)];
    const run = play(c, account(events, day => day >= paidDay + 8 && day < again ? 0 : ENOUGH), NOBODY);
    // 첫 완납 날은 넉넉해서 바로 열린다
    expect(run.shown[0]!.date).toBe(c.calendar.dateOf(paidDay));
    const late = play(c, account(events, day => day >= again ? ENOUGH : 4_465), NOBODY);
    expect(late.shown[0]).toMatchObject({ step: 'bridge-paid-off-45', date: c.calendar.dateOf(again) });
  });

  it('장 중간에 다시 파산해 아직 결산이 남은 판은 닫지 않는다. 장 끝 전에 또 갚을 수 있다', () => {
    const events = [event(c, 'recovered', paidDay), event(c, 'bankrupt', paidDay + 8)];
    const until = paidDay + 10;
    const days = Array.from({ length: until - paidDay + 1 }, (_, index) => record(c, paidDay + index, 4_465, 4_465));
    const partial: Account = { ...c.base, recovery: recovery(events), days };
    const at = { day: until, minute: 23 * 60 };
    const ids = storyAutoFacts(c.age, { ...partial, at }, c.deadline, NOBODY, c.calendar, at).map(fact => fact.id);
    expect(ids.some(id => id.startsWith('bridge-paid-off-45:'))).toBe(false);
  });
});

describe('다6 35세 12-10 비 오는 퇴근길', () => {
  const c = chapter(35);
  it('정류장에서 버스를 보낸 판에만 12-10 19:30에 연다', () => {
    const let_ = play(c, c.base, [...HAEWON, RETURNED_PARTNER_HAEWON, 'returned-board:seen', RETURNED_LET_PARTNER]);
    expect(let_.shown.map(card => [card.step, card.date])).toEqual([['bridge-umbrella', `${c.calendar.dateOf(c.day('12-10'))}`]]);
    expect(play(c, c.base, HAEWON).bridge).toEqual([]);
  });

  it('「비는 아직 온다」는 비 날짜 그날 밤에만 참이라 창은 그날 23:00에 닫고, 다음 날 아침에는 놓침으로 남는다', () => {
    const ids = [...HAEWON, RETURNED_PARTNER_HAEWON, 'returned-board:seen', RETURNED_LET_PARTNER];
    const day = c.day('12-10');
    const window = bridges(c, c.base, ids, { day, minute: 19 * 60 + 30 }).find(item => item.step === 'bridge-umbrella')!;
    expect(window.until).toEqual({ day, minute: 23 * 60 });
    expect(bridges(c, c.base, ids, { day: day + 1, minute: 9 * 60 }).some(item => item.step === 'bridge-umbrella' &&
      bundleActive(item, { day: day + 1, minute: 9 * 60 }))).toBe(false);
    expect(play(c, c.base, ids).bridge).toEqual(['bridge-umbrella:missed']);
  });
});

describe('다7 지안과의 평범한 날', () => {
  it('29세 가을 두 장과 35세 봄 한 장. 지안과 교제 중인 판에만', () => {
    const c29 = chapter(29);
    const run = play(c29, c29.base, JIAN);
    expect(run.shown.map(card => card.step)).toEqual(['bridge-jian-autumn-1', 'bridge-jian-autumn-2']);
    expect(run.shown[0]!.minute).toBe(19 * 60 + 10);
    const alone = play(c29, c29.base, NOBODY);
    expect(alone.shown).toEqual([]);
    expect(alone.all).toEqual(['bridge-jian-autumn-1:closed', 'bridge-jian-autumn-2:closed']);
    const c35 = chapter(35);
    const spring = play(c35, c35.base, JIAN).shown.find(card => card.step === 'bridge-jian-spring')!;
    expect(spring.minute).toBe(18 * 60 + 20);
    expect(spring.date.slice(5) >= '04-26' && spring.date.slice(5) <= '05-07').toBe(true);
  });

  it('29세 가을 첫 장은 「오늘 모임 공지」와 「저녁 뭐 먹었어?」라 그날 23:00에 닫는다. 다음 장은 사흘 열어 둔다', () => {
    const c29 = chapter(29);
    const run = play(c29, c29.base, JIAN);
    const [first, second] = run.shown;
    const firstDay = c29.calendar.indexOf(first!.date);
    const secondDay = c29.calendar.indexOf(second!.date);
    const windows = (day: number, minute: number) => bridges(c29, c29.base, JIAN, { day, minute });
    expect(windows(firstDay, first!.minute).find(item => item.step === 'bridge-jian-autumn-1')!.until)
      .toEqual({ day: firstDay, minute: 23 * 60 });
    expect(windows(secondDay, second!.minute).find(item => item.step === 'bridge-jian-autumn-2')!.until)
      .toEqual({ day: secondDay + 3, minute: 23 * 60 });
  });
});

describe('다8 희망퇴직 공고 다음 날 저녁', () => {
  const c = chapter(55);
  it('공고를 본 판의 다음 거래일 19:30, 만나는 사람에게. 누구와 먹었는지 남는다', () => {
    const run = play(c, c.base, [...HAEWON, 'retire-offer-notice:seen'], { 'bridge-notice-dinner': 'read' });
    const card = run.shown.find(item => item.step === 'bridge-notice-dinner')!;
    expect(card.minute).toBe(19 * 60 + 30);
    // 해원에게 보내는 저녁 약속은 문자라 휴대폰 그림이다
    expect(card.art).toBe('messages');
    expect(run.ids).toContain(bridgeNoticeWith('haewon'));
    // 남은 판: 03-21 그 사람에게 남는다고 보낸다
    const stay = run.shown.find(item => item.step === 'bridge-notice-stay');
    expect(stay?.date.slice(5)).toBe('03-21');
  });

  it('식탁에 앉은 그날 밤의 장면이라 창은 그날 23:00에 닫는다(다음 날 열면 「저녁을 먹다가」가 거짓)', () => {
    const run = play(c, c.base, [...JIAN, 'retire-offer-notice:seen']);
    const card = run.shown.find(item => item.step === 'bridge-notice-dinner')!;
    const day = c.calendar.indexOf(card.date);
    const window = bridges(c, c.base, [...JIAN, 'retire-offer-notice:seen'], { day, minute: card.minute })
      .find(item => item.step === 'bridge-notice-dinner')!;
    expect(window.until).toEqual({ day, minute: 23 * 60 });
    expect(run.bridge).toContain('bridge-notice-dinner:missed');
  });

  it('혼자인 판, 공고를 보지 않은 판에는 없다', () => {
    expect(play(c, c.base, ['retire-offer-notice:seen']).shown).toEqual([]);
    expect(play(c, c.base, HAEWON).shown).toEqual([]);
  });

  it('다른 사람의 저녁은 그림이 있다(식당)', () => {
    const run = play(c, c.base, [...JIAN, 'retire-offer-notice:seen'], { 'bridge-notice-dinner': 'read' });
    expect(run.shown.find(item => item.step === 'bridge-notice-dinner')!.art).toBe('dinner-story');
  });
});

describe('다9 장부와 05-01 해원의 글', () => {
  it('앞 나이에 파산한 판은 45세 장부 글이 다르다', () => {
    const c = chapter(45);
    const c35 = chapter(35);
    const at = { day: c.day('09-07'), minute: 18 * 60 };
    const plain = bundleWindows(45, { ...c.base, at }, c.deadline, NOBODY, c.calendar, undefined, at)
      .find(window => window.step === 'household-book-and-account')!;
    const broke = bundleWindows(45, { ...c.base, recovery: recovery([event(c35, 'bankrupt', c35.day('06-02'), 35)]), at }, c.deadline,
      NOBODY, c.calendar, undefined, at).find(window => window.step === 'household-book-and-account')!;
    expect(broke.card.text).toBe('장부 앞쪽에는 파산한 날 적어 둔 빚이 있다. 주식 계좌를 열어 둔다.');
    expect(plain.card.text).not.toBe(broke.card.text);
  });
});

describe('돌아온 사람이 진행 중인 날(35세 11월)', () => {
  const c = chapter(35);
  const day = c.day('11-04');

  it('다1은 열지 않고 닫는다', () => {
    const run = play(c, { ...c.base, ledger: [forcedSell(day)] }, JIAN_ENDED, {}, day - 1);
    expect(run.shown.map(card => card.step)).not.toContain('bridge-margin-night-35');
    expect(run.bridge).toContain('bridge-margin-night-35:closed');
  });

  it('다5는 그 기간에도 연다(하루 한 편으로 밀릴 수 있다)', () => {
    const days = Array.from({ length: 10 }, (_, index) => record(c, day + index, 2_000_000));
    const run = play(c, { ...c.base, recovery: recovery([event(c, 'recovered', day)]), days }, JIAN_ENDED, {}, day - 1);
    const card = run.shown.find(item => item.step === 'bridge-paid-off-35')!;
    expect(c.calendar.indexOf(card.date)).toBeGreaterThanOrEqual(day);
    expect(c.calendar.indexOf(card.date)).toBeLessThan(day + 10);
  });
});

describe('다8 재직 여부', () => {
  it('공고 다음 날 이미 회사를 떠난 판에는 없다', () => {
    const c = chapter(55);
    const account = { ...c.base, employment: employment([transition('employed', 29, 0), transition('unemployed', 55, c.entryDay + 1)]) };
    expect(play(c, account, [...HAEWON, 'retire-offer-notice:seen']).shown.map(card => card.step)).not.toContain('bridge-notice-dinner');
  });
});

describe('저장 복구와 장기 부재', () => {
  it('창이 열린 채 저장했다 불러도 같은 카드·사람·기한이다', () => {
    const c = chapter(35);
    const account: Account = { ...c.base, recovery: recovery([event(c, 'bankrupt', c.day('06-02'))]) };
    const tell = bridges(c, account, JIAN, { day: c.day('06-02'), minute: TIME.wakeMinute }).find(window => window.step === 'bridge-tell-35')!;
    const at = tell.from;
    const ids = [...JIAN, ...storyAutoFacts(35, { ...account, at }, c.deadline, JIAN, c.calendar, at).map(fact => fact.id)];
    const restored = loadAccount(saveAccount({ ...account, at }));
    const before = bridges(c, { ...account, at }, ids, at).find(window => window.step === 'bridge-tell-35')!;
    const after = bridges(c, restored, structuredClone(ids), at).find(window => window.step === 'bridge-tell-35')!;
    expect(after).toEqual(before);
    expect(ids).toContain(bridgeTellWith('jian', 35));
  });

  it('장을 오래 비워 한 번에 기한까지 가면 지난 장면은 놓침과 숨은 기록으로만 남고 다시 뜨지 않는다', () => {
    const c = chapter(29);
    const account: Account = { ...c.base, recovery: recovery([event(c, 'bankrupt', c.day('06-02'))]) };
    const at = c.deadline;
    const facts = storyAutoFacts(29, { ...account, at }, c.deadline, JIAN, c.calendar, at);
    const ids = facts.map(fact => fact.id);
    expect(ids).toEqual(expect.arrayContaining([
      'bridge-jian-autumn-1:missed', 'bridge-jian-autumn-2:missed', bridgeTellWith('jian', 29), 'bridge-tell-29:missed',
    ]));
    expect(facts.find(fact => fact.id === 'bridge-jian-autumn-1:missed')!.text).toBe('지안의 저녁 메시지에 답하지 못했다.');
    expect(bridges(c, { ...account, at }, [...JIAN, ...ids], at).filter(window => bundleActive(window, at))).toEqual([]);
  });
});

describe('점심 내기와 이전 판', () => {
  it('bridgeCardDays는 그 판의 다 카드가 여는 날이다', () => {
    const c = chapter(29);
    const days = bridgeCardDays(29, c.base, c.deadline, JIAN, c.calendar);
    expect(days.map(day => c.calendar.dateOf(day).slice(5))).toEqual(['09-15', '10-20']);
  });

  it('life-v1·v2 판에는 다 카드가 없다', () => {
    for (const markets of [seededLifeMarkets(SEED), seededLifeMarketsV2(SEED)]) {
      const c = chapter(35, markets);
      const account = { ...c.base, ledger: [forcedSell(c.entryDay + 10)], recovery: recovery([event(c, 'bankrupt', c.entryDay + 20)]) };
      expect(play(c, account, JIAN).bridge).toEqual([]);
      expect(bridgeCardDays(35, account, c.deadline, JIAN, c.calendar)).toEqual([]);
    }
  });
});
