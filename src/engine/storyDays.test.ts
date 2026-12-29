// 대본 0편 5절 「하루 한 편」: 새 이야기 일곱 편(점심 내기·사흘·돌아온 사람·인증방·아버지의 증권 통장·한정판·희망퇴직)
// 카드가 같은 날 겹치지 않는지 시드 여러 개와 나이마다 달력으로 확인한다. 판의 기록과 상관없이 열릴 수 있는 날을 모두 센다.
// 사흘(이야기 2)은 파산한 날로 열리는 날이 정해져, 시드마다 파산한 날을 하루씩 옮겨 가며 따로 센다.
import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { RETIRE_OFFER_STORY } from '../data/stories/earlyRetirement.ts';
import { LUNCH_BET_RULES, type LunchBetAge } from '../data/stories/lunchBet.ts';
import { blindDateWindows } from './blindDateWindows.ts';
import { careerWindow } from './careerStory.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { playerStart } from './clock.ts';
import { specialDaysOf } from './conditions.ts';
import { FIRST_EMPLOYER } from '../data/employment.ts';
import { bundleCardOpenings } from './lifeStoryBundle.ts';
import { newAccount } from './player.ts';
import { THREE_DAYS_AGES, THREE_DAYS_SPAN, threeDaysStart } from './threeDays.ts';
import { STORY_CLEAR_DATES, STORY_DEFERRALS, STORY_RAIN_DATES } from '../data/stories/index.ts';
import { isLunchScheduled, lunchBetOn, lunchOfferStep, lunchSchedule } from './lunchBet.ts';
import { PROOF_ROOM_STORY } from '../data/stories/proofRoom.ts';
import { bundleWindows } from './lifeStoryBundle.ts';
import { proofRoomOf } from './proofRoomStory.ts';
import type { Account } from './account/state.ts';

const SEEDS = ['0123456789abcdef0123456789abcdef', 'ffffffffffffffffffffffffffffffff', '13579bdf02468ace13579bdf02468ace',
  '00000000000000000000000000000007', 'deadbeefdeadbeefdeadbeefdeadbeef', '8badf00d8badf00d8badf00d8badf00d'];
const NEW_STORIES = new Set(['returned', 'passbook', RETIRE_OFFER_STORY, 'limited-draw', PROOF_ROOM_STORY]);
const RETIRE_DATES = { 55: ['02-26', '03-04', '03-11', '03-19', '04-30', '10-07'], 67: ['04-08'] } as const;

function days(seed: string, age: (typeof LIFE_AGES)[number]) {
  const { world, entryDay } = openChapterMarket(seededLifeMarketsV3(seed)[LIFE_AGES.indexOf(age)]!, HOLIDAYS);
  const { calendar } = world;
  const deadline = chapterDeadline(calendar, entryDay);
  const opens = new Map<number, string[]>();
  const add = (day: number, what: string) => opens.set(day, [...opens.get(day) ?? [], what]);
  // 날을 옮긴 카드(`moved`)는 희망퇴직하고 나간 판에만 열린다. 그 판은 직장이 없어 점심 내기가 없으므로 따로 센다.
  const exitedOnly = new Map<number, string[]>();
  for (const open of bundleCardOpenings(age, entryDay, deadline, calendar)) {
    if (open.moved) exitedOnly.set(open.day, [...exitedOnly.get(open.day) ?? [], `${open.story}:${open.step}`]);
    else add(open.day, `${open.story}:${open.step}`);
  }
  for (const window of blindDateWindows(age, entryDay, deadline, [], calendar)) add(window.from.day, `blind-date:${window.step}`);
  const career = careerWindow(age, entryDay, deadline, [], calendar);
  if (career) add(career.from.day, 'career');
  const lunch = (LUNCH_BET_RULES.ages as readonly number[]).includes(age)
    ? lunchSchedule(world.seed, FIRST_EMPLOYER.id, age as LunchBetAge,
      playerStart(calendar, `${calendar.dateOf(entryDay).slice(0, 4)}-${LUNCH_BET_RULES.firstDates[age as LunchBetAge]}`).day,
      entryDay, deadline.day, calendar)
    : [];
  const date = (day: number) => calendar.dateOf(day).slice(5);
  const payday = (day: number) => specialDaysOf(calendar, day, entryDay).includes('payday');
  return { world, calendar, entryDay, deadline, opens, exitedOnly, lunch, date, payday };
}

