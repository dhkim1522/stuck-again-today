// 이야기 7 「55세 희망퇴직」의 화면 문구. 카드와 확인 창의 {위로금}을 그 판의 금액으로 채우고,
// 특별 상여 알림과 퇴사 확인 창의 경고를 만든다(결산 줄은 Settle.tsx). 나가는 날의 장소와 예정 월급도 여기서 고른다.
// 규칙은 src/engine/earlyRetirement.ts.
import { EARLY_RETIREMENT_COPY } from '../data/stories/earlyRetirement.ts';
import type { Account } from '../engine/account/state.ts';
import type { GameTime } from '../engine/clock.ts';
import { retireOfferAmount, retireOfferExitDay, retireOfferForfeits } from '../engine/earlyRetirement.ts';
import type { Calendar } from '../engine/calendar.ts';
import { placeAt, type TodayConditions } from '../engine/conditions.ts';
import { isEmployed, paydaySalary, retireOfferRecord } from '../engine/employment.ts';
import { PLACES, type PlaceId } from '../data/conditions.ts';
import { choiceWon, won } from './format.ts';

const AMOUNT = '{위로금}';
/** 평일 시간표에서 집에 닿는 때(19:00) */
const HOME_EVENING = PLACES.at(-1)!.from;
/** 평일 시간표에서 회사를 나서는 때(18:00). 「상자 하나」가 늦게 열려도 장면은 이 전의 저물녘 회사다. */
export const OFFICE_UNTIL = PLACES.find(place => place.id === 'commuteHome')!.from;
/**
 * 나가는 날 퇴근 전 장면의 조건. `conditionsFor`는 무직이면 장소를 집으로 바꾸므로, 그날만 평소 시간표의 장소(회사 → 퇴근길 → 집)로 되돌린다.
 * 장소만 화면에서 고친다. 계좌와 기록은 그대로다.
 */
export function lastWorkdayConditions(conditions: TodayConditions, minute: number): TodayConditions {
  const { id, name } = placeAt(minute);
  return { ...conditions, place: id, placeName: name };
}

/** 마지막 출근 카드 「상자 하나」 */
export const RETIRE_OFFER_LAST_DAY = 'retire-offer-last-day';

/**
 * 문장의 {위로금}을 그 판의 위로금(선택지 금액 형식)으로 채운다.
 * 화면에 보일 문장은 「2,000만 / 원」처럼 금액 중간에서 줄이 바뀌지 않게 공백을 줄바꿈 없는 공백으로 둔다.
 * 기록으로 남기는 문장(`screen: false`)은 보통 공백을 쓴다.
 */
export function retireOfferText(text: string, account: Pick<Account, 'employment' | 'retired' | 'ledger'>,
  screen = true): string {
  if (!text.includes(AMOUNT)) return text;
  const amount = choiceWon(retireOfferAmount(account));
  return text.replaceAll(AMOUNT, screen ? amount.replaceAll(' ', '\u00a0') : amount);
}

/** 10월 월급날 특별 상여 알림. 그날 상여가 없으면 없음 */
export function retireOfferBonusNotice(account: Pick<Account, 'ledger'>, day: number): string | undefined {
  const bonus = account.ledger.find(entry => entry.day === day && entry.kind === 'bonus');
  return bonus && EARLY_RETIREMENT_COPY.bonusNotice(won(bonus.amount));
}

/** 희망퇴직을 신청한 판이 위로금 전에 퇴사하려 할 때 확인 창에 더하는 한 줄 */
export function retireOfferForfeitNotice(account: Account, calendar: Calendar, at: GameTime): string | undefined {
  return retireOfferForfeits(account, calendar, at) ? EARLY_RETIREMENT_COPY.forfeit : undefined;
}

/**
 * 화면에 보일 그 월급날의 예정 월급. 희망퇴직을 신청하고 아직 다니는 판은 4월 30일 뒤의 월급날을 세지 않는다
 * (위로금이 대신한다). 실제 지급과 서버 재생은 `paydaySalary` 그대로다.
 */
export function upcomingSalary(account: Account, calendar: Calendar, day: number): number {
  const exit = retireOfferExitDay(account, calendar);
  return exit !== undefined && day > exit ? 0 : paydaySalary(account, calendar, day);
}

/**
 * 희망퇴직으로 나간 날, 평소 퇴근해 집에 닿는 때까지. 퇴사는 17:30에 발효되지만 그날 화면은
 * 다니던 날의 시간표(회사 → 퇴근길)를 따른다.
 */
export function leavingOnRetireOffer(account: Pick<Account, 'employment'>, at: GameTime): boolean {
  const exit = retireOfferRecord(account).exit;
  return !!exit && exit.at.day === at.day && at.minute < HOME_EVENING;
}

/**
 * 장면과 카드 그림이 함께 쓰는 지금 장소. 다니는 판과 희망퇴직으로 나가는 날(집에 닿기 전)은 평일 시간표의 장소,
 * 그 밖(무직·은퇴)은 집이다. 「상자 하나」가 열려 있는 동안 사무실에 머무는 것은 화면(App)이 따로 고친다.
 */
export function scenePlace(account: Pick<Account, 'employment' | 'retired'>, at: GameTime): PlaceId {
  return onWorkSchedule(account, at) ? placeAt(at.minute).id : 'home';
}

/** 평일 시간표(집 → 출근길 → 사무실 → 퇴근길 → 집)를 따르는 때인가. 다니는 판과 희망퇴직으로 나가는 날이다 */
export function onWorkSchedule(account: Pick<Account, 'employment' | 'retired'>, at: GameTime): boolean {
  return isEmployed(account) || leavingOnRetireOffer(account, at);
}

/** 희망퇴직으로 나간 날 화면에 띄울 그 직장. 첫 직장이면 없음(장면 이름 「회사」를 쓴다) */
export function retireOfferEmployer(account: Pick<Account, 'employment'>) {
  const last = account.employment?.history.filter(change => change.mode === 'employed').at(-1);
  return last?.mode === 'employed' ? last.employer : undefined;
}

/** 희망퇴직으로 나간 다음 날. 「출근 알람 없이」 아침은 이날 맞는다(나간 날은 이미 저녁이다). */
export function morningAfterRetireOffer(change: { retireOffer?: boolean; at: GameTime }): number {
  return change.retireOffer ? change.at.day + 1 : change.at.day;
}
