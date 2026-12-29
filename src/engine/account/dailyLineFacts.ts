/**
 * 새 판(life-v3) "오늘의 한 줄"이 보는 그날의 사실(LineFact, src/data/dailyLinesV3.ts).
 * 계좌만 읽는다. 클라이언트와 서버 재생이 같은 계좌로 같은 답을 낸다.
 */
import type { LineFact } from '../../data/dailyLinesV3.ts';
import { TIME } from '../../data/time.ts';
import { isEmployed } from '../employment.ts';
import { quietAfterBigEvent } from '../quietDays.ts';
import type { Account, DayRecord, GameWorld, LedgerEntry, LedgerKind } from './state.ts';

/** 들어온 돈으로 보는 장부 줄 (나8 「나」: 월급·수당·판매 대금) */
const INCOME: ReadonlySet<LedgerKind> = new Set(['salary', 'sell', 'card', 'gift', 'lottery', 'race', 'designatedDrive', 'shopShift', 'severance', 'bonus', 'fork']);
/** 「현금은 그대로다」를 거짓으로 만드는 장부 줄 (나8 「가」: 월세·카드 지출·월급) */
const CASH_MOVES: ReadonlySet<LedgerKind> = new Set(['rent', 'card', 'salary']);

export interface CloseSituation {
  day: number;
  /** 결산 시각의 현금 */
  cash: number;
  holding: boolean;
  /** 들고 있는 종목 가운데 결산 시세가 평단보다 낮은 것이 있다 */
  holdingLoss: boolean;
  traded: boolean;
  /** 오늘 손익 (원) */
  pnl: number;
  onCredit: boolean;
  /** 위로금을 받은 날(그날은 출근했다) */
  severance: boolean;
}

/** 지난 결산 뒤에 생긴 장부 줄. 지난 결산이 없으면 오늘 것 */
function sinceLastClose(a: Account, prev: DayRecord | undefined, day: number): LedgerEntry[] {
  return a.ledger.filter((e) => prev
    ? e.day > prev.day || (e.day === prev.day && e.minute >= TIME.afterClose)
    : e.day === day);
}

/** 지난 결산 때의 채무. 그 결산 뒤 파산 정리가 있었으면 정리 뒤 남은 채무 */
function debtBefore(a: Account, prev: DayRecord | undefined): number {
  if (!prev) return Math.max(0, -a.base);
  const bankrupt = (a.recovery?.events ?? []).filter((e) => e.kind === 'bankrupt' && e.age === a.lifeEventAge && e.date === prev.date).at(-1);
  return bankrupt ? Math.max(0, bankrupt.amount) : Math.max(0, -prev.cash);
}

export function lineFactsV3(a: Account, world: GameWorld, s: CloseSituation): LineFact[] {
  const prev = a.days.at(-1);
  const phase = a.recovery?.phase;
  const recovery = phase === 'grace' || phase === 'repaying';
  const employed = isEmployed(a) || s.severance;
  const recent = sinceLastClose(a, prev, s.day);
  const facts: LineFact[] = [];
  const add = (fact: LineFact, on: boolean) => { if (on) facts.push(fact); };
  add('retired67', !!a.retired);
  add('employed', employed);
  add('quiet', quietAfterBigEvent(a, world.calendar, { day: s.day, minute: TIME.afterClose }));
  if (phase === 'repaying' && s.cash < 0) {
    const before = debtBefore(a, prev);
    const now = -s.cash;
    add('repaying', true);
    add('debtDown', now < before);
    add('debtUp', now > before);
  }
  add('jobless', !employed && !a.retired && !recovery);
  add('recovery', recovery);
  add('buyBlocked', s.cash < 0 || phase === 'repaying');
  add('noCash', s.cash <= 0);
  add('onCredit', s.onCredit);
  add('holding', s.holding);
  add('holdingLoss', s.holding && s.holdingLoss);
  add('traded', s.traded);
  add('pnlZero', Math.round(s.pnl) === 0);
  add('cashMoved', recent.some((e) => CASH_MOVES.has(e.kind) && e.amount !== 0));
  add('cardToday', a.cards.some((c) => c.day === s.day && !c.missed) || !!a.forks?.some((f) => f.day === s.day));
  add('salaryToday', recent.some((e) => e.kind === 'salary' && e.amount > 0));
  add('incomeToday', recent.some((e) => INCOME.has(e.kind) && e.amount > 0));
  add('appliedToday', !!a.employment?.applications.some((app) => app.source === 'direct' && app.age === a.lifeEventAge && app.appliedAt.day === s.day));
  add('shopShift', recent.some((e) => e.kind === 'shopShift'));
  // 야근은 20:00(EMPLOYMENT_RULES.overtimeFrom)부터 고르고 결산은 시계가 20:00에 닿을 때 먼저 끝나므로, 지금 흐름에서는
  // 결산 때 늘 거짓이다(서버 재생도 같다, server/test/verifiedLifeEmployment.test.ts). 야근 시각이 당겨져도 문장이 거짓이 되지 않게 둔다(#50)
  add('overtimeToday', a.employment?.overtimeDay === s.day);
  return facts;
}
