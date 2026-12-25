/**
 * 이야기 7 「55세 희망퇴직」의 규칙. 클라이언트와 서버 재생이 같이 쓴다. 문구와 날짜는 `src/data/stories/earlyRetirement.ts`.
 *
 * - 판의 처지(`@retire-offer:*`)는 계좌의 직장 기록으로 정한다.
 * - 신청한 판이 4월 30일 17:30에 그 직장에 다니고 있으면 퇴사가 발효되고 그때 월급의 여덟 배를 위로금으로 받는다.
 *   위로금은 나간 날이 든 구간부터 남은 월급날의 월급을 대신한다(`intervalSalary`).
 * - 남은 판의 회복한 해에는 10월 월급날에 월급의 네 배를 특별 상여로 더 받는다.
 */
import { FIRST_EMPLOYER } from '../data/employment.ts';
import { MONEY } from '../data/money.ts';
import {
  RETIRE_OFFER, RETIRE_OFFER_RULES as RULES, RETIRE_OFFER_STAYED, RETIRE_OFFER_STORY,
} from '../data/stories/earlyRetirement.ts';
import { addFlow, type Account, type GameWorld } from './account/state.ts';
import type { Calendar } from './calendar.ts';
import { compareTime, playerStart, type GameTime } from './clock.ts';
import { isEmployed, leaveOnRetireOffer, monthlySalary, retireOfferRecord, syncEmployment, type EmploymentTransition } from './employment.ts';
import { Rng } from './rng.ts';
import { isNewStoryMarket, matchesStory } from './storyConditions.ts';

const AGE = 55;
type EmploymentAccount = Pick<Account, 'employment' | 'retired'>;
const JUNIOR_FACTS = ['career-coworker-checked', 'career-coworker-separate', 'career-revise-together'];

/** 55세가 되기 전의 마지막 직장 기록. 없으면 첫 직장이다. */
function before55(account: EmploymentAccount): EmploymentTransition | undefined {
  return account.employment?.history.filter(change => change.age < AGE).at(-1);
}

function employedAt55(account: EmploymentAccount): boolean {
  return (before55(account)?.mode ?? 'employed') === 'employed';
}

/** 55세에 희망퇴직 말고 잡히거나 일어난 직장 변화(퇴사·이직·전업). 장 끝의 정년 퇴직은 뺀다. */
function otherChanges(account: EmploymentAccount): EmploymentTransition[] {
  const state = account.employment;
  const changes = (state?.history ?? []).filter(change => change.age === AGE && change.mode !== 'retired' && !change.retireOffer);
  if (state?.pending?.age === AGE) changes.push(state.pending);
  return changes;
}

/** 55세를 시작한 직장의 기록 이름(`careerWorkplace` 값). 후배 기록이 그 직장의 것인지 본다. */
function startWorkplace(account: EmploymentAccount): string {
  const latest = account.employment?.history.filter(change => change.age < AGE && change.mode === 'employed').at(-1);
  return latest?.mode === 'employed' ? `${latest.employer.id}:${latest.age}:${latest.date}` : FIRST_EMPLOYER.id;
}

/** 판의 시드로 정하는 가을의 형편. 이어하기에서는 같다. */
export function retireOfferRebound(calendar: Pick<Calendar, 'lifeMarketSeed'>): boolean {
  const run = calendar.lifeMarketSeed?.split(':')[1] ?? '';
  return Rng.of(run, RULES.kindSeed).chance(0.5);
}

