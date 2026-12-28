// 다 카드(src/data/stories/bridge.ts)와 점심 내기·생활 카드·조용한 날을 잇는 조건(1회차 재주행 가2·가3, 8편 0절).
// 다 카드가 열리는 때는 입력마다 계좌의 생활 카드 기록에 적고(noteBridgeTimes), 점심 내기는 그날 쉬고, 생활 카드는 그 시각을 피한다.
// 조용한 날에는 무작위 생활 카드와 점심 내기만 쉬고 다 카드는 뜬다.
import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeCardById } from '../data/lifeCardCatalog.ts';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { CHAPTER_LIFE_CARD_MINUTES as LIFE } from '../data/money.ts';
import { RUNNING_DATING } from '../data/romanceStoryCopy.ts';
import { LUNCH_BET_RULES } from '../data/stories/lunchBet.ts';
import { TIME } from '../data/time.ts';
import { bridgeMinutesOn, noteBridgeTimes, validLifeCardLog } from './account/lifeCardLog.ts';
import { livingCosts } from './account/milestones.ts';
import type { Account } from './account/state.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import type { ChapterMarket } from './chapterProgress.ts';
import type { GameTime } from './clock.ts';
import { bridgeCardTimes, bundleActive, bundleWindows } from './lifeStoryBundle.ts';
import { isLunchScheduled, lunchBetOn } from './lunchBet.ts';
import { newAccount, sync } from './player.ts';
import { quietAfterBigEvent } from './quietDays.ts';
import type { RecoveryEvent } from './recovery.ts';

const SEED = '0123456789abcdef0123456789abcdef';
const JIAN = [RUNNING_DATING];

function chapter(age: (typeof LIFE_AGES)[number], markets: readonly ChapterMarket[] = seededLifeMarketsV3(SEED)) {
  const { world, entryDay } = openChapterMarket(markets[LIFE_AGES.indexOf(age)]!, HOLIDAYS);
  const deadline = chapterDeadline(world.calendar, entryDay);
  const fresh = (): Account => ({ ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: age,
    lifeEventDays: deadline.day - entryDay + 1 });
  const lunchDays = (account = fresh()) => {
    const days: number[] = [];
    for (let day = entryDay + 10; day < deadline.day - 5; day++) if (isLunchScheduled(account, world, day)) days.push(day);
    return days;
  };
  return { age, world, calendar: world.calendar, entryDay, deadline, fresh, lunchDays };
}
type Chapter = ReturnType<typeof chapter>;

const forced = (day: number) => ({ day, minute: TIME.preOpen, kind: 'sell' as const, amount: 1, stock: 'x', qty: 1, price: 1, forced: true });
const recovery = (c: Chapter, kind: RecoveryEvent['kind'], day: number): Account['recovery'] => ({
  phase: 'normal', remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false,
  events: [{ kind, age: c.age, date: c.calendar.dateOf(day), minute: TIME.afterClose, amount: 1, before: 2, adjusted: 1, liquidated: 0 }],
});
const dayRecord = (c: Chapter, day: number, cash: number) => ({ day, date: c.calendar.dateOf(day), before: cash, total: cash, cash,
  cashFlow: 0, pnl: 0, pnlRate: 0, flags: [], lossStreak: 0, winStreak: 0, line: '', lineRule: '', holdings: [] }) as unknown as Account['days'][number];

/** 클라이언트·서버가 입력마다 하는 것처럼, 지금 계좌로 다 카드 때를 적는다 */
function note(c: Chapter, account: Account, ids: readonly string[], at: GameTime) {
  account.at = at;
  noteBridgeTimes(account, c.calendar, bridgeCardTimes(c.age, account, c.deadline, ids, c.calendar));
}

function bridgeOpen(c: Chapter, account: Account, ids: readonly string[], step: string, at: GameTime) {
  return bundleWindows(c.age, { ...account, at }, c.deadline, ids, c.calendar, undefined, at)
    .some(window => window.step === step && bundleActive(window, at));
}

/** 그날 뜬 생활 카드가 모두 다 카드 시각과 storyGap분 이상 떨어져 있다 */
function lifeCardsClear(account: Account, day: number) {
  const bridge = bridgeMinutesOn(account, day);
  expect(bridge.length).toBeGreaterThan(0);
  for (const card of account.cards.filter(card => card.day === day)) {
    for (const minute of bridge) expect(Math.abs(card.minute - minute), `${card.card} ${card.minute}`).toBeGreaterThanOrEqual(LIFE.storyGap);
  }
}

