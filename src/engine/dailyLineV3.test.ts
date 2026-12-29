// 새 판(life-v3) "오늘의 한 줄": 10-retired-lines.md 12절, 9-copy-fixes.md 나8
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { DAILY_LINES, RETIRED_DAILY_LINES } from '../data/dailyLines.ts';
import {
  DAILY_LINE_MEMORY_V3, DAILY_LINE_V3_BEFORE, DAILY_LINE_V3_LINE_RULES, DAILY_LINES_V3_MORE, RETIRED_DAILY_LINES_V3, WORK_DAY_LINES, type DailyLineRuleV3, type LineFact,
} from '../data/dailyLinesV3.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { DAILY_LINE_MEMORY } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import { lineFactsV3 } from './account/dailyLineFacts.ts';
import { closeDay } from './account/settlement.ts';
import type { Account, DayRecord, LedgerEntry } from './account/state.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import type { ChapterMarket } from './chapterProgress.ts';
import { dailyLineRulesV3, newAccount, pickLineV3, pickScreenLineV3, type LineSituation } from './player.ts';

const SEED = '0123456789abcdef0123456789abcdef';
const plain: LineSituation = { pnl: 0, lossStreak: 0, winStreak: 0, flags: [], special: [], weather: 'clear' };

function chapter(age: (typeof LIFE_AGES)[number], markets: readonly ChapterMarket[] = seededLifeMarketsV3(SEED)) {
  const { world, entryDay } = openChapterMarket(markets[LIFE_AGES.indexOf(age)]!, HOLIDAYS);
  const deadline = chapterDeadline(world.calendar, entryDay);
  const account: Account = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay, lifeEventAge: age,
    lifeEventDays: deadline.day - entryDay + 1 };
  return { world, account, entryDay, deadline };
}

function jobless(account: Account, age: number, day: number) {
  account.employment = { version: 1, applications: [], completedTradingDays: 0,
    history: [{ mode: 'unemployed', age, at: { day, minute: 0 }, date: '' }] } as never;
}

/** 거래일(날 번호)마다 결산을 한 번씩. 계좌의 기록은 70일 남짓만 남으므로(HISTORY) 그날그날의 기록을 모아 돌려준다 */
function closeAll(account: Account, world: ReturnType<typeof chapter>['world'], from: number, to: number): DayRecord[] {
  const records: DayRecord[] = [];
  for (let day = from; day <= to; day++) {
    closeDay(account, world, day);
    records.push(account.days.at(-1)!);
  }
  return records;
}

const ids = (rules: DailyLineRuleV3[]) => rules.map((r) => r.id);

