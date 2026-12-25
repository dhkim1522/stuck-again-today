// 1회차 재주행 가2: 큰 사건 뒤 3거래일은 생활 카드(그날만의 카드 빼고)와 점심 내기를 쉰다.
import { describe, expect, it } from 'vitest';
import { FIRST_EMPLOYER } from '../data/employment.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeCardById } from '../data/lifeCardCatalog.ts';
import { seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { LUNCH_BET_RULES } from '../data/stories/lunchBet.ts';
import { TIME } from '../data/time.ts';
import { notePartner, validLifeCardLog } from './account/lifeCardLog.ts';
import type { Account } from './account/state.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import type { ChapterMarket } from './chapterProgress.ts';
import type { GameTime } from './clock.ts';
import { isLunchScheduled, lunchBetOn } from './lunchBet.ts';
import { newAccount, sync } from './player.ts';
import { QUIET_TRADING_DAYS, quietAfterBigEvent, quietEvents } from './quietDays.ts';

const SEED = '0123456789abcdef0123456789abcdef';

function chapter(age: (typeof LIFE_AGES)[number], markets: readonly ChapterMarket[] = seededLifeMarketsV3(SEED)) {
  const { world, entryDay } = openChapterMarket(markets[LIFE_AGES.indexOf(age)]!, HOLIDAYS);
  const deadline = chapterDeadline(world.calendar, entryDay);
  const account: Account = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: age,
    lifeEventDays: deadline.day - entryDay + 1 };
  return { world, account, entryDay, deadline };
}

const forced = (at: GameTime) => ({ day: at.day, minute: at.minute, kind: 'sell' as const, amount: 1, stock: 'x', qty: 1, price: 1, forced: true });

describe('조용한 날의 판정', () => {
  it('사건이 있던 그 때부터 그 뒤 3거래일의 끝까지다', () => {
    const { world, account, entryDay } = chapter(35);
    const at = { day: entryDay + 20, minute: TIME.preOpen };
    account.ledger.push(forced(at));
    const quiet = (day: number, minute: number) => quietAfterBigEvent(account, world.calendar, { day, minute });
    expect(quiet(at.day, at.minute - 1)).toBe(false);
    expect(quiet(at.day, at.minute)).toBe(true);
    expect(quiet(at.day + QUIET_TRADING_DAYS, TIME.afterClose)).toBe(true);
    expect(quiet(at.day + QUIET_TRADING_DAYS + 1, TIME.preOpen)).toBe(false);
    expect(quietEvents(account, world.calendar).map(event => event.kind)).toEqual(['marginCall']);
  });

  it('예전 판(life-v2)은 같은 일이 있어도 쉬지 않는다', () => {
    const { world, account, entryDay } = chapter(35, seededLifeMarketsV2(SEED));
    account.ledger.push(forced({ day: entryDay + 20, minute: TIME.preOpen }));
    expect(quietAfterBigEvent(account, world.calendar, { day: entryDay + 21, minute: 9 * 60 })).toBe(false);
  });

  it('파산, 퇴사·전업, 희망퇴직 신청을 센다. 이직과 장 끝의 정년은 세지 않는다', () => {
    const { world, account, entryDay } = chapter(55);
    const day = (n: number) => ({ day: entryDay + n, minute: 18 * 60 });
    account.recovery = { phase: 'normal', remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false, events: [
      { kind: 'bankrupt', age: 55, date: world.calendar.dateOf(entryDay + 5), minute: TIME.afterClose, amount: 0 },
      { kind: 'bankrupt', age: 45, date: world.calendar.dateOf(entryDay + 6), minute: TIME.afterClose, amount: 0 },
    ] };
    const employer = { ...FIRST_EMPLOYER, salary: 3_000_000 } as never;
    account.employment = { version: 1, applications: [], completedTradingDays: 0, history: [
      { mode: 'employed', employer, age: 55, at: day(10), date: '' },
      { mode: 'unemployed', age: 55, at: day(30), date: '' },
      { mode: 'investor', age: 55, at: day(40), date: '' },
      { mode: 'employed', employer, age: 55, at: day(50), date: '' },
      { mode: 'investor', age: 55, at: day(60), date: '' },
      { mode: 'retired', age: 55, at: day(70), date: '' },
    ], retireOffer: { at: day(80) } } as never;
    expect(quietEvents(account, world.calendar)).toEqual([
      { kind: 'bankrupt', at: { day: entryDay + 5, minute: TIME.afterClose } },
      { kind: 'leftJob', at: day(30) },
      { kind: 'leftJob', at: day(60) },
      { kind: 'retireOfferApplied', at: day(80) },
    ]);
  });

  it('이별은 사귀던 사이가 끝난 계좌의 시각이다. 다시 만나면 지운다', () => {
    const { world, account, entryDay } = chapter(35);
    account.at = { day: entryDay + 3, minute: 19 * 60 };
    notePartner(account, world.calendar, false);
    expect(account.lifeCardLog?.partnerEnded).toBeUndefined();
    notePartner(account, world.calendar, true);
    account.at = { day: entryDay + 9, minute: 19 * 60 + 30 };
    notePartner(account, world.calendar, false);
    expect(account.lifeCardLog).toMatchObject({ partnerEnded: { day: entryDay + 9, minute: 19 * 60 + 30 } });
    expect(account.lifeCardLog?.partner).toBeUndefined();
    expect(quietAfterBigEvent(account, world.calendar, { day: entryDay + 10, minute: 9 * 60 })).toBe(true);
    notePartner(account, world.calendar, true);
    expect(account.lifeCardLog?.partnerEnded).toBeUndefined();
  });

  it('실제 시계의 소수 분에 끝난 이별도 저장 검사를 지난다', () => {
    // 재주행 long-partner 35세 06-15 18:00.344 「교제를 정리한다」 뒤 「기록을 저장하거나 읽을 수 없어요」가 떴다
    const { world, account, entryDay } = chapter(35);
    notePartner(account, world.calendar, true);
    account.at = { day: entryDay + 9, minute: 1080.344 };
    notePartner(account, world.calendar, false);
    expect(account.lifeCardLog?.partnerEnded).toEqual({ day: entryDay + 9, minute: 1080.344 });
    expect(validLifeCardLog(account.lifeCardLog)).toBe(true);
    expect(validLifeCardLog({ ...account.lifeCardLog, partnerEnded: { day: entryDay, minute: Number.NaN } })).toBe(false);
    expect(validLifeCardLog({ ...account.lifeCardLog, partnerEnded: { day: entryDay, minute: 2880 } })).toBe(false);
    expect(validLifeCardLog({ ...account.lifeCardLog, partnerEnded: { day: 1.5, minute: 600 } })).toBe(false);
  });
});

