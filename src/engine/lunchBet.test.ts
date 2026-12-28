// 이야기 1 「점심 내기」(life-v3 판). 대본 docs/game-2.0/revamp/stories/1-lunch-bet.md의 일정·순위·결산을 엔진에서 확인한다.
import { describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { LUNCH_BET_CARD, LUNCH_BET_RULES, type LunchBetAge } from '../data/stories/lunchBet.ts';
import { PROOF_ROOM_PLAIN, PROOF_ROOM_SCAM } from '../data/stories/proofRoom.ts';
import { STOCKS } from '../data/stocks.ts';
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
  applyLunchChoice, isLunchScheduled, lunchBetOn, lunchRival, lunchClose, lunchSettleStep, lunchStandings, lunchTotals, lunchTransferred,
  proofRoomLunch, validLunchBet, type LunchBet,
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

  it.each(AGES)('%i세 둘째 회부터는 10거래일 묶음마다 많아야 한 번이다(1회차 재주행 가3)', age => {
    const scheduled = chapter(age).days();
    expect(LUNCH_BET_RULES.blockDays).toBe(10);
    const blocks = scheduled.slice(1).map(day => Math.floor((day - scheduled[0]! - 1) / LUNCH_BET_RULES.blockDays));
    expect(new Set(blocks).size).toBe(blocks.length);
    expect(scheduled.length).toBeLessThanOrEqual(16);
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
    expect(lunchTransferred(account, bet)).toBe(true);
    expect(lunchTransferred(account, { workplace: 'first-office' })).toBe(false);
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
    // 연승·연패 글이 나간 날의 줄은 화면에 나가지 않았다. 나간 줄만 본다(3회차 재주행 11)
    const shown = bets.filter(bet => !bet.mood);
    shown.slice(1).forEach((bet, i) => expect(bet.line).not.toBe(shown[i]!.line));
    // 둘째 회부터 다섯 줄을 가장 덜 쓴 것부터 돌려 쓴다: 어느 때든 많이 쓴 줄과 적게 쓴 줄의 차이가 한 번을 넘지 않는다
    expect(bets[0]!.line).toBe(0);
    const used = new Map<number, number>();
    for (const bet of shown.slice(1)) {
      expect(bet.line).toBeGreaterThan(0);
      used.set(bet.line, (used.get(bet.line) ?? 0) + 1);
      const counts = [1, 2, 3, 4, 5].map(line => used.get(line) ?? 0);
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    }
    expect(bets.every(validLunchBet)).toBe(true);
    const totals = lunchTotals(account);
    expect(totals.played).toBe(bets.length);
    expect(totals.paid).toBe(bets.filter(bet => bet.result!.rank === 3 && bet.result!.paid).length);
    expect(new Set(bets.map(bet => bet.result!.rank)).size).toBeGreaterThan(1);
  });
});

describe('같은 말 다시 쓰지 않기 (3회차 재주행 11)', () => {
  it('연승·연패 글이 나간 날의 줄은 세지 않아, 다섯 줄을 다 보이기 전에는 같은 권유가 다시 나오지 않는다', () => {
    const { world, account, days } = chapter(45);
    const done = (rank: 1 | 2 | 3) => ({ rank, loser: rank === 3 ? 'me' as const : 'up' as const,
      changes: [0, 0, 0] as [number, number, number], paid: false, broke: false });
    const [first, ...rest] = days();
    noon(world, account, first!);
    const bets = account.lunchBets!;
    bets[0]!.result = done(2);
    // 매번 세 번째 날에 3연승 글이 나가게 둔다: 그날의 줄은 화면에 나가지 않는다
    let shown: number[] = [];
    for (const day of rest) {
      const offset = bets.length % 4;
      noon(world, account, day);
      const bet = lunchBetOn(account, day);
      if (!bet) continue;
      bet.result = done(offset === 3 ? 2 : 1);
      if (!bet.mood) shown.push(bet.line);
      if (shown.length === 5) {
        expect(new Set(shown).size).toBe(5);
        shown = [];
      }
    }
    expect(bets.some(bet => bet.mood)).toBe(true);
    expect(bets.filter(bet => !bet.mood).length).toBeGreaterThan(5);
  });
});