describe('새 판의 고르는 법', () => {
  const rule: DailyLineRuleV3 = { id: 'r', note: '', priority: 1, chance: 1, when: {}, lines: ['가', '나', '다'] };
  it('아직 안 쓴 문장부터, 다 썼으면 가장 오래전에 쓴 문장', () => {
    expect(pickLineV3([rule], SEED, '2027-01-05', plain, ['가', '나'])?.line).toBe('다');
    expect(pickLineV3([rule], SEED, '2027-01-05', plain, ['나', '다', '가'])?.line).toBe('나');
    expect(pickLineV3([rule], SEED, '2027-01-05', plain, ['다', '가', '나', '다'])?.line).toBe('가');
    // 같은 날·같은 기억이면 같은 문장 (서버 재생)
    expect(pickLineV3([rule], SEED, '2027-01-06', plain, [])).toEqual(pickLineV3([rule], SEED, '2027-01-06', plain, []));
  });
  it('조건에 맞지 않는 묶음과 문장은 빼고, 다 빠진 묶음은 후보가 아니다', () => {
    const guarded: DailyLineRuleV3 = { id: 'g', note: '', priority: 2, chance: 1, when: {}, needs: ['quiet'], lines: ['조용'] };
    expect(pickLineV3([guarded, rule], SEED, '2027-01-05', plain, [])?.rule).toBe('r');
    expect(pickLineV3([guarded, rule], SEED, '2027-01-05', { ...plain, facts: ['quiet'] }, [])?.rule).toBe('g');
    // 「알람은 평소대로 울렸다.」는 재직 판에만
    const quiet = DAILY_LINE_V3_BEFORE.find((r) => r.id === 'quiet-day')!;
    const lines = new Set(Array.from({ length: 40 }, (_, i) => pickLineV3([quiet], SEED, `2027-02-${i}`, { ...plain, facts: ['quiet'] }, [])!.line));
    expect(lines.has('알람은 평소대로 울렸다.')).toBe(false);
    expect(lines.size).toBeGreaterThan(3);
  });
  it('계절 조건은 그날의 계절에만 맞는다', () => {
    const spring = RETIRED_DAILY_LINES_V3.find((r) => r.id === 'retired-spring')!;
    const s = { ...plain, season: 'spring', facts: [] as LineFact[] };
    expect(pickLineV3([{ ...spring, chance: 1 }], SEED, '2064-04-01', s, [])?.rule).toBe('retired-spring');
    expect(pickLineV3([{ ...spring, chance: 1 }], SEED, '2064-04-01', { ...s, season: 'summer' }, [])).toBeNull();
  });
  it('차례: 그날의 일 → 마·나·다·라 → 나머지', () => {
    const employed = ids(dailyLineRulesV3(true));
    expect(employed.indexOf('payday')).toBeLessThan(employed.indexOf('quiet-day'));
    expect(employed.slice(employed.indexOf('quiet-day'), employed.indexOf('quiet-day') + 4)).toEqual(['quiet-day', 'repay-down', 'repay-still', 'jobless-day']);
    expect(employed.indexOf('jobless-day')).toBeLessThan(employed.indexOf('no-holdings'));
    const retired = ids(dailyLineRulesV3(false));
    expect(retired.indexOf('retired-big-down')).toBeLessThan(retired.indexOf('quiet-day'));
    expect(retired.indexOf('jobless-day')).toBeLessThan(retired.indexOf('retired-minus-cash'));
    expect(retired.at(-1)).toBe('retired-flat');
  });
  it('주말 요약은 큰 사건 뒤 조용한 문장이 먼저, 그 밖에는 지금 묶음에서 거짓이 되는 문장을 빼고', () => {
    expect(pickScreenLineV3('weekend', SEED, '2027-01-09', { ...plain, facts: ['quiet'] }, [])?.rule).toBe('quiet-weekend');
    for (let i = 0; i < 40; i++) {
      const pick = pickScreenLineV3('weekend', SEED, `2027-03-${i}`, { ...plain, facts: ['race'] }, [])!;
      expect(pick.rule).not.toBe('quiet-weekend');
      expect(pick.line).not.toBe('푹 쉬었다. 계좌도 푹 쉬었다.');
      expect(pick.line).not.toBe('장이 쉬는 날엔 계좌가 착하다.');
    }
  });
});