describe('조용한 날에 쉬는 것', () => {
  it('생활 카드: 사건 다음 날부터 사흘은 그날만의 카드만 뜬다', () => {
    // 사건이 없을 때 카드가 뜨는 날들을 먼저 본다
    const plain = chapter(35);
    sync(plain.account, plain.world, { day: plain.entryDay + 60, minute: TIME.afterClose });
    const random = plain.account.cards.filter(card => card.day > plain.entryDay + 10 && !lifeCardById(card.card, true)?.always);
    const target = random[0]!;
    expect(target).toBeDefined();
    const quiet = chapter(35);
    const event = { day: target.day - 1, minute: 19 * 60 };
    quiet.account.lifeCardLog = { seen: [], picked: [], here: [], partnerEnded: event };
    sync(quiet.account, quiet.world, { day: plain.entryDay + 60, minute: TIME.afterClose });
    const inQuiet = quiet.account.cards.filter(card => card.day >= event.day && card.day <= event.day + QUIET_TRADING_DAYS &&
      (card.day > event.day || card.minute >= event.minute));
    expect(inQuiet.filter(card => !lifeCardById(card.card, true)?.always)).toEqual([]);
    // 쉬는 기간이 지나면 다시 뜬다
    expect(quiet.account.cards.some(card => card.day > event.day + QUIET_TRADING_DAYS && !lifeCardById(card.card, true)?.always)).toBe(true);
  });

  it('점심 내기: 조용한 날에는 열지 않고, 지나면 다시 연다', () => {
    const { world, account, entryDay, deadline } = chapter(29);
    const days: number[] = [];
    for (let day = entryDay; day <= deadline.day; day++) if (isLunchScheduled(account, world, day)) days.push(day);
    const [first, second] = days.filter(day => day > entryDay + 10);
    account.lifeCardLog = { seen: [], picked: [], here: [], partnerEnded: { day: first! - 1, minute: 19 * 60 } };
    sync(account, world, { day: first!, minute: LUNCH_BET_RULES.offerMinute });
    expect(lunchBetOn(account, first!)).toBeUndefined();
    const after = days.find(day => day > first! - 1 + QUIET_TRADING_DAYS)!;
    expect(after).toBeGreaterThanOrEqual(second!);
    sync(account, world, { day: after, minute: LUNCH_BET_RULES.offerMinute });
    expect(lunchBetOn(account, after)).toBeDefined();
  });
});
