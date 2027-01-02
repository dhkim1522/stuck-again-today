// 새 판(life-v3)의 생활 카드 기록. 한 나이 안의 순서와 나이를 넘는 기록을 함께 담는다.
// 계좌의 카드 목록(a.cards)은 결산 때 200거래일보다 오래된 것을 덜어 내므로 따로 둔다.
// 기존 판(life-v1·life-v2)의 계좌에는 이 기록이 생기지 않는다.
import type { Calendar } from '../calendar.ts';
import type { GameTime } from '../clock.ts';
import { isNewStoryMarket } from '../storyConditions.ts';
import type { Account, CardShown } from './state.ts';

export interface LifeCardSeen {
  card: string;
  /** 뜬 거래일 */
  day: number;
  /** 직접 고른 선택지. 놓쳐 저절로 정해진 것은 적지 않는다 */
  choice?: 0 | 1;
  /** 직접 고른 거래일 */
  chosen?: number;
}

export interface LifeCardLog {
  /** 앞선 나이까지 본 카드(놓친 카드 포함). 평생 한 번(once:'life')을 가린다 */
  seen: string[];
  /** 앞선 나이까지 직접 고른 「카드:선택 번호」. 다음 나이의 뒤 카드(span:'later')를 연다 */
  picked: string[];
  /** 차 갈림길에서 「산다」를 고른 나이. 나이를 넘길 때 정한다(car:'before') */
  carAge?: number;
  /** 지금 사귀는 중(datingNow)이면 true, 아니면 없다. 입력마다 클라이언트와 서버가 같은 자리에서 갱신한다 */
  partner?: true;
  /** 이 나이에 사귀던 사이가 끝난 때(계좌의 시각). 큰 사건 뒤의 조용한 날(quietDays.ts)이 읽는다. 다시 만나면 지운다 */
  partnerEnded?: GameTime;
  /**
   * 이 나이의 다 카드가 열리는(열릴 수 있는) 때(lifeStoryBundle.ts `bridgeCardTimes`). 점심 내기와 생활 카드 시각이 읽는다.
   * 입력마다 클라이언트와 서버가 같은 자리에서 갱신한다. 없으면 적지 않는다
   */
  bridge?: GameTime[];
  /** 이 나이에 뜬 카드 */
  here: LifeCardSeen[];
}

/** 새 판이면 기록을 돌려주고, 없으면 만든다. 기존 판이면 없다 */
export function lifeCardLog(a: Account, calendar: Calendar): LifeCardLog | undefined {
  if (!isNewStoryMarket(calendar)) return undefined;
  return a.lifeCardLog ??= { seen: [], picked: [], here: [] };
}

export function noteCardShown(a: Account, calendar: Calendar, shown: CardShown): void {
  lifeCardLog(a, calendar)?.here.push({ card: shown.card, day: shown.day });
}

export function noteCardChosen(a: Account, shown: CardShown, choice: 0 | 1, day: number): void {
  const here = a.lifeCardLog?.here ?? [];
  let entry: LifeCardSeen | undefined;
  for (const e of here) if (e.card === shown.card && e.day === shown.day) entry = e;
  if (!entry) return;
  entry.choice = choice;
  entry.chosen = day;
}

/**
 * 지금 사귀는 중인지 적는다. 새 판이 아니면 아무것도 하지 않는다.
 * 사귀는 중일 때만 값을 남긴다(없으면 아님). 연애 이야기가 없는 판의 계좌는 연결 전과 같은 모양을 지킨다.
 */
export function notePartner(a: Account, calendar: Calendar, dating: boolean): void {
  if (!dating) {
    const log = a.lifeCardLog;
    if (log?.partner) {
      delete log.partner;
      log.partnerEnded = { day: a.at.day, minute: a.at.minute };
    }
    return;
  }
  const log = lifeCardLog(a, calendar);
  if (log) {
    log.partner = true;
    delete log.partnerEnded;
  }
}

/** 적어 두는 다 카드 때의 수. 한 나이의 다 카드는 열 장을 넘지 않는다 */
const MAX_BRIDGE_TIMES = 40;

/**
 * 다 카드가 열리는 때를 적는다. 새 판이 아니면 아무것도 하지 않는다.
 * 오늘까지의 기록은 지우지 않고 오늘부터의 때만 새로 더한다. 카드를 고른 뒤에 계획에서 빠져도 그날 쉰 점심 내기와
 * 생활 카드 시각이 다시 바뀌지 않는다. 때가 없으면 값을 남기지 않는다(다 카드가 없는 판은 연결 전과 같은 모양).
 */