describe('새 판의 결산', () => {
  it('기억은 60줄이다. 예전 저장의 10줄은 짧은 채로 이어 쓴다', () => {
    const { world, account, entryDay, deadline } = chapter(35);
    account.recentLines = Array.from({ length: 10 }, (_, i) => `예전 ${i}`);
    const days = closeAll(account, world, entryDay, deadline.day);
    expect(DAILY_LINE_MEMORY_V3).toBe(60);
    expect(account.recentLines).toHaveLength(60);
    // 이틀 연속 같은 문장이 없다
    for (let i = 1; i < days.length; i++) expect(days[i]!.line, days[i]!.date).not.toBe(days[i - 1]!.line);
  });

  it('기존 판(life-v2)은 기억 10줄, 지금 묶음 그대로', () => {
    const { world, account, entryDay, deadline } = chapter(35, seededLifeMarketsV2(SEED));
    jobless(account, 35, entryDay);
    const days = closeAll(account, world, entryDay, deadline.day);
    expect(account.recentLines).toHaveLength(DAILY_LINE_MEMORY);
    const old = new Set(RETIRED_DAILY_LINES.flatMap((r) => r.lines));
    for (const d of days) expect(old.has(d.line), d.line).toBe(true);
  });

  it('67세 층은 은퇴한 67세 판에만 나온다', () => {
    const layer67 = new Set(RETIRED_DAILY_LINES_V3.filter((r) => r.needs?.includes('retired67')).map((r) => r.id));
    const young = chapter(35);
    jobless(young.account, 35, young.entryDay);
    const youngDays = closeAll(young.account, young.world, young.entryDay, young.deadline.day);
    expect(youngDays.filter((d) => layer67.has(d.lineRule))).toEqual([]);
    expect(youngDays.some((d) => d.lineRule === 'jobless-day')).toBe(true);

    const old = chapter(67);
    old.account.retired = true;
    const oldDays = closeAll(old.account, old.world, old.entryDay, old.deadline.day);
    expect(oldDays.filter((d) => layer67.has(d.lineRule)).length).toBeGreaterThan(50);
    expect(oldDays[0]!.lineRule).toBe('retired-first-day');
    expect(oldDays.some((d) => d.lineRule === 'jobless-day')).toBe(false);
  });

  it('직장 없는 날(라)은 열에 셋쯤이고, 나머지는 공통 층에서 고른다', () => {
    const { world, account, entryDay, deadline } = chapter(45);
    jobless(account, 45, entryDay);
    const days = closeAll(account, world, entryDay, deadline.day);
    const share = days.filter((d) => d.lineRule === 'jobless-day').length / days.length;
    expect(share).toBeGreaterThan(0.15);
    expect(share).toBeLessThan(0.4);
  });

  it('가게 알바를 한 저녁 뒤의 결산은 일하는 날 거짓이 되는 묶음·문장을 뺀다', () => {
    const { world, account, entryDay, deadline } = chapter(67);
    account.retired = true;
    const shift = (day: number): LedgerEntry => ({ day, minute: TIME.afterClose + 130, kind: 'shopShift', amount: 80_000 });
    const days: DayRecord[] = [];
    for (let day = entryDay; day <= deadline.day; day++) {
      closeDay(account, world, day);
      days.push(account.days.at(-1)!);
      account.ledger.push(shift(day));
    }
    const banned = new Set(['retired-day', 'retired-monday', 'retired-friday']);
    for (const d of days.slice(1)) {
      expect(banned.has(d.lineRule), `${d.date} ${d.lineRule}`).toBe(false);
      expect(d.line).not.toBe('쉬는 건 나고 손가락은 현역이다.');
    }
  });

  it('큰 사건 뒤 사흘은 조용한 문장(마)', () => {
    const { world, account, entryDay } = chapter(35);
    const day = entryDay + 10;
    closeAll(account, world, entryDay, day - 1);
    account.ledger.push({ day, minute: TIME.preOpen, kind: 'sell', amount: 1, stock: 'x', qty: 1, price: 1, forced: true });
    const days = closeAll(account, world, day, day + 6);
    // 그날은 반대매매 묶음이 먼저, 그 뒤 3거래일은 조용한 문장(월급날·월세 날은 그날의 묶음)
    expect(days[0]!.lineRule).toBe('margin-call');
    for (const d of days.slice(1, 4)) expect(['quiet-day', 'payday', 'rentday'], d.date).toContain(d.lineRule);
    expect(days.slice(4).some((d) => d.lineRule === 'quiet-day')).toBe(false);
  });

  it('갚는 중에는 채무가 줄면 나, 줄지 않으면 다', () => {
    const { world, account, entryDay } = chapter(45);
    jobless(account, 45, entryDay);
    account.recovery = { phase: 'repaying', remaining: null, adjusted: 0, saved: 0, shifts: 0, firstRebuy: false, events: [] };
    const day = entryDay + 10;
    account.cash = -1_000_000;
    closeAll(account, world, entryDay + 5, day - 1);
    // 그날 갚았다: 현금(채무)이 줄었다
    account.cash += 50_000;
    closeDay(account, world, day);
    const down = account.days.at(-1)!;
    closeDay(account, world, day + 1);
    const flat = account.days.at(-1)!;
    account.cash -= 50_000;
    closeDay(account, world, day + 2);
    const up = account.days.at(-1)!;
    const special = ['payday', 'rentday', 'retired-payday', 'retired-rentday'];
    if (!special.includes(down.lineRule)) expect(down.lineRule).toBe('repay-down');
    if (!special.includes(flat.lineRule)) expect(flat.lineRule).toBe('repay-still');
    if (!special.includes(up.lineRule)) expect(up.lineRule).toBe('repay-still');
    expect(DAILY_LINE_V3_LINE_RULES[flat.line]?.needs ?? []).not.toContain('debtUp');
    expect(DAILY_LINE_V3_LINE_RULES[up.line]?.unless ?? []).not.toContain('debtUp');
  });
});

