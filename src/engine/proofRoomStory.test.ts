// 이야기 4 「수익 인증방」(life-v3 29세 판). 대본 docs/game-2.0/revamp/stories/4-proof-room.md의 갈래를 첫 카드부터 따라간다.
import { describe, expect, it } from 'vitest';
import { FIRST_EMPLOYER } from '../data/employment.ts';
import { proofRoomEvent, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { PROOF_ROOM_RULES } from '../data/lifeV3/proofRoom.ts';
import { STORY_CLIPS } from '../data/stories/index.ts';
import { PROOF_ROOM_PLAIN, PROOF_ROOM_SCAM, PROOF_ROOM_STORY, THREE_DAYS_ACTIVE } from '../data/stories/proofRoom.ts';
import { TIME } from '../data/time.ts';
import type { Account, LedgerEntry } from './account/state.ts';
import { blindDateWindows } from './blindDateWindows.ts';
import { careerWindow } from './careerStory.ts';
import { chapterDeadline } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { compareTime, type GameTime } from './clock.ts';
import type { EmploymentState, EmploymentTransition } from './employment.ts';
import {
  bundleActive, bundleFactStep, bundleWindows, resolveBundleChoice, storyAutoFacts, type BundleChoice, type BundleWindow,
} from './lifeStoryBundle.ts';
import { isLunchScheduled } from './lunchBet.ts';
import { newAccount } from './player.ts';
import { proofRoomContext, proofRoomOf, proofRoomPausesLunch } from './proofRoomStory.ts';
import { matchesStory } from './storyConditions.ts';
import { threeDaysActive } from './threeDays.ts';

/** 정체 둘 × 종목 넷. 판 시드로 정해지는 방(`proofRoomEvent`)을 미리 찾아 둔 시드 */
const SEEDS = {
  'scam:gabot-ind': '32534ebd44983280d56ed04352c9a016',
  'scam:gabang-nara': 'a55ac8b5f4f283809b6d58ce80cff103',
  'scam:geongangjeup-nara': '9bb803c17c24f03ed3cf9116bf024a4b',
  'scam:battery-recycle': '76225be1d3e2a5c6b40b73a462915cc4',
  'plain:gabot-ind': '0c0041dfaf99b1a5219fcbe0f21a153e',
  'plain:gabang-nara': '738cf8a67c5506fe11f3c59717bab589',
  'plain:geongangjeup-nara': '3acf0b1c596923b3e21508145b51a3cb',
  'plain:battery-recycle': '8ba17970188daaa3ee18aadd4623fc40',
} as const;
type Room = keyof typeof SEEDS;
const ROOMS = Object.keys(SEEDS) as Room[];
const kindOf = (room: Room) => room.split(':')[0] as 'scam' | 'plain';
const stockOf = (room: Room) => room.split(':')[1]!;

type Plan = Record<string, BundleChoice | 'miss'>;
type Shown = { step: string; title: string; text: string; choices: readonly string[]; date: string; minute: number };
type Setup = { employment?: EmploymentState; trades?: (account: Account, at: GameTime) => void; v2?: boolean };

function chapter(seed: string, v2 = false) {
  const market = (v2 ? seededLifeMarketsV2 : seededLifeMarketsV3)(seed)[0]!;
  const { world, entryDay } = openChapterMarket(market);
  const deadline = chapterDeadline(world.calendar, entryDay);
  const account: Account = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: 29 };
  return { world, calendar: world.calendar, deadline, account, entryDay };
}

