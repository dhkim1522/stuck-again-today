/**
 * 큰 사건 뒤의 조용한 날(1회차 재주행 가2, docs/game-2.0/revamp/8-playthrough-review-1.md).
 *
 * 반대매매, 파산, 퇴사, 이별, 희망퇴직 신청, 마지막 출근이 있던 그 때부터 그 뒤 3거래일까지가 조용한 날이다.
 * 그동안 새 판(life-v3)의 생활 카드(명절처럼 그날만의 카드는 빼고)와 점심 내기를 쉰다.
 * 결산 한 줄과 주말 요약 한 줄의 조용한 문장 묶음(9-copy-fixes 나8 「마」)도 같은 기간을 쓴다. 다른 곳에서 새로 세지 말고 이 판정을 부른다.
 *
 * 판정은 계좌만 읽는다. 클라이언트와 서버 재생이 같은 계좌로 같은 답을 낸다.
 * 이별은 이야기 기록에서 읽은 「지금 사귀는 중」이 끝난 때(`lifeCardLog.partnerEnded`, lifeCardLog.ts notePartner)를 쓴다.
 */
import type { Account } from './account/state.ts';
import type { Calendar } from './calendar.ts';
import { compareTime, type GameTime } from './clock.ts';
import { isNewStoryMarket } from './storyConditions.ts';

/** 희망퇴직(이야기 7)이 열리는 나이(earlyRetirement.ts) */
const RETIRE_OFFER_AGE = 55;

/** 사건이 있던 날 뒤로 쉬는 거래일 수 */
export const QUIET_TRADING_DAYS = 3;

export type QuietEventKind = 'marginCall' | 'bankrupt' | 'leftJob' | 'breakup' | 'retireOfferApplied';

export interface QuietEvent {
  kind: QuietEventKind;
  at: GameTime;
}

type QuietAccount = Pick<Account, 'ledger' | 'lifeEventAge' | 'startDay'> &
  Partial<Pick<Account, 'recovery' | 'employment' | 'lifeCardLog'>>;

/**
 * 이 나이에 있었던 큰 사건. 퇴사(`leftJob`)는 직장에 다니다가 직장 없는 상태(무직·전업 투자)가 된 때다.
 * 희망퇴직의 마지막 출근도 같은 전이로 남으므로 여기에 든다. 장 끝의 정년 퇴직은 넣지 않는다.
 */
export function quietEvents(a: QuietAccount, calendar: Calendar): QuietEvent[] {
  if (!isNewStoryMarket(calendar)) return [];
  const age = a.lifeEventAge;
  const events: QuietEvent[] = [];
  for (const entry of a.ledger) {
    if (entry.kind === 'sell' && entry.forced && entry.day >= a.startDay) events.push({ kind: 'marginCall', at: { day: entry.day, minute: entry.minute } });
  }
  for (const event of a.recovery?.events ?? []) {
    if (event.kind !== 'bankrupt' || event.age !== age) continue;
    const day = calendar.indexOf(event.date);
    if (day >= a.startDay) events.push({ kind: 'bankrupt', at: { day, minute: event.minute } });
  }
  const history = a.employment?.history ?? [];
  history.forEach((change, i) => {
    const wasEmployed = (i === 0 ? 'employed' : history[i - 1]!.mode) === 'employed';
    if (change.age === age && wasEmployed && (change.mode === 'unemployed' || change.mode === 'investor')) {
      events.push({ kind: 'leftJob', at: change.at });
    }
  });
  const applied = a.employment?.retireOffer;
  if (applied && age === RETIRE_OFFER_AGE) events.push({ kind: 'retireOfferApplied', at: applied.at });
  const ended = a.lifeCardLog?.partnerEnded;
  if (ended) events.push({ kind: 'breakup', at: ended });
  return events;
}

/** 이 때가 큰 사건 뒤의 조용한 날인지. 사건이 있던 그 때부터 그 뒤 3거래일의 끝까지다 */
export function quietAfterBigEvent(a: QuietAccount, calendar: Calendar, t: GameTime): boolean {
  return quietEvents(a, calendar).some(({ at }) => compareTime(t, at) >= 0 && t.day - at.day <= QUIET_TRADING_DAYS);
}