describe('재직 판의 새 문장(#50, 12-more-daily-lines)', () => {
  const added = new Set([...WORK_DAY_LINES.lines, ...Object.values(DAILY_LINES_V3_MORE).flat()]);

  it('기존 판(life-v1·v2)의 재직 결산은 #50 전과 한 줄도 다르지 않다', () => {
    // #50 전 DAILY_LINES와 29·35·45·55세 결산 2060번의 지문 (src/tools 임시 측정으로 잼)
    expect(createHash('sha256').update(JSON.stringify(DAILY_LINES)).digest('hex').slice(0, 16)).toBe('0789d4ea6c3d1e3a');
    const out: string[] = [];
    for (const [name, markets] of [['v1', seededLifeMarkets], ['v2', seededLifeMarketsV2]] as const) {
      for (const age of [29, 35, 45, 55] as const) {
        const { world, account, entryDay, deadline } = chapter(age, markets(SEED));
        for (const d of closeAll(account, world, entryDay, deadline.day)) {
          expect(added.has(d.line), d.line).toBe(false);
          out.push(`${name}${age}:${d.lineRule}:${d.line}`);
        }
      }
    }
    expect(out).toHaveLength(2060);
    expect(createHash('sha256').update(out.join('\n')).digest('hex').slice(0, 16)).toBe('5513f42e14f9dc77');
  });

  it('새 판의 재직 결산에는 「출근한 하루」와 더한 문장이 나온다', () => {
    const { world, account, entryDay, deadline } = chapter(35);
    const days = closeAll(account, world, entryDay, deadline.day);
    expect(days.filter((d) => d.lineRule === 'work-day').length).toBeGreaterThan(10);
    expect(days.some((d) => d.lineRule === 'no-holdings' && added.has(d.line))).toBe(true);
    // 재직 층이라 일터 없는 판에는 나오지 않는다
    const off = chapter(35);
    jobless(off.account, 35, off.entryDay);
    expect(closeAll(off.account, off.world, off.entryDay, off.deadline.day).some((d) => d.lineRule === 'work-day')).toBe(false);
  });

  it('야근한 날(overtimeToday)과 생활 카드가 뜬 날은 「출근해서 퇴근했다」를 쓰지 않는다', () => {
    const { world, account, entryDay } = chapter(35);
    const day = entryDay + 3;
    const s = { day, cash: 1, holding: false, holdingLoss: false, traded: false, pnl: 0, onCredit: false, severance: false };
    expect(lineFactsV3(account, world, s)).not.toContain('overtimeToday');
    account.employment = { version: 1, applications: [], completedTradingDays: 0, history: [], overtimeDay: day } as never;
    expect(lineFactsV3(account, world, s)).toContain('overtimeToday');
    expect(lineFactsV3(account, world, { ...s, day: day + 1 })).not.toContain('overtimeToday');
    const line = '출근해서 퇴근했다. 요약하면 그게 다다.';
    const only: DailyLineRuleV3 = { ...WORK_DAY_LINES, chance: 1 };
    const pick = (facts: LineFact[]) => Array.from({ length: 60 }, (_, i) => pickLineV3([only], SEED, `2027-05-${i}`, { ...plain, facts }, [])!.line);
    expect(pick(['employed'])).toContain(line);
    expect(pick(['employed', 'overtimeToday'])).not.toContain(line);
    expect(pick(['employed', 'cardToday'])).not.toContain(line);
  });

  it('잔잔한 날(pnl-flat)의 13-midlife-cards 4문장은 오늘 사거나 판 날에만 나온다', () => {
    const fresh = [
      '오늘 제일 많이 움직인 건 내 엄지다.',
      '숙제는 해 갔는데 검사를 안 한 기분이다.',
      '분명히 눌렀다. 계좌는 못 본 척한다.',
      '주문했는데 자랑할 것도 숨길 것도 없다.',
    ];
    for (const line of fresh) expect(DAILY_LINES_V3_MORE['pnl-flat'], line).toContain(line);
    const flat = dailyLineRulesV3(true).find((r) => r.id === 'pnl-flat')!;
    const only: DailyLineRuleV3 = { ...flat, chance: 1 };
    const pick = (facts: LineFact[]) => Array.from({ length: 80 }, (_, i) => pickLineV3([only], SEED, `2027-06-${i}`, { ...plain, facts }, [])!.line);
    const traded = pick(['employed', 'traded']);
    for (const line of fresh) expect(traded, line).toContain(line);
    for (const line of fresh) expect(pick(['employed']), line).not.toContain(line);
  });
});