/** 시각을 앞으로 옮기며 엔진이 보여 주는 인증방 카드를 계획대로 고르거나 넘긴다. */
function play(room: Room, plan: Plan, setup: Setup = {}) {
  const { calendar, deadline, account } = chapter(SEEDS[room], setup.v2);
  if (setup.employment) account.employment = setup.employment;
  const ids: string[] = [];
  const shown: Shown[] = [];
  const results: Record<string, string> = {};
  const overlaps: string[] = [];
  const others: string[] = [];
  let at: GameTime = { day: account.startDay, minute: TIME.wakeMinute };
  const all = (time: GameTime) => bundleWindows(29, { ...account, at: time }, deadline, ids, calendar, undefined, time);
  const ours = (windows: readonly BundleWindow[]) => windows.filter(window => window.card.story === PROOF_ROOM_STORY);
  for (let guard = 0; guard < 400; guard++) {
    setup.trades?.(account, at);
    for (const fact of storyAutoFacts(29, { ...account, at }, deadline, ids, calendar, at)) {
      ids.push(fact.id);
      if (fact.text) results[fact.id] = fact.text;
    }
    const everything = all(at);
    const active = ours(everything).filter(window => bundleActive(window, at));
    if (active.length > 1) overlaps.push(`${calendar.dateOf(at.day)} ${active.map(window => window.step).join(',')}`);
    for (const window of active) {
      if (shown.some(card => card.step === window.step)) continue;
      shown.push({ step: window.step, title: window.card.title, text: window.card.text, choices: window.choices,
        date: calendar.dateOf(window.from.day), minute: window.from.minute });
      for (const other of everything) {
        if (other.card.story !== PROOF_ROOM_STORY && !other.weekendDate && other.from.day === window.from.day) {
          others.push(`${window.step}~${other.step}`);
        }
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
      const decision = resolveBundleChoice(pick, choice, at, deadline)!;
      expect(decision, pick.step).toBeDefined();
      ids.push(decision.id);
      results[decision.id] = decision.action.fact;
      at = decision.to;
      continue;
    }
    const next = ours(everything).flatMap(window => [window.from, window.until])
      .filter(time => compareTime(time, at) > 0 && compareTime(time, deadline) < 0)
      .sort(compareTime)[0];
    if (!next) break;
    at = next;
  }
  const story = ids.filter(id => id.startsWith('proof-room-'));
  return { ids, story, shown, results, overlaps, others, steps: shown.map(card => card.step), calendar, account, deadline };
}

const STAY: Plan = {
  'proof-room-invite': 'join', 'proof-room-look': 'seen', 'proof-room-notice': 'seen', 'proof-room-stay': 'stay',
  'proof-room-friday': 'seen', 'proof-room-exit': 'seen', 'proof-room-coworker': 'seen', 'proof-room-victims': 'send',
  'proof-room-news': 'seen',
};
const REPORT: Plan = { ...STAY, 'proof-room-stay': 'report' };
const DECLINE: Plan = { 'proof-room-invite': 'decline', 'proof-room-coworker': 'seen' };
const MISS: Plan = { 'proof-room-invite': 'miss' };

const STAY_STEPS = ['invite', 'look', 'notice', 'stay', 'friday', 'exit', 'coworker'].map(step => `proof-room-${step}`);
const REPORT_STEPS = ['invite', 'look', 'notice', 'stay', 'coworker', 'news'].map(step => `proof-room-${step}`);

/** 갈래마다 플레이어가 그때까지 본 것만 말하는지 대조할 본문·결과 조각 */
const BRANCHES: Record<'scam' | 'plain', Record<'stay' | 'report' | 'decline', { steps: string[]; coworker: string; news?: string }>> = {
  scam: {
    stay: { steps: [...STAY_STEPS, 'proof-room-victims', 'proof-room-news'], coworker: '나는 어제 아침에 더 샀는데', news: '보내 주신 캡처가 증거로' },
    report: { steps: REPORT_STEPS, coworker: '네가 나간 그 방, 방장이 튀었어', news: '수사에 참고되었습니다' },
    decline: { steps: ['proof-room-invite', 'proof-room-coworker'], coworker: '그 방 얘기는 하지 마' },
  },
  plain: {
    stay: { steps: [...STAY_STEPS, 'proof-room-news'], coworker: '이번엔 진짜 진짜였어', news: '지난주 종목은 틀렸습니다' },
    report: { steps: REPORT_STEPS, coworker: '초대한 나까지 강퇴당했잖아', news: '위법 사항을 확인하지 못했습니다' },
    decline: { steps: ['proof-room-invite', 'proof-room-coworker'], coworker: '너는 맨날 흘려듣더라' },
  },
};

const CLIPS = {
  scam: { stay: 'proof-room-29-watched', report: 'proof-room-29-reported', decline: 'proof-room-29-declined' },
  plain: { stay: 'proof-room-29-plain-apology', report: 'proof-room-29-plain-reported', decline: undefined },
} as const;

const clipOf = (ids: readonly string[]) => STORY_CLIPS.find(clip => clip.story === PROOF_ROOM_STORY && clip.age === 29 &&
  matchesStory(clip.when, ids))?.id;

describe('정체 둘 × 종목 넷 × 갈래', () => {
  for (const room of ROOMS) {
    const kind = kindOf(room);
    describe(room, () => {
      it('판 시드의 방과 같은 정체·종목을 초대 카드가 기록으로 남긴다', () => {
        const event = proofRoomEvent(SEEDS[room])!;
        expect(`${event.kind}:${event.stock}`).toBe(room);
        const run = play(room, MISS);
        expect(run.story).toEqual([kind === 'scam' ? PROOF_ROOM_SCAM : PROOF_ROOM_PLAIN, `proof-room-stock:${stockOf(room)}`,
          'proof-room-invite:missed']);
      });

      for (const [branch, plan] of [['stay', STAY], ['report', REPORT], ['decline', DECLINE]] as const) {
        it(`${branch}: 카드 순서와 동료·한 달 뒤 문장이 그 갈래의 것이다`, () => {
          const expected = BRANCHES[kind][branch];
          const run = play(room, plan);
          expect(run.steps).toEqual(expected.steps);
          expect(run.overlaps).toEqual([]);
          expect(run.others).toEqual([]);
          expect(run.shown.find(card => card.step === 'proof-room-coworker')!.text).toContain(expected.coworker);
          const news = run.shown.find(card => card.step === 'proof-room-news');
          if (expected.news) expect(news!.text).toContain(expected.news);
          else expect(news).toBeUndefined();
          // 화면이 채울 `{종목}` 말고는 비어 있는 자리가 없다.
          for (const card of run.shown) expect(card.text.replace(/\{종목\}(\{\S\/\S\})?/g, '')).not.toMatch(/[{}]/);
          // 대본 6절. 평범한 방에 들어가지 않은 판만 컷이 없다.
          expect(clipOf(run.ids), 'clip').toBe(CLIPS[kind][branch]);
        });
      }

      it('초대를 놓치면 그 뒤 카드가 하나도 뜨지 않고 전환 컷도 없다', () => {
        const run = play(room, MISS);
        expect(run.steps).toEqual(['proof-room-invite']);
        expect(run.results['proof-room-invite:missed']).toBe('동료가 보여 주려던 방을 보지 못했다.');
        expect(clipOf(run.ids)).toBeUndefined();
      });
    });
  }
});

describe('카드 시각', () => {
  it('대본의 날짜와 시각에 열린다', () => {
    const run = play('scam:gabot-ind', STAY);
    const when = Object.fromEntries(run.shown.map(card => [card.step.replace('proof-room-', ''), `${card.date} ${card.minute}`]));
    const hm = (h: number, m = 0) => h * 60 + m;
    expect(when).toEqual({
      invite: `2026-05-18 ${hm(12, 20)}`, look: `2026-05-18 ${hm(20, 30)}`, notice: `2026-05-19 ${hm(8, 10)}`,
      stay: `2026-05-20 ${hm(19)}`, friday: `2026-05-22 ${hm(14, 10)}`, exit: `2026-05-26 ${hm(10, 45)}`,
      coworker: `2026-05-27 ${hm(12, 20)}`, victims: `2026-05-28 ${hm(19)}`, news: `2026-06-15 ${hm(8, 30)}`,
    });
  });

  it('사기인 판의 한 달 뒤 카드는 08:10 일당 검거 기사보다 늦다', () => {
    const arrest = PROOF_ROOM_RULES.news.scam.find(item => item.stage === 'arrest')!;
    expect(arrest.date).toBe('2026-06-15');
    const run = play('scam:gabang-nara', STAY);
    const news = run.shown.find(card => card.step === 'proof-room-news')!;
    expect(news.date).toBe(arrest.date);
    expect(news.minute).toBeGreaterThan(arrest.minute);
  });

  it('방장이 움직인 날 카드가 뜨는 분에 사기 판은 이미 꺾였고 평범한 판은 공시로 올라 있다', () => {
    for (const room of ROOMS) {
      const { world, calendar } = chapter(SEEDS[room]);
      const exit = play(room, STAY).shown.find(card => card.step === 'proof-room-exit')!;
      const day = calendar.indexOf(exit.date);
      const change = (minute: number) => world.price(stockOf(room), { day, minute }) / world.day(day).stocks[stockOf(room)]!.base - 1;
      if (kindOf(room) === 'scam') {
        expect(Math.abs(change(10 * 60 + 30) - 0.08), room).toBeLessThan(0.011);
        expect(change(exit.minute), room).toBeLessThan(change(10 * 60 + 30) - 0.03);
        // 한 분 앞까지는 아직 +8% 안팎이다(그래서 10:40이 아니라 이 분에 연다).
        expect(change(exit.minute - 1), room).toBeGreaterThan(0.06);
      } else {
        expect(change(exit.minute), room).toBeGreaterThanOrEqual(0.05);
      }
    }
  });

  it('연휴 앞 금요일 다음 거래일이 방장이 움직인 날이다(05-25 휴장)', () => {
    const { calendar } = chapter(SEEDS['scam:gabot-ind']);
    expect(calendar.indexOf('2026-05-25')).toBe(-1);
    expect(calendar.indexOf('2026-05-26')).toBe(calendar.indexOf('2026-05-22') + 1);
  });

  it('이틀 뒤 카드를 놓치면 남은 것으로 이어지고, 쪽지를 놓치면 답하지 않은 판의 아침 기사를 본다', () => {
    const run = play('scam:battery-recycle', { ...STAY, 'proof-room-stay': 'miss', 'proof-room-victims': 'miss' });
    expect(run.story).toContain('proof-room-stay:missed');
    expect(run.story).toContain('proof-room-victims:missed');
    expect(run.steps).toContain('proof-room-exit');
    expect(run.shown.find(card => card.step === 'proof-room-news')!.title).toBe('아침 기사');
    expect(clipOf(run.ids)).toBe('proof-room-29-watched');
  });

  it('방장이 움직인 날 카드를 놓쳐도 전환 컷은 방장이 나가는 장면을 말하지 않는다', () => {
    const run = play('scam:gabot-ind', { ...STAY, 'proof-room-exit': 'miss' });
    expect(run.story).toContain('proof-room-exit:missed');
    expect(clipOf(run.ids)).toBe('proof-room-29-watched-vanished');
  });

  it('신고한 판의 동료 카드를 놓치면 평범한 방의 컷은 동료가 강퇴당한 일을 말하지 않는다', () => {
    const run = play('plain:gabot-ind', { ...REPORT, 'proof-room-coworker': 'miss' });
    expect(clipOf(run.ids)).toBe('proof-room-29-plain-reported-news');
  });
});

describe('보유(05-26 10:45)', () => {
  const room: Room = 'scam:gabot-ind';
  const stock = stockOf(room);
  const { calendar } = chapter(SEEDS[room]);
  function trade(kind: 'buy' | 'sell', date: string, minute: number, qty = 3) {
    const time = { day: calendar.indexOf(date), minute };
    return (account: Account, at: GameTime) => {
      if (compareTime(at, time) < 0 || account.ledger.some(entry => entry.kind === kind && entry.day === time.day)) return;
      const entry: LedgerEntry = { ...time, kind, amount: kind === 'buy' ? -1000 * qty : 1000 * qty, stock, qty, price: 1000 };
      account.ledger.push(entry);
      const held = (account.holdings[stock]?.qty ?? 0) + (kind === 'buy' ? qty : -qty);
      if (held > 0) account.holdings[stock] = { qty: held, avg: 1000 };
      else delete account.holdings[stock];
    };
  }
  const run = (...trades: ((account: Account, at: GameTime) => void)[]) =>
    play(room, STAY, { trades: (account, at) => trades.forEach(item => item(account, at)) });

  it('들고 있던 판, 팔고 나온 판, 사지 않은 판을 나눠 남긴다', () => {
    expect(run(trade('buy', '2026-05-19', 9 * 60)).story).toContain('proof-room-held:yes');
    expect(run(trade('buy', '2026-05-19', 9 * 60), trade('sell', '2026-05-22', 14 * 60)).story).toContain('proof-room-held:sold');
    expect(run().story).toContain('proof-room-held:never');
  });

  it('그 뒤에 판 사람도 그 순간에는 들고 있었다. 같은 분에 산 것은 그 뒤로 본다', () => {
    expect(run(trade('buy', '2026-05-19', 9 * 60), trade('sell', '2026-05-26', 10 * 60 + 46)).story).toContain('proof-room-held:yes');
    expect(run(trade('buy', '2026-05-26', 10 * 60 + 45)).story).toContain('proof-room-held:never');
  });

  it('초대 날 밤에 산 판은 구경만 한 것이 아니다. 초대 전부터 들고 있다 판 판은 산 적이 없는 것으로 본다', () => {
    expect(run(trade('buy', '2026-05-18', 21 * 60), trade('sell', '2026-05-21', 10 * 60)).story).toContain('proof-room-held:sold');
    expect(run(trade('buy', '2026-05-15', 10 * 60), trade('sell', '2026-05-21', 10 * 60)).story).toContain('proof-room-held:never');
  });

  it('보유 기록은 남은 판에만 생기고, 들고 있던 판은 방장이 나간 날의 컷을 본다', () => {
    expect(play(room, REPORT).story.some(id => id.startsWith('proof-room-held:'))).toBe(false);
    expect(clipOf(run(trade('buy', '2026-05-19', 9 * 60)).ids)).toBe('proof-room-29-held');
  });

  it('방장이 나간 10:45부터 그날 장 마감까지 처음 산 판은 「구경만 했다」가 아니라 그날 샀다는 컷을 본다', () => {
    const missedExit = (...trades: ((account: Account, at: GameTime) => void)[]) =>
      play(room, { ...STAY, 'proof-room-exit': 'miss' }, { trades: (account, at) => trades.forEach(item => item(account, at)) });
    for (const minute of [10 * 60 + 45, 11 * 60, 15 * 60 + 20]) {
      const seen = run(trade('buy', '2026-05-26', minute));
      expect(seen.story, `${minute}`).toEqual(expect.arrayContaining(['proof-room-held:never', 'proof-room-dip:bought']));
      expect(clipOf(seen.ids), `${minute}`).toBe('proof-room-29-dip');
      const missed = missedExit(trade('buy', '2026-05-26', minute));
      expect(missed.story).toContain('proof-room-exit:missed');
      expect(clipOf(missed.ids), `놓침 ${minute}`).toBe('proof-room-29-dip');
    }
    const dip = STORY_CLIPS.find(clip => clip.id === 'proof-room-29-dip')!;
    expect(dip.text).toBe('방장이 사라진 날 {종목}{을/를} 샀다. 싸 보였다.');
    // 쪽지(P7)가 열릴 때 남긴다. 그 전에 일대기에 남는 결과 문장은 산 것과 어긋나지 않는다.
    const seen = run(trade('buy', '2026-05-26', 11 * 60));
    expect(seen.results['proof-room-dip:bought']).toBeUndefined();
    expect(Object.values(seen.results).join(' ')).not.toMatch(/구경|사지 않/);
  });

  it('그다음 날 산 판은 구경만 한 판이다. 10:45 전에 사고판 판과 들고 있던 판의 컷이 먼저다', () => {
    const nextDay = run(trade('buy', '2026-05-27', 9 * 60));
    expect(nextDay.story).not.toContain('proof-room-dip:bought');
    expect(clipOf(nextDay.ids)).toBe('proof-room-29-watched');
    expect(clipOf(run().ids)).toBe('proof-room-29-watched');
    const soldThenDip = run(trade('buy', '2026-05-19', 9 * 60), trade('sell', '2026-05-22', 14 * 60), trade('buy', '2026-05-26', 11 * 60));
    expect(soldThenDip.story).toEqual(expect.arrayContaining(['proof-room-held:sold', 'proof-room-dip:bought']));
    expect(clipOf(soldThenDip.ids)).toBe('proof-room-29-sold');
    const heldThenMore = run(trade('buy', '2026-05-19', 9 * 60), trade('buy', '2026-05-26', 11 * 60));
    expect(clipOf(heldThenMore.ids)).toBe('proof-room-29-held');
    // 신고하고 나온 판은 그날 사도 방에 없었다. 기록도 컷도 바뀌지 않는다.
    const reported = play(room, REPORT, { trades: trade('buy', '2026-05-26', 11 * 60) });
    expect(reported.story).not.toContain('proof-room-dip:bought');
    expect(clipOf(reported.ids)).toBe('proof-room-29-reported');
  });
});

describe('평범한 방에서 05-26 공시 전에 판 판', () => {
  const room: Room = 'plain:gabang-nara';
  const stock = stockOf(room);
  const { calendar } = chapter(SEEDS[room]);
  const trade = (kind: 'buy' | 'sell', date: string, minute: number) => (account: Account, at: GameTime) => {
    const time = { day: calendar.indexOf(date), minute };
    if (compareTime(at, time) < 0 || account.ledger.some(entry => entry.kind === kind && entry.day === time.day)) return;
    account.ledger.push({ ...time, kind, amount: kind === 'buy' ? -3000 : 3000, stock, qty: 3, price: 1000 });
    if (kind === 'buy') account.holdings[stock] = { qty: 3, avg: 1000 };
    else delete account.holdings[stock];
  };
  const texts = (run: ReturnType<typeof play>) => run.shown.map(card => `${card.step} ${card.title} ${card.text}`);

  it('05-26 10:20 전에 판 판도 카드 본문·결과·컷이 남은 판의 것이고, 보유만 판 것으로 남는다', () => {
    const kept = play(room, STAY);
    for (const minute of [9 * 60, 10 * 60, 10 * 60 + 19]) {
      const sold = play(room, STAY, { trades: (account, at) => {
        trade('buy', '2026-05-19', 9 * 60)(account, at);
        trade('sell', '2026-05-26', minute)(account, at);
      } });
      expect(sold.story, `${minute}`).toContain('proof-room-held:sold');
      expect(sold.story).not.toContain('proof-room-dip:bought');
      expect(texts(sold), `${minute}`).toEqual(texts(kept));
      expect(sold.results).toEqual(kept.results);
      expect(clipOf(sold.ids)).toBe('proof-room-29-plain-apology');
    }
    // 사과 카드는 05-26의 뽑힌 종목이 아니라 그 뒤에 찍은 종목을 말한다.
    expect(kept.shown.find(card => card.step === 'proof-room-news')!.text).toContain('“지난주 종목은 틀렸습니다. 죄송합니다.”');
  });
});

describe('조건이 맞지 않는 판', () => {
  const transition = (mode: 'employed' | 'unemployed', date: string, minute: number, calendar: ReturnType<typeof chapter>['calendar']):
    EmploymentTransition => ({
      ...(mode === 'employed' ? { mode, employer: { ...FIRST_EMPLOYER, id: 'other-office', name: '다른 직장' } } : { mode }),
      age: 29, at: { day: calendar.indexOf(date), minute }, date,
    }) as EmploymentTransition;
  const employment = (history: EmploymentTransition[]): EmploymentState =>
    ({ version: 1, history, applications: [], completedTradingDays: 0 });

  it('예전 판(life-v2)에는 방이 없고 초대가 뜨지 않는다', () => {
    const { calendar } = chapter(SEEDS['scam:gabot-ind'], true);
    expect(proofRoomOf(calendar)).toBeUndefined();
    expect(play('scam:gabot-ind', MISS, { v2: true }).steps).toEqual([]);
  });

  it('35세에는 방 문맥이 없다', () => {
    const { calendar, account } = chapter(SEEDS['scam:gabot-ind']);
    expect(proofRoomContext(35, account, calendar)).toEqual([]);
    expect(proofRoomContext(29, account, calendar)).toEqual(['@proof-room:scam', '@proof-room-stock:gabot-ind', '@first-job',
      '@proof-room-held:never']);
  });

  it('초대 전에 그만두었거나 다른 직장으로 옮긴 판에는 초대가 뜨지 않고 점심 내기도 쉬지 않는다', () => {
    const { calendar } = chapter(SEEDS['scam:gabot-ind']);
    for (const mode of ['unemployed', 'employed'] as const) {
      const state = employment([transition(mode, '2026-04-01', TIME.wakeMinute, calendar)]);
      expect(play('scam:gabot-ind', MISS, { employment: state }).steps, mode).toEqual([]);
      const account = { startDay: 0, lifeEventAge: 29, employment: state, retired: false };
      for (const date of ['2026-05-18', '2026-05-20', '2026-05-29']) {
        expect(proofRoomPausesLunch(account, calendar, calendar.indexOf(date)), `${mode} ${date}`).toBe(false);
      }
    }
    // 예전 판(life-v2)과 35세 장도 초대가 없으니 쉬지 않는다.
    const v2 = chapter(SEEDS['scam:gabot-ind'], true);
    expect(proofRoomPausesLunch({ ...v2.account, lifeEventAge: 29 }, v2.calendar, v2.calendar.indexOf('2026-05-20'))).toBe(false);
    const v3 = chapter(SEEDS['scam:gabot-ind']);
    expect(proofRoomPausesLunch({ ...v3.account, lifeEventAge: 35 }, v3.calendar, v3.calendar.indexOf('2026-05-20'))).toBe(false);
  });

  it('초대 뒤에 그만둔 판은 방은 휴대폰에 남고 동료의 카드만 뜨지 않는다', () => {
    const { calendar } = chapter(SEEDS['scam:gabot-ind']);
    const quit = transition('unemployed', '2026-05-21', TIME.wakeMinute, calendar);
    const run = play('scam:gabot-ind', STAY, { trades: (account, at) => {
      if (compareTime(at, quit.at) >= 0 && !account.employment) account.employment = employment([quit]);
    } });
    expect(run.steps).toEqual([...STAY_STEPS.filter(step => step !== 'proof-room-coworker'), 'proof-room-victims', 'proof-room-news']);
  });
});

describe('점심 내기와 다른 이야기', () => {
  it('초대가 뜨는 판은 05-18부터 05-29까지 점심 내기를 쉰다. 그 앞뒤는 그대로다', () => {
    for (const room of ROOMS) {
      const { world, calendar, account, deadline, entryDay } = chapter(SEEDS[room]);
      account.lifeEventDays = deadline.day - entryDay + 1;
      const first = calendar.indexOf('2026-05-18');
      const last = calendar.indexOf('2026-05-29');
      expect(proofRoomPausesLunch(account, calendar, first - 1), room).toBe(false);
      expect(proofRoomPausesLunch(account, calendar, last + 1), room).toBe(false);
      for (let day = first; day <= last; day++) {
        expect(proofRoomPausesLunch(account, calendar, day), room).toBe(true);
        expect(isLunchScheduled(account, world, day), room).toBe(false);
      }
      // 한 달 뒤 카드가 뜨는 날도 점심 내기를 열지 않는다(다른 이야기 카드가 뜨는 날과 같은 규칙).
      expect(isLunchScheduled(account, world, calendar.indexOf('2026-06-15')), room).toBe(false);
    }
  });

  it('직장 이야기와 소개팅 카드는 인증방 카드가 뜨는 날에 열리지 않는다', () => {
    const days = ['05-18', '05-19', '05-20', '05-21', '05-22', '05-26', '05-27', '05-28', '05-29', '06-01', '06-15'];
    for (const room of ROOMS) {
      const { calendar, account, deadline, entryDay } = chapter(SEEDS[room]);
      const proof = new Set(days.map(day => calendar.indexOf(`2026-${day}`)));
      const career = careerWindow(29, entryDay, deadline, [], calendar, account);
      if (career) expect(proof.has(career.from.day), `${room} career`).toBe(false);
      for (const window of blindDateWindows(29, entryDay, deadline, [], calendar, account)) {
        expect(proof.has(window.from.day), `${room} ${window.step}`).toBe(false);
      }
    }
  });

  it('사흘(이야기 2)이 진행 중인 판에는 초대가 뜨지 않고 점심 내기도 인증방 때문에 쉬지 않는다', () => {
    const { calendar, account, deadline } = chapter(SEEDS['scam:gabot-ind']);
    const invite = calendar.indexOf('2026-05-18');
    const at = { day: invite, minute: 12 * 60 + 30 };
    // 생애 첫 파산의 다음 거래일이 사흘의 첫날이다. 초대 날이 사흘의 첫날·마지막 날·끝난 다음 날인 판
    const bankrupt = (day: number) => ({ ...account, lifeEventDays: deadline.day - account.startDay + 1,
      recovery: { phase: 'recovered' as const, remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false, events: [
        { kind: 'grace' as const, age: 29, date: calendar.dateOf(day - 5), minute: 1200, amount: 0 },
        { kind: 'bankrupt' as const, age: 29, date: calendar.dateOf(day), minute: 1200, amount: 1, before: 2, adjusted: 1, liquidated: 0 },
      ] } });
    const steps = (a: Account) => bundleWindows(29, { ...a, at }, deadline, [], calendar, undefined, at)
      .filter(window => window.card.story === PROOF_ROOM_STORY).map(window => window.step);
    expect(steps(account)).toEqual(['proof-room-invite']);
    for (const [first, open] of [[invite, false], [invite - 3, false], [invite - 4, true]] as const) {
      const a = bankrupt(first - 1);
      expect(threeDaysActive(a, calendar, invite), `${first}`).toBe(!open);
      expect(proofRoomContext(29, a, calendar).includes(THREE_DAYS_ACTIVE), `${first}`).toBe(!open);
      expect(steps(a), `${first}`).toEqual(open ? ['proof-room-invite'] : []);
      expect(proofRoomPausesLunch(a, calendar, calendar.indexOf('2026-05-27')), `${first}`).toBe(open);
    }
  });
});