/** 이야기 조건에 더하는 판의 처지. 새 시장의 55세와 67세 판에만 값을 낸다. */
export function retireOfferContext(
  age: number, account: EmploymentAccount, calendar: Pick<Calendar, 'lifeMarketSeed'>, ids: readonly string[],
): string[] {
  if (age < AGE || !isNewStoryMarket(calendar)) return [];
  const context: string[] = [];
  const { exit } = retireOfferRecord(account);
  const started = employedAt55(account);
  const changes = otherChanges(account);
  if (age === AGE && started && !account.retired) context.push(RETIRE_OFFER.eligible);
  if (exit) context.push(RETIRE_OFFER.exited);
  else if (started && !changes.length) context.push(RETIRE_OFFER.stayed);
  if (changes.length) context.push(RETIRE_OFFER.leaving);
  const workplace = startWorkplace(account);
  const facts = account.employment?.careerWorkplace;
  if (JUNIOR_FACTS.some(id => ids.includes(id) && (facts?.[id] ?? FIRST_EMPLOYER.id) === workplace)) context.push(RETIRE_OFFER.junior);
  context.push(retireOfferRebound(calendar) ? RETIRE_OFFER.rebound : RETIRE_OFFER.slump);
  return context;
}

/**
 * 희망퇴직 카드의 창. 아직 나가지 않은 판이 55세에 다른 일로 회사를 떠나면 그 뒤의 카드는 뜨지 않고,
 * 열려 있던 카드는 떠나는 때에 소리 없이 닫힌다(놓침 문장을 남기지 않는다).
 */
export function retireOfferWindow<Card extends { story: string; missed?: string }, Window extends { from: GameTime; until: GameTime }>(
  card: Card, timing: Window, account: EmploymentAccount, age: number,
): { card: Card; timing: Window } | undefined {
  if (card.story !== RETIRE_OFFER_STORY || age !== AGE || retireOfferRecord(account).exit) return { card, timing };
  const cut = otherChanges(account).map(change => change.at).sort(compareTime)[0];
  if (!cut || compareTime(timing.until, cut) <= 0) return { card, timing };
  if (compareTime(cut, timing.from) <= 0) return;
  const { missed: _missed, ...rest } = card;
  return { card: rest as Card, timing: { ...timing, until: cut } };
}

/** 위로금. 나간 판은 받은 금액, 아직 다니는 판은 지금 월급의 여덟 배 */
export function retireOfferAmount(account: Pick<Account, 'employment' | 'retired' | 'ledger'>): number {
  const paid = account.ledger.find(entry => entry.kind === 'severance');
  return paid ? paid.amount : monthlySalary(account) * RULES.severanceMonths;
}

/** 그해 4월 30일(마지막 출근)의 날 번호 */
function exitDay(a: Pick<Account, 'startDay'>, calendar: Calendar): number {
  const year = calendar.dateOf(a.startDay).slice(0, 4);
  return playerStart(calendar, `${year}-${RULES.exitDate}`).day;
}

/** 신청한 판이 아직 그 직장에 있고 그날이 4월 30일이면 참 */
function severanceDue(a: Account, calendar: Calendar, day: number): boolean {
  if (a.lifeEventAge !== AGE || !isNewStoryMarket(calendar)) return false;
  const { applied, exit } = retireOfferRecord(a);
  if (!applied || exit || !employedAt55(a)) return false;
  return exitDay(a, calendar) === day;
}

/**
 * 신청한 판이 다른 일로 떠나지 않은 채 아직 다니고 있으면 나갈 날(4월 30일)의 날 번호.
 * 화면의 예정 월급은 이날 뒤의 월급날을 세지 않는다(위로금이 대신한다). 지급 규칙은 `intervalSalary`가 그대로 맡는다.
 */
export function retireOfferExitDay(a: Account, calendar: Calendar): number | undefined {
  if (a.lifeEventAge !== AGE || !isNewStoryMarket(calendar)) return undefined;
  const { applied, exit } = retireOfferRecord(a);
  if (!applied || exit || !employedAt55(a) || !isEmployed(a) || otherChanges(a).length) return undefined;
  return exitDay(a, calendar);
}

