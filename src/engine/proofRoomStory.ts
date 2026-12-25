/**
 * 이야기 4 「수익 인증방」의 조건 판정. 카드와 문구는 `src/data/stories/proofRoom.ts`, 시세와 기사는 `proofRoomEvents.ts`.
 * 클라이언트와 서버 재생이 같은 계좌·시각으로 부르면 같은 값을 돌려준다.
 */
import { FIRST_EMPLOYER } from '../data/employment.ts';
import type { ProofRoomEvent } from '../data/lifeMarkets.ts';
import { PROOF_ROOM_RULES } from '../data/lifeV3/proofRoom.ts';
import { PROOF_ROOM_DIP_CONTEXT, THREE_DAYS_ACTIVE } from '../data/stories/proofRoom.ts';
import type { Account } from './account/state.ts';
import type { Calendar } from './calendar.ts';
import { compareTime, type GameTime } from './clock.ts';
import { currentEmployer } from './employment.ts';
import { chapterProofRoom } from './proofRoomEvents.ts';
import { isNewStoryMarket } from './storyConditions.ts';
import { threeDaysActive } from './threeDays.ts';

const at = (hour: number, minute: number) => hour * 60 + minute;
/** 초대 카드(P1)가 열리는 때 */
const INVITE = { date: PROOF_ROOM_RULES.invite, minute: at(12, 20) };
/** 방장이 움직인 날 카드(P5)가 열리는 때. 이 순간의 보유를 `proof-room-held`로 남긴다(3절 P5). */
const EXIT = { date: '2026-05-26', minute: at(10, 45) };
/** 점심 내기를 쉬는 마지막 날(0편 5절) */
const LUNCH_PAUSE_UNTIL = '2026-05-29';

/** `chapterProofRoom`은 부를 때마다 판의 시세 국면을 다시 짠다. 장 시드마다 한 번만 읽는다. */
const rooms = new Map<string, ProofRoomEvent | undefined>();
export function proofRoomOf(calendar: Pick<Calendar, 'lifeMarketSeed'>): ProofRoomEvent | undefined {
  const seed = calendar.lifeMarketSeed;
  if (!seed || !isNewStoryMarket(calendar)) return;
  if (!rooms.has(seed)) {
    if (rooms.size > 64) rooms.clear();
    rooms.set(seed, chapterProofRoom(seed));
  }
  return rooms.get(seed);
}

type RoomAccount = Pick<Account, 'startDay' | 'holdings' | 'ledger' | 'employment' | 'retired'> &
  Partial<Pick<Account, 'recovery' | 'lifeEventAge' | 'lifeEventDays'>>;

/**
 * 05-26 10:45에 뽑힌 종목을 들고 있었는지. 지금 보유에서 그 뒤의 매매를 되돌려 센다(같은 분의 매매는 그 뒤로 본다).
 * 산 적은 초대 날(05-18)부터 센다. 그 전부터 들고 있다 판 사람은 방과 상관없는 매매다.
 */
function heldAtExit(account: RoomAccount, calendar: Calendar, stock: string): 'yes' | 'sold' | 'never' {
  const exit = { day: calendar.indexOf(EXIT.date), minute: EXIT.minute };
  const invite = calendar.indexOf(INVITE.date);
  let qty = account.holdings[stock]?.qty ?? 0;
  let bought = false;
  for (const entry of account.ledger) {
    if (entry.stock !== stock || !entry.qty) continue;
    if (compareTime(entry, exit) >= 0) {
      if (entry.kind === 'buy') qty -= entry.qty;
      else if (entry.kind === 'sell' || entry.kind === 'delisting') qty += entry.qty;
    } else if (entry.kind === 'buy' && entry.day >= invite) bought = true;
  }
  return qty > 0 ? 'yes' : bought ? 'sold' : 'never';
}

/** 05-26 10:45부터 그날 안에 뽑힌 종목을 샀는지(같은 분 포함). 이 판의 컷은 「구경만 했다」가 아니다(6절). */
function boughtAfterExit(account: RoomAccount, calendar: Calendar, stock: string): boolean {
  const exit = { day: calendar.indexOf(EXIT.date), minute: EXIT.minute };
  return account.ledger.some(entry => entry.stock === stock && entry.kind === 'buy' && !!entry.qty &&
    entry.day === exit.day && compareTime(entry, exit) >= 0);
}

/**
 * 조건 판정에 더하는 문맥(29세 life-v3 판만): 방의 정체·종목, 첫 직장에 다니는 중인지, P5 순간의 보유, 그날 P5 뒤에 샀는지.
 * 저장에는 남지 않는다. 카드가 열릴 때 `marks`가 정체·종목·보유·P5 뒤 매수를 기록으로 남긴다.
 */
export function proofRoomContext(age: number, account: RoomAccount, calendar: Calendar): string[] {
  const room = age === 29 ? proofRoomOf(calendar) : undefined;
  if (!room) return [];
  return [`@proof-room:${room.kind}`, `@proof-room-stock:${room.stock}`,
    ...(currentEmployer(account)?.id === FIRST_EMPLOYER.id ? ['@first-job'] : []),
    `@proof-room-held:${heldAtExit(account, calendar, room.stock)}`,
    ...(boughtAfterExit(account, calendar, room.stock) ? [PROOF_ROOM_DIP_CONTEXT] : []),
    ...(inviteDuringThreeDays(account, calendar) ? [THREE_DAYS_ACTIVE] : [])];
}

/** 초대 날(05-18)에 사흘(이야기 2)이 진행 중인지. 그 판에는 초대가 열리지 않는다(0편 5절) */
function inviteDuringThreeDays(account: Parameters<typeof threeDaysActive>[0], calendar: Calendar): boolean {
  return threeDaysActive(account, calendar, calendar.indexOf(INVITE.date));
}

/** 그 시각에 다니던 직장. 다음 날 발효를 기다리는 이직·퇴사도 그 시각이 지났으면 센다. */
function employerAt(account: Pick<Account, 'employment' | 'retired'>, age: number, time: GameTime) {
  const { history = [], pending } = account.employment ?? {};
  const status = [...history, ...pending ? [pending] : []]
    .filter(item => item.age < age || item.age === age && compareTime(item.at, time) <= 0).at(-1);
  if (account.retired || !status) return account.retired ? undefined : FIRST_EMPLOYER;
  return status.mode === 'employed' ? status.employer : undefined;
}

/**
 * 초대 카드가 뜬(뜨는) 판의 05-18~05-29인지. 그 사이에는 점심 내기를 열지 않고(0편 5절) 소재가 겹치는 생활 카드
 * (`PROOF_ROOM_QUIET_CARDS`)를 뽑지 않는다. 초대를 거절하거나 놓친 판도 같다.
 * 초대 날에 사흘(이야기 2)이 진행 중이라 초대가 열리지 않는 판은 쉬지 않는다(초대 카드의 `THREE_DAYS_ACTIVE`와 같은 판정).
 */
export function proofRoomPausesLunch(
  account: Pick<Account, 'startDay' | 'employment' | 'retired' | 'lifeEventAge'> &
    Partial<Pick<Account, 'recovery' | 'lifeEventDays'>>,
  calendar: Calendar, day: number,
): boolean {
  if (account.lifeEventAge !== 29 || !proofRoomOf(calendar)) return false;
  const invite = calendar.indexOf(INVITE.date);
  if (day < invite || day > calendar.indexOf(LUNCH_PAUSE_UNTIL)) return false;
  if (inviteDuringThreeDays(account, calendar)) return false;
  return employerAt(account, 29, { day: invite, minute: INVITE.minute })?.id === FIRST_EMPLOYER.id;
}