export function noteBridgeTimes(a: Account, calendar: Calendar, times: readonly GameTime[]): void {
  if (!isNewStoryMarket(calendar)) return;
  const today = a.at.day;
  const kept = (a.lifeCardLog?.bridge ?? []).filter(time => time.day <= today);
  const next = [...kept];
  for (const time of times) {
    if (time.day >= today && !next.some(item => item.day === time.day && item.minute === time.minute)) next.push(time);
  }
  next.sort((x, y) => x.day - y.day || x.minute - y.minute);
  if (!next.length) {
    if (a.lifeCardLog?.bridge) delete a.lifeCardLog.bridge;
    return;
  }
  lifeCardLog(a, calendar)!.bridge = next.slice(-MAX_BRIDGE_TIMES).map(time => ({ day: time.day, minute: time.minute }));
}

/** 그날 다 카드가 열리는(열릴 수 있는) 시각들 */
export function bridgeMinutesOn(a: Pick<Account, 'lifeCardLog'>, day: number): number[] {
  return (a.lifeCardLog?.bridge ?? []).filter(time => time.day === day).map(time => time.minute);
}

export function boughtCar(a: Pick<Account, 'forks'>): boolean {
  return !!a.forks?.some(f => f.id === 'buy-car' && !f.pending && f.choice === 'yes');
}

/**
 * 다음 나이로 넘길 때 부른다. 이번 나이에 본 카드와 직접 고른 선택을 앞선 나이의 기록에 더한다.
 * 클라이언트(enterNextAge)와 서버(freshLife)가 각자 앞 나이의 계좌로 계산한다.
 * dating: 넘기는 때의 이야기 기록으로 계산한 datingNow
 */
export function carryLifeCardLog(from: Account, to: Account, calendar: Calendar, dating: boolean): void {
  if (!isNewStoryMarket(calendar)) return;
  if (from.lifeCards35) to.lifeCards35 = true;
  const log = from.lifeCardLog;
  const seen = [...log?.seen ?? []];
  const picked = [...log?.picked ?? []];
  for (const e of log?.here ?? []) {
    if (!seen.includes(e.card)) seen.push(e.card);
    const pick = e.choice === undefined ? undefined : `${e.card}:${e.choice}`;
    if (pick && !picked.includes(pick)) picked.push(pick);
  }
  const carAge = log?.carAge ?? (boughtCar(from) ? from.lifeEventAge : undefined);
  to.lifeCardLog = { seen, picked, ...(carAge !== undefined && { carAge }), ...(dating && { partner: true }), here: [] };
}

// 실제 시계로 흐르는 판의 분은 소수다(예: 1080.344). 저장 검사가 정수만 받으면 그 자리에서 기록을 저장하지 못한다
function validTime(v: unknown): boolean {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const t = v as Record<string, unknown>;
  return Object.keys(t).length === 2 && Number.isInteger(t.day) && (t.day as number) >= 0 &&
    Number.isFinite(t.minute) && (t.minute as number) >= 0 && (t.minute as number) < 24 * 60 * 2;
}

/** 저장 검증 (chapterProgress.ts validAccount) */
export function validLifeCardLog(v: unknown): v is LifeCardLog {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const log = v as Record<string, unknown>;
  const names = (x: unknown) => Array.isArray(x) && x.every(s => typeof s === 'string' && s.length > 0 && s.length <= 120);
  const day = (x: unknown) => Number.isInteger(x) && (x as number) >= 0;
  return names(log.seen) && names(log.picked) &&
    (log.carAge === undefined || day(log.carAge)) &&
    (log.partner === undefined || log.partner === true) &&
    (log.partnerEnded === undefined || validTime(log.partnerEnded)) &&
    (log.bridge === undefined || Array.isArray(log.bridge) && log.bridge.length > 0 && log.bridge.length <= MAX_BRIDGE_TIMES &&
      log.bridge.every(validTime)) &&
    Array.isArray(log.here) && log.here.length <= 400 && log.here.every(e => {
      if (!e || typeof e !== 'object') return false;
      const x = e as Record<string, unknown>;
      return typeof x.card === 'string' && x.card.length > 0 && x.card.length <= 120 && day(x.day) &&
        (x.choice === undefined || x.choice === 0 || x.choice === 1) && (x.chosen === undefined || day(x.chosen));
    });
}