/** 인증방 초대(05-18)와 점심 내기를 쉬는 마지막 날 */
const PROOF_ROOM_INVITE = '2026-05-18';
const PROOF_ROOM_LUNCH_UNTIL = '2026-05-29';

/** 그 장의 첫 직장에 다니는 계좌. `bankrupt`를 주면 그 거래일에 생애 첫 파산이 났다 */
function employed(run: ReturnType<typeof days>, age: number, bankrupt?: number): Account {
  const { world, calendar, entryDay, deadline } = run;
  const base: Account = { ...newAccount(world, calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: age,
    lifeEventDays: deadline.day - entryDay + 1 };
  return bankrupt === undefined ? base : { ...base, recovery: { phase: 'recovered', remaining: null, adjusted: 0, saved: 0,
    shifts: 0, firstRebuy: false, events: [
      { kind: 'grace', age, date: calendar.dateOf(bankrupt - 5), minute: 1200, amount: 0 },
      { kind: 'bankrupt', age, date: calendar.dateOf(bankrupt), minute: 1200, amount: 1, before: 2, adjusted: 1, liquidated: 0 },
    ] } };
}

/** 그날 12:30에 열려 있는 인증방 초대(엔진이 조건까지 본 창) */
function inviteOpen(run: ReturnType<typeof days>, account: Account): boolean {
  const at = { day: run.calendar.indexOf(PROOF_ROOM_INVITE), minute: 12 * 60 + 30 };
  return bundleWindows(29, { ...account, at }, run.deadline, [], run.calendar, undefined, at)
    .some(window => window.card.story === PROOF_ROOM_STORY && window.step === 'proof-room-invite');
}

describe.each(SEEDS)('시드 %s', seed => {
  it.each(LIFE_AGES)('%i세: 새 이야기 카드는 하루 한 편이고 점심 내기는 카드가 열리는 날과 월급날에 쉰다', age => {
    const { opens, exitedOnly, lunch, date, payday } = days(seed, age);
    const merged = new Map(opens);
    for (const [day, list] of exitedOnly) merged.set(day, [...merged.get(day) ?? [], ...list]);
    for (const [day, list] of merged) {
      const stories = new Set(list.map(item => item.split(':')[0]).filter(story => NEW_STORIES.has(story!)));
      expect(stories.size, `${date(day)} ${list.join(', ')}`).toBeLessThanOrEqual(1);
      // 새 이야기 카드는 날짜가 고정된 다른 카드·월급날과 같은 날 열리지 않는다
      if (list.some(item => item.startsWith(`${RETIRE_OFFER_STORY}:`))) {
        expect(list, date(day)).toHaveLength(1);
        expect(payday(day), date(day)).toBe(false);
      }
    }
    for (const day of lunch) {
      expect(opens.get(day) ?? [], date(day)).toEqual([]);
      expect(payday(day), date(day)).toBe(false);
    }
  });

  it.each(LUNCH_BET_RULES.ages)('%i세: 점심 내기는 반대매매가 난 날과 인증방 초대가 뜬 판의 05-18~05-29에 쉰다', age => {
    const run = days(seed, age);
    const account = employed(run, age);
    const room = age === 29 && !!proofRoomOf(run.calendar);
    if (room) expect(inviteOpen(run, account)).toBe(true);
    const [from, until] = [run.calendar.indexOf(PROOF_ROOM_INVITE), run.calendar.indexOf(PROOF_ROOM_LUNCH_UNTIL)];
    let held = 0;
    for (const day of run.lunch) {
      const paused = room && day >= from && day <= until;
      expect(isLunchScheduled(account, run.world, day), run.date(day)).toBe(!paused);
      if (paused) continue;
      const forced = { ...account, lunchBets: [], ledger: [{ kind: 'sell' as const, day, minute: 9 * 60, stock: 'x', qty: 1,
        price: 1, forced: true }] } as unknown as Account;
      lunchOfferStep(forced, run.world, day);
      expect(lunchBetOn(forced, day), `${run.date(day)} 반대매매`).toBeUndefined();
      const plain = { ...account, lunchBets: [] };
      lunchOfferStep(plain, run.world, day);
      expect(lunchBetOn(plain, day), run.date(day)).toBeDefined();
      held++;
    }
    expect(held).toBeGreaterThan(0);
  });

  it('희망퇴직 카드는 대본의 날짜에 열린다', () => {
    for (const age of [55, 67] as const) {
      const { opens, date } = days(seed, age);
      const retire = [...opens].filter(([, list]) => list.some(item => item.startsWith(`${RETIRE_OFFER_STORY}:`)))
        .map(([day]) => date(day)).sort();
      expect(retire, String(age)).toEqual(RETIRE_DATES[age]);
    }
  });
});

/** 사흘 동안 새로 열리지 않는 카드: 다른 이야기의 첫 카드와 희망퇴직의 공고(0편 5절 「사흘」 줄) */
const HELD = new Set(STORY_DEFERRALS.flatMap(rule => [rule.trigger, ...rule.then ?? []]));


/** 대본에 적힌 비 날짜. 사흘에 밀린 판을 위해 더한 한 주 뒤 날짜는 뺀다 */
const SCRIPTED_RAIN = STORY_RAIN_DATES.filter(date => {
  const before = new Date(`${date}T00:00:00Z`);
  before.setUTCDate(before.getUTCDate() - 7);
  return !STORY_RAIN_DATES.includes(before.toISOString().slice(0, 10));
});

/** 사흘을 여러 판에서 본다. 시드마다 파산한 날을 장 처음부터 끝까지 하루씩 옮긴다 */
const THREE_DAYS_SEEDS = SEEDS.slice(0, 3);

describe.each(THREE_DAYS_SEEDS)('사흘이 열린 판 %s', seed => {
  it.each(THREE_DAYS_AGES)('%i세: 어느 날 파산해도 사흘 동안 다른 이야기의 첫 카드와 점심 내기가 열리지 않는다', age => {
    const run = days(seed, age);
    const { world, calendar, entryDay, deadline } = run;
    const base = employed(run, age);
    const room = age === 29 && !!proofRoomOf(calendar);
    const [invite, until] = [calendar.indexOf(PROOF_ROOM_INVITE), calendar.indexOf(PROOF_ROOM_LUNCH_UNTIL)];
    // 점심 내기가 있는 나이라면 사흘이 없는 판에는 내기가 잡힌다
    const lunchDays = Array.from({ length: deadline.day - entryDay }, (_, i) => entryDay + i)
      .filter(day => isLunchScheduled(base, world, day));
    expect(lunchDays.length > 0).toBe((LUNCH_BET_RULES.ages as readonly number[]).includes(age));
    // 대본이 비를 전제로 쓴 날(한 주 앞이 비 날짜가 아닌 날)에 여는 카드. 사흘이 밀어도 그 카드는 비 오는 날에 열린다
    const rainy = new Set(bundleCardOpenings(age, entryDay, deadline, calendar, base)
      .filter(open => SCRIPTED_RAIN.includes(calendar.dateOf(open.day))).map(open => open.step));
    const plain = new Set(bundleCardOpenings(age, entryDay, deadline, calendar, base).map(open => `${open.step}:${open.day}`));
    let opened = 0;
    let roomHeld = 0;
    let movedDays = 0;
    let clear = 0;
    let runs = 0;
    let yields = 0;
    for (let bankrupt = entryDay + 5; bankrupt < deadline.day; bankrupt++) {
      const account = employed(run, age, bankrupt);
      const first = threeDaysStart(account, calendar);
      if (first === undefined) continue;
      opened++;
      const last = first + THREE_DAYS_SPAN - 1;
      const openings = bundleCardOpenings(age, entryDay, deadline, calendar, account);
      const during = openings.filter(open => open.day >= first && open.day <= last);
      const where = `${calendar.dateOf(bankrupt)} 파산`;
      expect(during.filter(open => open.story === 'three-days').length, where).toBeGreaterThan(0);
      expect(during.filter(open => HELD.has(open.step)).map(open => open.step), where).toEqual([]);
      for (let day = first; day <= last; day++) expect(isLunchScheduled(account, world, day), where).toBe(false);
      // 사흘 때문에 날을 옮긴 다른 이야기 카드가 열리는 날에도 점심 내기를 쉰다
      for (const open of openings.filter(item => item.story !== 'three-days' && !plain.has(`${item.step}:${item.day}`))) {
        movedDays++;
        expect(isLunchScheduled(account, world, open.day), `${where} ${open.step}`).toBe(false);
      }
      for (const open of openings.filter(item => rainy.has(item.step))) {
        expect(STORY_RAIN_DATES, `${where} ${open.step}`).toContain(calendar.dateOf(open.day));
      }
      // 맑은 노을의 달리기 모임 안내는 사흘에 밀리지 않고 맑음으로 정해 둔 07-13에 열린다
      for (const open of openings.filter(item => item.step === 'running-offer')) {
        runs++;
        expect([calendar.dateOf(open.day), STORY_CLEAR_DATES.includes(calendar.dateOf(open.day))], where).toEqual(['2026-07-13', true]);
      }
      // 맑은 밤의 공원 입구(R5c)는 밀린 판에서도 맑음으로 정해 둔 날에 열린다
      for (const open of openings.filter(item => item.step === 'returned-again')) {
        clear++;
        expect(STORY_CLEAR_DATES, `${where} ${open.step}`).toContain(calendar.dateOf(open.day));
      }
      // 「돌아온 사람」이 한 주 밀려 마지막 카페가 12-05가 된 판만 아버지의 전화가 다음 거래일 같은 시각으로 간다(0편 5절)
      if (age === 45) {
        const find = (step: string) => openings.find(open => open.step === step)!;
        const yielded = calendar.dateOf(find('returned-again-45').day) === '2042-12-05';
        if (yielded) yields++;
        const call = find('passbook-father-call');
        expect([calendar.dateOf(call.day), call.minute], where).toEqual([yielded ? '2042-12-08' : '2042-12-05', 20 * 60 + 10]);
        expect(calendar.dateOf(find('passbook-parcel').day), where).toBe('2042-12-02');
      }
      // 새 이야기의 첫 카드는 사흘 밖에서도 하루 한 편이다(사흘이 민 날짜까지 센다)
      const starts = new Map<number, Set<string>>();
      for (const open of openings) {
        if (open.moved || open.story === 'three-days' || !NEW_STORIES.has(open.story)) continue;
        starts.set(open.day, new Set([...starts.get(open.day) ?? [], open.story]));
      }
      for (const [day, list] of starts) {
        expect(list.size, `${where} ${calendar.dateOf(day)} ${[...list].sort()}`).toBeLessThanOrEqual(1);
      }
      if (!room) continue;
      // 초대 날에 사흘이 진행 중이면 초대가 뜨지 않고, 그 판은 05-18~05-29에도 점심 내기를 쉬지 않는다
      const inviteHeld = invite >= first && invite <= last;
      if (inviteHeld) roomHeld++;
      expect(inviteOpen(run, account), where).toBe(!inviteHeld);
      for (let day = invite; day <= until; day++) {
        if (day >= first && day <= last) continue;
        const scheduled = run.lunch.includes(day);
        expect(isLunchScheduled(account, world, day), `${where} ${calendar.dateOf(day)}`).toBe(inviteHeld && scheduled);
      }
    }
    expect(opened).toBeGreaterThan(0);
    expect(clear > 0, `${age}세 R5c`).toBe(age === 35);
    expect(runs > 0, `${age}세 달리기 모임`).toBe(age === 29);
    expect(yields > 0, `${age}세 아버지의 전화`).toBe(age === 45);
    if (age !== 29) expect(movedDays).toBeGreaterThan(0);
    if (room) expect(roomHeld).toBe(THREE_DAYS_SPAN);
  });

  it.each(LUNCH_BET_RULES.ages)('%i세: 사흘 뒤 다시 산 날과 그 다음 거래일(문자·답장 카드)에는 점심 내기를 쉰다', age => {
    const run = days(seed, age);
    const { world, calendar, deadline } = run;
    let checked = 0;
    for (const lunchDay of run.lunch) {
      // 그 점심 내기 날의 오전, 또는 그 앞 거래일에 다시 산 판. 사흘은 더 앞에서 끝났다
      for (const rebuy of [lunchDay, lunchDay - 1]) {
        const bankrupt = rebuy - THREE_DAYS_SPAN - 2;
        if (bankrupt - 5 < run.entryDay) continue;
        const account = employed(run, age, bankrupt);
        const first = threeDaysStart(account, calendar);
        if (first === undefined || rebuy < first + THREE_DAYS_SPAN || rebuy >= deadline.day) continue;
        // 인증방 때문에 쉬는 날(29세 05-18~05-29)은 빼고 본다
        if (!isLunchScheduled(account, world, lunchDay)) continue;
        account.ledger = [{ kind: 'buy', day: rebuy, minute: 10 * 60, amount: -1, stock: 'x', qty: 1, price: 1 }];
        expect(isLunchScheduled(account, world, lunchDay), `${calendar.dateOf(rebuy)} 다시 삼`).toBe(false);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