describe('다 카드 때의 기록', () => {
  it('오늘까지 적힌 때는 남기고, 오늘부터의 때만 새로 적는다. 남을 때가 없으면 값을 지운다', () => {
    const c = chapter(35);
    const account = c.fresh();
    const t = (offset: number, minute = 19 * 60 + 30): GameTime => ({ day: c.entryDay + offset, minute });
    account.at = t(1, 9 * 60);
    noteBridgeTimes(account, c.calendar, [t(8), t(3), t(3)]);
    expect(account.lifeCardLog?.bridge).toEqual([t(3), t(8)]);
    // 사흘째 밤에 계획이 바뀌어도(그날 카드를 고른 뒤 등) 그날 기록은 그대로다. 오늘 뒤의 때는 새 계획으로 바꾼다
    account.at = t(3, 21 * 60);
    noteBridgeTimes(account, c.calendar, [t(12, 21 * 60 + 10)]);
    expect(account.lifeCardLog?.bridge).toEqual([t(3), t(12, 21 * 60 + 10)]);
    expect(bridgeMinutesOn(account, t(3).day)).toEqual([19 * 60 + 30]);
    expect(validLifeCardLog(account.lifeCardLog)).toBe(true);
    account.at = t(20, 9 * 60);
    noteBridgeTimes(account, c.calendar, []);
    expect(account.lifeCardLog?.bridge).toEqual([t(3), t(12, 21 * 60 + 10)]);
    const empty = c.fresh();
    noteBridgeTimes(empty, c.calendar, []);
    expect(empty.lifeCardLog?.bridge).toBeUndefined();
  });

  it('저장 검사: 빈 배열, 시각이 아닌 값, 너무 많은 기록은 받지 않는다', () => {
    const c = chapter(35);
    const account = c.fresh();
    noteBridgeTimes(account, c.calendar, [{ day: c.entryDay + 4, minute: 1170 }]);
    const log = account.lifeCardLog!;
    expect(validLifeCardLog(log)).toBe(true);
    expect(validLifeCardLog({ ...log, bridge: [] })).toBe(false);
    expect(validLifeCardLog({ ...log, bridge: [{ day: 1.5, minute: 600 }] })).toBe(false);
    expect(validLifeCardLog({ ...log, bridge: [{ day: 3, minute: Number.NaN }] })).toBe(false);
    expect(validLifeCardLog({ ...log, bridge: Array.from({ length: 41 }, (_, day) => ({ day, minute: 600 })) })).toBe(false);
  });

  it('life-v1·v2 판에는 적지 않는다', () => {
    const c = chapter(35, seededLifeMarketsV2(SEED));
    const account = c.fresh();
    account.ledger.push(forced(c.entryDay + 20));
    note(c, account, JIAN, { day: c.entryDay + 20, minute: 9 * 60 });
    expect(account.lifeCardLog?.bridge).toBeUndefined();
    noteBridgeTimes(account, c.calendar, [{ day: c.entryDay + 21, minute: 1170 }]);
    expect(account.lifeCardLog?.bridge).toBeUndefined();
  });
});

describe('다 카드가 있는 날의 점심 내기와 생활 카드', () => {
  it('점심 내기는 그날 열지 않고, 다음 내기 날에는 연다', () => {
    const c = chapter(29);
    const [day, next] = c.lunchDays();
    const account = c.fresh();
    account.at = { day: c.entryDay, minute: TIME.wakeMinute };
    noteBridgeTimes(account, c.calendar, [{ day: day!, minute: 19 * 60 + 10 }]);
    expect(isLunchScheduled(account, c.world, day!)).toBe(false);
    sync(account, c.world, { day: day!, minute: LUNCH_BET_RULES.offerMinute });
    expect(lunchBetOn(account, day!)).toBeUndefined();
    expect(isLunchScheduled(account, c.world, next!)).toBe(true);
    sync(account, c.world, { day: next!, minute: LUNCH_BET_RULES.offerMinute });
    expect(lunchBetOn(account, next!)).toBeDefined();
  });

  it('생활 카드는 다 카드 시각의 앞뒤 60분을 피한다', () => {
    const c = chapter(29);
    const plain = c.fresh();
    sync(plain, c.world, { day: c.entryDay + 80, minute: TIME.afterClose });
    const target = plain.cards.find(card => card.day > c.entryDay + 10 && !lifeCardById(card.card, true)?.always)!;
    expect(target).toBeDefined();
    const account = c.fresh();
    account.at = { day: c.entryDay, minute: TIME.wakeMinute };
    noteBridgeTimes(account, c.calendar, [{ day: target.day, minute: target.minute }]);
    sync(account, c.world, { day: target.day, minute: TIME.afterClose });
    expect(account.cards.some(card => card.day === target.day && card.minute === target.minute)).toBe(false);
    lifeCardsClear(account, target.day);
  });
});

