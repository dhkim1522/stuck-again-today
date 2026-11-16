// 첫날 따라 하기 (사용자 결정 2026-11-16, 기획서 7장 "처음 시작"). 글과 단계는 src/data/guide.ts의 FIRST_DAY.
// 시안: docs/pixel/onboard.src.html (#work ~ #sleep). 화면은 FirstDayCoach.tsx.
//
// 단계는 저장해 둔 "지금 몇째"가 아니라 그때그때 화면 상태로 고른다: 폰을 닫으면 폰 열기로, 종목 화면에서 뒤로 가면 종목 고르기로,
// 주문 화면을 닫으면 매수로 돌아간다. 저장하는 것은 지나간 단계(누를 곳이 없는 단계와 결산)와 끝난 날뿐(game.ts GuideState.firstDay).

import { FIRST_DAY, type FirstDayStep } from '../data/guide.ts';
import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { GUIDE_COVERS, save, type Game } from './game.ts';

export type StepId = 'work' | 'phone' | 'discover' | 'pick' | 'buy' | 'qty' | 'confirm' | 'wait' | 'clock' | 'close' | 'speed' | 'settle' | 'closeSleep' | 'sleep';

/** 누를 곳이 없는 단계: 아무 데나 누르거나 8초 뒤 넘어간다 (차례대로) */
const TAPS: StepId[] = ['wait', 'clock', 'speed'];

/** 따라 하기가 고르는 데 쓰는 지금 화면 */
export interface Screen {
  /** 위에 다른 것이 떠 있다(사건 창·생활 카드·갈림길·알림 묻기·수첩·설정·친구·돌아옴 요약·잠드는 연출 등): 숨었다가 닫히면 다시 */
  blocked: boolean;
  /** 출근하기 단추가 보인다 */
  canWork: boolean;
  /** 잠자기 단추가 보인다 */
  canSleep: boolean;
  /** 결산 창이 떠 있다 */
  settle: boolean;
  /** 폰이 열려 있다 */
  open: boolean;
  tab: string;
  /** 폰 안: 목록 / 종목 화면 / 매수 주문(수량 0) / 매수 주문(1주 이상) / 그 밖(매도 주문, 체결 화면) */
  view: 'list' | 'stock' | 'qty0' | 'qty' | 'other';
  /** 종목 화면에 내 보유 카드가 있다 */
  hold: boolean;
  /** 위쪽 배속 단추가 보인다 */
  speed: boolean;
}

export function firstDayOn(g: Game): boolean {
  const f = g.guide.firstDay;
  return !!f && f.end == null;
}

/** 이 단계를 지나갔다 (누를 곳이 없는 단계와 결산만 남긴다) */
export function passStep(g: Game, id: StepId): void {
  const f = g.guide.firstDay;
  if (!f || f.done.includes(id)) return;
  f.done.push(id);
  // 배속 단계의 말은 ▶▶|도 말하므로 ▶▶| 안내는 본 것으로
  for (const x of GUIDE_COVERS[id] ?? []) if (!g.guide.seen.includes(x)) g.guide.seen.push(x);
  save(g);
}

/** 따라 하기를 끝낸다 (잠자기, 건너뛰기). 끝난 날의 다음 날 아침에 수첩·친구·설정 아이콘 안내 (guide.ts) */
export function endFirstDay(g: Game, day: number): void {
  const f = g.guide.firstDay;
  if (!f || f.end != null) return;
  f.end = day;
  save(g);
}

/** 지금 띄울 단계. 없으면 null */
export function stepNow(g: Game, t: GameTime, s: Screen): StepId | null {
  if (!firstDayOn(g) || s.blocked) return null;
  const done = g.guide.firstDay!.done;
  const bought = g.account.everBought;
  if (!bought) {
    if (s.canWork) return 'work';
    // 장이 열려 있을 때만 (08:00~20:00). 매수 전에 날이 지나면 다음 날 장이 열린 뒤 폰부터 다시
    if (t.minute < TIME.preOpen || t.minute >= TIME.afterClose) return null;
    if (!s.open) return 'phone';
    if (s.view === 'qty0') return 'qty';
    if (s.view === 'qty') return 'confirm';
    if (s.view === 'stock') return 'buy';
    if (s.view === 'other') return null;
    return s.tab === 'discover' ? 'pick' : 'discover';
  }
  // 산 뒤: 결산 → (누를 곳이 없는 단계) → 잠자기
  if (s.settle) return 'settle';
  if (s.view === 'qty0' || s.view === 'qty' || s.view === 'other') return null;
  const settled = done.includes('settle');
  for (const id of TAPS) {
    if (done.includes(id)) continue;
    // 결산을 본 뒤에는 "기다리면 돼요"·"저녁 8시면 결산"은 지난 말이라 건너뛴다
    if (settled && id !== 'speed') continue;
    if (id === 'wait' && !(s.open && s.view === 'stock' && s.hold)) continue;
    // 배속 단추는 폰을 닫아야 보인다: 폰이 열려 있으면 말없이 기다리지 않고 닫기를 안내한다
    if (id === 'speed' && !s.speed) {
      if (s.open) return 'close';
      continue;
    }
    return id;
  }
  if (settled && s.canSleep) return 'sleep';
  // 결산을 닫았는데 폰이 열려 있으면 잠자기 단추가 안 보인다
  if (settled && s.open) return 'closeSleep';
  return null;
}

/** 산 뒤 기다리기는 종목 화면에서만: 다른 데로 갔으면 건너뛴 것으로 (폰을 닫거나 목록으로) */
export function skipWaitIfGone(g: Game, s: Screen): void {
  const f = g.guide.firstDay;
  if (!f || !g.account.everBought || f.done.includes('wait')) return;
  if (!s.open || s.view === 'list') passStep(g, 'wait');
}

export function stepOf(id: StepId): FirstDayStep {
  return FIRST_DAY.find((s) => s.id === id)!;
}

export const isTap = (id: StepId): boolean => TAPS.includes(id);