/** 남은 판의 회복한 해이고 그날이 10월 월급날이면 참 */
function bonusDue(a: Account, calendar: Calendar, day: number, payday: boolean): boolean {
  if (!payday || a.lifeEventAge !== AGE || !isNewStoryMarket(calendar) || !isEmployed(a)) return false;
  if (calendar.dateOf(day).slice(5, 7) !== RULES.bonusMonth) return false;
  const context = retireOfferContext(AGE, a, calendar, []);
  return context.includes(RETIRE_OFFER.stayed) && context.includes(RETIRE_OFFER.rebound);
}

/**
 * 앞으로 들어올 위로금이나 특별 상여. 오늘 챙길 것의 다가오는 돈에 쓴다.
 * 위로금은 신청한 판이 다른 일로 떠나지 않은 채 다니고 있을 때, 상여는 10월 월급날에만 낸다(그 전 10-07에 공지가 온다).
 */
export function retireOfferForecast(a: Account, calendar: Calendar, day: number, payday: boolean,
): { kind: 'severance' | 'bonus'; amount: number; minute: number } | undefined {
  if (severanceDue(a, calendar, day) && isEmployed(a) && !otherChanges(a).length) {
    return { kind: 'severance', amount: monthlySalary(a) * RULES.severanceMonths, minute: RULES.exitMinute };
  }
  if (bonusDue(a, calendar, day, payday)) return { kind: 'bonus', amount: monthlySalary(a) * RULES.bonusMonths, minute: MONEY.morningMinute };
  return undefined;
}

/** 4월 30일 17:30. 신청한 판이 그때 그 직장에 다니면 나가고 위로금을 받는다. */
export function retireOfferStep(a: Account, world: GameWorld, day: number): void {
  const calendar = world.calendar;
  if (!severanceDue(a, calendar, day)) return;
  const at = { day, minute: RULES.exitMinute };
  syncEmployment(a, world, at);
  const changed = (a.employment?.history ?? []).some(change => change.age === AGE && change.mode !== 'retired');
  if (changed || !isEmployed(a)) return;
  const amount = monthlySalary(a) * RULES.severanceMonths;
  leaveOnRetireOffer(a, calendar, at);
  addFlow(a, { ...at, kind: 'severance', amount });
}

/** 남은 판의 회복한 해, 10월 월급날 아침에 월급과 함께 넣는 특별 상여 */
export function retireOfferBonus(a: Account, world: GameWorld, day: number, payday: boolean, minute: number): number {
  if (!bonusDue(a, world.calendar, day, payday)) return 0;
  const amount = monthlySalary(a) * RULES.bonusMonths;
  addFlow(a, { day, minute, kind: 'bonus', amount });
  return amount;
}

/** 신청한 판이 4월 30일 퇴근 전에 회사를 떠나는 선택을 하면 위로금을 받지 못한다. 고르기 전에 알린다. */
export function retireOfferForfeits(account: EmploymentAccount & Pick<Account, 'lifeEventAge' | 'startDay'>,
  calendar: Calendar, at: GameTime): boolean {
  if (account.lifeEventAge !== AGE || !isNewStoryMarket(calendar)) return false;
  const { applied, exit } = retireOfferRecord(account);
  if (!applied || exit) return false;
  const exitAt = { day: exitDay(account, calendar), minute: RULES.exitMinute };
  // 퇴사·이직은 다음 날 아침에 발효된다. 4월 30일에 고르면 그 전에 위로금을 받는다.
  return compareTime({ day: at.day + 1, minute: 0 }, exitAt) <= 0;
}

/**
 * 55세 장을 희망퇴직 없이 그 직장에서 마친 판. 장 끝에 화면 컷용 숨은 기록(RETIRE_OFFER_STAY_END)을 남길지 정한다.
 * 장 끝의 정년 기록(retireEmployment)보다 먼저 부른다.
 */
export function retireOfferStayedToEnd(account: EmploymentAccount, calendar: Calendar, ids: readonly string[]): boolean {
  return matchesStory(RETIRE_OFFER_STAYED, [...ids, ...retireOfferContext(AGE, account, calendar, ids)]);
}