describe('겹치는 날', () => {
  it('반대매매 날: 조용한 날이라 무작위 생활 카드는 쉬어도 다1은 21:30에 뜨고, 그날 점심 내기는 없다', () => {
    const c = chapter(35);
    const ids: string[] = [];
    const day = c.lunchDays().find(candidate => {
      const account = c.fresh();
      account.ledger.push(forced(candidate));
      return bridgeCardTimes(35, account, c.deadline, ids, c.calendar).some(t => t.day === candidate);
    })!;
    expect(day).toBeDefined();
    const account = c.fresh();
    account.ledger.push(forced(day));
    note(c, account, ids, { day, minute: TIME.wakeMinute });
    expect(bridgeMinutesOn(account, day)).toEqual([21 * 60 + 30]);
    expect(isLunchScheduled(account, c.world, day)).toBe(false);
    const night = { day, minute: 21 * 60 + 30 };
    expect(quietAfterBigEvent(account, c.calendar, night)).toBe(true);
    expect(bridgeOpen(c, account, ids, 'bridge-margin-night-35', night)).toBe(true);
    account.at = { day: c.entryDay, minute: TIME.wakeMinute };
    sync(account, c.world, { day, minute: TIME.afterClose });
    expect(account.cards.filter(card => card.day === day && !lifeCardById(card.card, true)?.always)).toEqual([]);
    lifeCardsClear(account, day);
  });

  it('파산 뒤 첫 주: 조용한 날 안에서도 다2가 뜨고, 다2가 뜨는 날의 점심 내기는 쉬고 생활 카드는 19:30을 피한다', () => {
    const c = chapter(35);
    const lunch = new Set(c.lunchDays());
    let found: { bankrupt: number; tell: GameTime } | undefined;
    for (let bankrupt = c.entryDay + 10; bankrupt < c.deadline.day - 40 && !found; bankrupt++) {
      const account = { ...c.fresh(), recovery: recovery(c, 'bankrupt', bankrupt) };
      const tell = bridgeCardTimes(35, account, c.deadline, JIAN, c.calendar)[0];
      if (tell && lunch.has(tell.day)) found = { bankrupt, tell };
    }
    expect(found).toBeDefined();
    const { bankrupt, tell } = found!;
    expect(tell.minute).toBe(19 * 60 + 30);
    // 그 전날 반대매매가 한 번 더 나서 다2가 뜨는 날도 조용한 날이다
    const account = { ...c.fresh(), recovery: recovery(c, 'bankrupt', bankrupt) };
    account.ledger.push(forced(tell.day - 1));
    const ids = [...JIAN, 'bridge-margin-night-35:missed'];
    expect(bridgeCardTimes(35, account, c.deadline, ids, c.calendar).map(t => t.day)).toContain(tell.day);
    note(c, account, ids, { day: bankrupt, minute: TIME.afterClose });
    expect(quietAfterBigEvent(account, c.calendar, tell)).toBe(true);
    expect(bridgeOpen(c, account, ids, 'bridge-tell-35', tell)).toBe(true);
    expect(isLunchScheduled(account, c.world, tell.day)).toBe(false);
    account.at = { day: c.entryDay, minute: TIME.wakeMinute };
    sync(account, c.world, { day: tell.day, minute: TIME.afterClose });
    expect(lunchBetOn(account, tell.day)).toBeUndefined();
    lifeCardsClear(account, tell.day);
  });

  it('45세 다 갚은 날: 결산 전에는 열릴 수 있는 때로 적어 12:10의 점심 내기가 쉬고, 결산에서 한 달 치가 모자라 닫히면 다음 저녁을 기다린다', () => {
    const c = chapter(45);
    const day = c.lunchDays().find(candidate => candidate > c.entryDay + 30)!;
    const account = { ...c.fresh(), recovery: recovery(c, 'recovered', day) };
    note(c, account, [], { day, minute: TIME.wakeMinute });
    expect(bridgeMinutesOn(account, day)).toEqual([21 * 60 + 10]);
    expect(isLunchScheduled(account, c.world, day)).toBe(false);
    expect(isLunchScheduled({ ...c.fresh(), recovery: recovery(c, 'recovered', day) }, c.world, day)).toBe(true);
    // 결산 현금이 한 달 치(월세 + 하루 생활비×30)에 못 미치면 그날은 열지 않는다.
    // 그날 판정은 그대로 두고, 아직 기록이 없는 다음 저녁 21:10을 기다린다(3회차 재주행 1·3·9번)
    const closed = structuredClone(account);
    closed.days = [dayRecord(c, day, -1)];
    note(c, closed, [], { day, minute: TIME.afterClose + 10 });
    const waiting = bridgeCardTimes(45, closed, c.deadline, [], c.calendar);
    expect(waiting).toHaveLength(1);
    expect(waiting[0]?.day).toBeGreaterThan(day);
    expect(waiting[0]?.minute).toBe(21 * 60 + 10);
    expect(bridgeMinutesOn(closed, day)).toEqual([21 * 60 + 10]);
    expect(isLunchScheduled(closed, c.world, day)).toBe(false);
    // 결산 현금이 한 달 치 이상이면 21:10에 뜨고, 1원이라도 모자라면 그날은 열지 않는다
    const costs = livingCosts(account);
    const month = costs.rent + costs.livingPerDay * 30;
    const paid = structuredClone(account);
    paid.days = [dayRecord(c, day, month)];
    expect(bridgeOpen(c, paid, [], 'bridge-paid-off-45', { day, minute: 21 * 60 + 10 })).toBe(true);
    const short = structuredClone(account);
    short.days = [dayRecord(c, day, month - 1)];
    expect(bridgeOpen(c, short, [], 'bridge-paid-off-45', { day, minute: 21 * 60 + 10 })).toBe(false);
  });
});