describe('저장 검사', () => {
  it('예전 저장의 0~3줄과 새 4·5줄을 읽고, 없는 줄은 막는다', () => {
    for (const line of [0, 1, 2, 3, 4, 5]) expect(validLunchBet({ day: 1, workplace: 'first-office', line })).toBe(true);
    for (const line of [6, -1, 1.5]) expect(validLunchBet({ day: 1, workplace: 'first-office', line })).toBe(false);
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

describe('인증방 뒤 한 번', () => {
  /** 사기인 방(갑옷산업)의 판. 6월 내기는 06-05, 06-16, 06-18, 06-24다. */
  const SCAM_SEED = '32534ebd44983280d56ed04352c9a016';
  const SEEN = [PROOF_ROOM_SCAM, 'proof-room-coworker:seen'];
  const offerAt = (day: number) => ({ day, minute: LUNCH_BET_RULES.offerMinute });
  const change = (world: GameWorld, id: string, day: number) => world.price(id, offerAt(day)) / world.day(day).stocks[id]!.base - 1;
  const risky = (world: GameWorld, day: number, but: string) => world.listedOn(world.calendar.dateOf(day))
    .filter(stock => stock.id !== but && stock.character !== 'bluechip' && stock.character !== 'defensive')
    .map(stock => ({ id: stock.id, change: change(world, stock.id, day) }));
  function june(ids: readonly string[] = SEEN) {
    const run = chapter(29, seededLifeMarketsV3(SCAM_SEED));
    const [first, second] = run.days().filter(day => run.world.calendar.dateOf(day).slice(5, 7) === '06');
    expect(run.world.calendar.dateOf(first!)).toBe('2026-06-05');
    /** 그날 12:10에 내기를 열고 끼어서 첫 종목을 낸다 */
    const play = (day: number, playIds: readonly string[] = ids) => {
      const bet = noon(run.world, run.account, day)!;
      const at = { day, minute: 740 };
      sync(run.account, run.world, at);
      expect(applyLunchChoice(run.account, run.world, at, 'join', playIds)).toBe(true);
      expect(applyLunchChoice(run.account, run.world, at, 'pick-0', playIds)).toBe(true);
      return bet;
    };
    return { ...run, first: first!, second: second!, play };
  }

  it('사기인 방이고 05-27의 동료를 본 판의 6월 첫 내기에는 동료가 가장 많이 내린 종목을 고른다', () => {
    const { world, account, first, play } = june();
    noon(world, account, first);
    expect(proofRoomLunch(account, world, first, SEEN)).toBe(true);
    const bet = play(first);
    expect(bet.mood).toBe('proofRoom');
    const { me, up, down } = bet.pick!;
    const fallen = risky(world, first, me).sort((x, y) => x.change - y.change || x.id.localeCompare(y.id));
    expect(up).toBe(fallen[0]!.id);
    expect(change(world, up, first)).toBeLessThan(0);
    // 동기는 평소대로 우량주·방어주 중 가장 많이 내린 것
    expect(STOCKS.find(stock => stock.id === down)!.character).toMatch(/bluechip|defensive/);
    expect(new Set([me, up, down]).size).toBe(3);
    expect(validLunchBet(bet)).toBe(true);
  });

  it('6월 둘째 내기, 근거가 모자란 판, 평범한 방의 판은 평소대로 오른 종목을 고른다', () => {
    const usual = (bet: LunchBet, world: GameWorld) => {
      expect(bet.mood).not.toBe('proofRoom');
      const rising = risky(world, bet.day, bet.pick!.me).sort((x, y) => y.change - x.change || x.id.localeCompare(y.id));
      expect(bet.pick!.up).toBe(rising[0]!.id);
    };
    const twice = june();
    twice.play(twice.first);
    noon(twice.world, twice.account, twice.second);
    expect(proofRoomLunch(twice.account, twice.world, twice.second, SEEN)).toBe(false);
    usual(twice.play(twice.second), twice.world);

    for (const ids of [[PROOF_ROOM_SCAM], ['proof-room-coworker:seen'], [PROOF_ROOM_SCAM, 'proof-room-coworker:missed'],
      [PROOF_ROOM_PLAIN, 'proof-room-coworker:seen'], []]) {
      const run = june(ids);
      usual(run.play(run.first), run.world);
    }
  });

  it('내기가 5월에 있었어도 6월의 첫 내기에 쓰고, 그 앞날에는 쓰지 않는다', () => {
    const { world, account, days } = chapter(29, seededLifeMarketsV3('279aff9c279aff9c279aff9c279aff9c'));
    const [may, firstJune] = days().filter(day => /-0[56]-/.test(world.calendar.dateOf(day)));
    expect([may, firstJune].map(day => world.calendar.dateOf(day!))).toEqual(['2026-05-13', '2026-06-16']);
    noon(world, account, may!);
    expect(proofRoomLunch(account, world, may!, SEEN)).toBe(false);
    noon(world, account, firstJune!);
    expect(proofRoomLunch(account, world, firstJune!, SEEN)).toBe(true);
  });

  it('12:10에 내린 종목이 둘이 안 되는 날은 평소대로 하고 6월 둘째 내기로 미루지 않는다', () => {
    const { world, account, first, second, play } = june();
    const price = world.price.bind(world);
    // 그날 우량주·방어주가 아닌 종목 중 하나만 내리고 나머지는 1% 오른 날로 만든다.
    const only = risky(world, first, '').sort((x, y) => x.change - y.change)[0]!.id;
    vi.spyOn(world, 'price').mockImplementation((id, at) => {
      const stock = STOCKS.find(item => item.id === id);
      if (at.day !== first || id === only || stock?.character === 'bluechip' || stock?.character === 'defensive') return price(id, at);
      return world.day(first).stocks[id]!.base * 1.01;
    });
    noon(world, account, first);
    expect(proofRoomLunch(account, world, first, SEEN)).toBe(false);
    const bet = play(first);
    expect(bet.mood).toBeUndefined();
    expect(change(world, bet.pick!.up, first)).toBeGreaterThan(0);
    vi.restoreAllMocks();
    noon(world, account, second);
    expect(proofRoomLunch(account, world, second, SEEN)).toBe(false);
  });

  it('3연승·3연속 꼴찌의 줄보다 먼저 쓴다', () => {
    for (const rank of [1, 3] as const) {
      const { world, account, first, play } = june();
      const done = { rank, loser: rank === 1 ? 'up' as const : 'me' as const, changes: [0, 0, 0] as [number, number, number],
        paid: false, broke: false };
      account.lunchBets = [1, 2, 3].map(i => ({ day: first - 30 + i, workplace: 'first-office', line: 1 as const, result: done }));
      expect(noon(world, account, first)!.mood).toBe(rank === 1 ? 'streak3' : 'lose3');
      expect(play(first).mood).toBe('proofRoom');
    }
  });

  it('35세 장이나 옮긴 직장에서는 쓰지 않는다', () => {
    const later = chapter(35, seededLifeMarketsV3(SCAM_SEED));
    const day = later.days().find(item => later.world.calendar.dateOf(item).slice(5, 7) === '06')!;
    noon(later.world, later.account, day);
    expect(proofRoomLunch(later.account, later.world, day, SEEN)).toBe(false);
    const { world, account, first } = june();
    noon(world, account, first);
    lunchBetOn(account, first)!.workplace = 'other-office';
    expect(proofRoomLunch(account, world, first, SEEN)).toBe(false);
  });

  it('조건이 아닌 판의 일정·줄·후보·고르기는 기록을 넘기지 않은 판과 같다', () => {
    const plainly = (ids?: readonly string[]) => {
      const run = chapter(29, seededLifeMarketsV3(SCAM_SEED));
      for (const day of run.days()) {
        noon(run.world, run.account, day);
        const at = { day, minute: 740 };
        sync(run.account, run.world, at);
        applyLunchChoice(run.account, run.world, at, 'join', ids);
        applyLunchChoice(run.account, run.world, at, 'pick-0', ids);
      }
      sync(run.account, run.world, run.deadline);
      return run.account.lunchBets!;
    };
    const base = plainly();
    expect(plainly([PROOF_ROOM_SCAM, 'proof-room-coworker:missed'])).toEqual(base);
    expect(plainly([PROOF_ROOM_PLAIN, 'proof-room-coworker:seen'])).toEqual(base);
    // 조건이 맞는 판도 6월 첫 내기의 동료 종목 말고는 일정·후보·내 종목·동기 종목이 같다.
    const seen = plainly(SEEN);
    const strip = (bets: LunchBet[]) => bets.map(({ day, options, pick }) => ({ day, options, me: pick?.me, down: pick?.down }));
    expect(strip(seen)).toEqual(strip(base));
    const differs = seen.filter((bet, i) => bet.pick!.up !== base[i]!.pick!.up);
    expect(differs.map(bet => bet.mood)).toEqual(['proofRoom']);
    // 줄은 「인증방 뒤 한 번」까지 같다. 그날의 줄은 화면에 나가지 않았으므로 세지 않아, 뒷날의 줄은 달라질 수 있다(3회차 재주행 11).
    const room = seen.findIndex(bet => bet.mood === 'proofRoom');
    expect(seen.slice(0, room + 1).map(bet => bet.line)).toEqual(base.slice(0, room + 1).map(bet => bet.line));
    const shown = seen.filter(bet => !bet.mood && bet.line).map(bet => bet.line);
    for (let i = 0; i + 5 <= shown.length; i += 5) expect(new Set(shown.slice(i, i + 5)).size).toBe(5);
  });
});