describe('다 판 날의 한 줄 (2026-12-26)', () => {
  /** 그 묶음에서 그 상황에 쓸 수 있는 문장 전부. 최근 기억을 늘려 가며 아직 안 쓴 문장을 차례로 꺼낸다 */
  const usable = (rule: DailyLineRuleV3, s: LineSituation) => {
    const only: DailyLineRuleV3 = { ...rule, chance: 1 };
    const recent: string[] = [];
    for (let i = 0; i <= rule.lines.length; i++) {
      const got = pickLineV3([only], SEED, `2027-03-${i}`, s, recent);
      if (!got || recent.includes(got.line)) break;
      recent.push(got.line);
    }
    return recent;
  };
  const needsHolding = Object.entries(DAILY_LINE_V3_LINE_RULES)
    .filter(([, r]) => r.needs?.some((f) => f === 'holding' || f === 'holdingLoss')).map(([line]) => line);
  const layers = [true, false].map((employed) => ({ employed, rules: dailyLineRulesV3(employed) }));

  it('조건을 단 문장은 모두 어느 묶음에 실제로 있다', () => {
    const all = new Set([...layers.flatMap(({ rules }) => rules.flatMap((r) => r.lines)), ...DAILY_LINES.flatMap((r) => r.lines)]);
    for (const line of Object.keys(DAILY_LINE_V3_LINE_RULES)) expect(all.has(line), line).toBe(true);
  });

  it('물타기·「내일 볼 이유」 문장은 들고 있을 때만, 물타기는 평단보다 내린 종목이 있을 때만', () => {
    const payday = dailyLineRulesV3(true).find((r) => r.id === 'payday')!;
    const water = '월급이 들어왔다. 물탈 돈이 생겼다.';
    const on = (facts: LineFact[]) => usable(payday, { ...plain, special: ['payday'], facts });
    expect(on(['employed', 'salaryToday'])).not.toContain(water);
    expect(on(['employed', 'salaryToday', 'holding'])).not.toContain(water);
    expect(on(['employed', 'salaryToday', 'holding', 'holdingLoss'])).toContain(water);
    const small = dailyLineRulesV3(false).find((r) => r.id === 'retired-small-down')!;
    const tomorrow = '조금 내렸다. 내일 볼 이유가 생겼다.';
    const down = { ...plain, pnl: -1, traded: true };
    expect(usable(small, { ...down, facts: ['traded'] })).not.toContain(tomorrow);
    expect(usable(small, { ...down, facts: ['traded', 'holding'] })).toContain(tomorrow);
  });

  it('평단보다 내린 종목(holdingLoss)은 들고 있을 때만 참이다', () => {
    const { world, account, entryDay } = chapter(35);
    const s = { day: entryDay, cash: 1, holding: true, holdingLoss: true, traded: false, pnl: 0, onCredit: false, severance: false };
    expect(lineFactsV3(account, world, s)).toEqual(expect.arrayContaining(['holding', 'holdingLoss']));
    expect(lineFactsV3(account, world, { ...s, holdingLoss: false })).not.toContain('holdingLoss');
    expect(lineFactsV3(account, world, { ...s, holding: false })).not.toContain('holdingLoss');
  });

  it('다 팔고 끝난 날에도 후보가 비지 않고, 들고 있어야 말이 되는 문장은 나오지 않는다', () => {
    const specials = [[], ['payday'], ['rentday'], ['friday'], ['monday'], ['firstTradingDay'], ['lastTradingDay'], ['beforeFestival'], ['gameFirstDay']];
    const extras: Partial<LineSituation>[] = [{}, { lossStreak: 3 }, { lossStreak: 5 }, { winStreak: 3 }, { flags: ['soldThenRose'] }, { flags: ['boughtThenFell'] },
      { flags: ['firstBuy'] }, { flags: ['marginShort', 'onCredit'] }, { weather: 'rain' }];
    let checked = 0;
    for (const { employed, rules } of layers) {
      for (const pnl of [-8, -4, -2.5, -1.5, -0.5, 0, 0.5, 1.5, 2.5, 4, 8]) {
        for (const special of specials) {
          for (const extra of extras) {
            const facts: LineFact[] = employed ? ['employed', 'traded'] : ['traded'];
            const s: LineSituation = { ...plain, pnl, special, traded: true, ...extra, facts, season: 'spring' };
            expect(pickLineV3(rules, SEED, '2027-04-07', s, []), `${employed} ${pnl} ${special} ${JSON.stringify(extra)}`).not.toBeNull();
            for (const rule of rules) for (const line of usable(rule, s)) expect(needsHolding, `${rule.id} ${line}`).not.toContain(line);
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });
});

describe('일터 없는 한 해의 한 줄 (#322)', () => {
  const rules = dailyLineRulesV3(false);
  const { world, entryDay } = chapter(35);
  const repay = (change?: 'debtUp' | 'debtDown'): LineSituation => ({
    ...plain, flags: ['noHoldings', 'minusCash'],
    facts: ['repaying', 'recovery', 'buyBlocked', 'noCash', 'pnlZero', ...(change ? [change] : [])],
  });
  const year = (situation: (i: number) => LineSituation, pool = rules) => {
    const recent: string[] = [];
    const count = new Map<string, number>();
    const last = new Map<string, number>();
    let gap = Infinity;
    const rulesUsed = new Set<string>();
    for (let i = 0; i < 245; i++) {
      const date = world.calendar.dateOf(entryDay + i);
      const got = pickLineV3(pool, SEED, date, situation(i), recent)!;
      const previous = last.get(got.line);
      if (previous !== undefined) gap = Math.min(gap, i - previous);
      last.set(got.line, i);
      count.set(got.line, (count.get(got.line) ?? 0) + 1);
      rulesUsed.add(got.rule);
      recent.push(got.line);
      recent.splice(0, recent.length - DAILY_LINE_MEMORY_V3);
    }
    return { most: Math.max(...count.values()), kinds: count.size, rulesUsed, gap, lines: [...count.keys()] };
  };

  // 다른 묶음으로 넘어가서 부족분이 가려지지 않게 한 묶음씩 같은 조건으로 반복한다.
  const cases: [string, LineSituation][] = [
    ['quiet-day', { ...plain, traded: true, facts: ['quiet', 'traded', 'cardToday'] }],
    ['repay-down', repay('debtDown')],
    ['repay-still', repay()],
    ['repay-still', repay('debtUp')],
    ['jobless-day', { ...plain, facts: ['jobless', 'incomeToday', 'appliedToday', 'cardToday'] }],
    ['retired-minus-cash', { ...plain, flags: ['minusCash'], facts: ['noCash', 'buyBlocked'] }],
    ['retired-no-holdings', { ...plain, flags: ['noHoldings'], facts: ['noCash', 'buyBlocked'] }],
  ];
  it.each(cases)('%s에서 조건을 거르고도 21줄 이상이며 20거래일 안에 반복하지 않는다 (%#)', (id, situation) => {
    const rule = rules.find(r => r.id === id)!;
    const { most, kinds, gap, lines } = year(() => situation, [rule]);
    expect(kinds).toBeGreaterThan(20);
    expect(gap).toBeGreaterThan(20);
    expect(most).toBeLessThanOrEqual(12);
    if (id === 'repay-still') {
      const up = situation.facts!.includes('debtUp');
      for (const key of ['needs', 'unless'] as const) {
        const guarded = rule.lines.filter(line => DAILY_LINE_V3_LINE_RULES[line]?.[key]?.includes('debtUp'));
        expect(guarded.length).toBeGreaterThanOrEqual(2);
        for (const line of guarded) expect(lines.includes(line), line).toBe(up === (key === 'needs'));
      }
    }
  });

  it('같은 문장이 한 해에 12번을 넘지 않는다', () => {
    for (const [name, up] of [['그대로', () => false], ['늘기만', () => true], ['섞임', (i: number) => i % 3 === 0]] as const) {
      const { most, kinds, gap } = year(i => repay(up(i) ? 'debtUp' : undefined));
      expect(gap, name).toBeGreaterThan(20);
      expect(most, name).toBeLessThanOrEqual(12);
      expect(kinds, name).toBeGreaterThan(20);
    }
  });

  it('갚는 중 묶음(repay-still)은 여전히 먼저 쓰인다', () => {
    expect(year(() => repay()).rulesUsed.has('repay-still')).toBe(true);
  });
});
