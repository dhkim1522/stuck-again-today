// 첫날 따라 하기 (사용자 결정 2026-11-16, 기획서 7장 "처음 시작"). 글과 단계는 src/data/guide.ts의 FIRST_DAY.
// 시안: docs/pixel/onboard.src.html (#work ~ #sleep). 화면은 FirstDayCoach.tsx.
//
// 단계는 저장해 둔 "지금 몇째"가 아니라 그때그때 화면 상태로 고른다: 폰을 닫으면 폰 열기로, 종목 화면에서 뒤로 가면 종목 고르기로,
// 주문 화면을 닫으면 매수로 돌아간다. 저장하는 것은 지나간 단계(누를 곳이 없는 단계와 결산)와 끝난 날뿐(game.ts GuideState.firstDay).

import { FIRST_DAY, type FirstDayStep } from '../data/guide.ts';
import { SEEDED_LIFE_MARKET_SEED } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { save, type Game } from './game.ts';
import type { NewsEntry } from './news.ts';

export type StepId = 'work' | 'phone' | 'discover' | 'pick' | 'buy' | 'qty' | 'confirm' | 'wait' | 'clock' | 'close' | 'speed' | 'settle' | 'closeSleep' | 'sleep';

/** 입장 날짜별로 실제 시장에서 찾아 열 소식. 기존 저장은 처음에 본 소문으로 이어 간다. */
const START_RUMORS: Record<string, { stock: string; template: string } | undefined> = {
  '2026-01-02': { stock: 'black-gold', template: 'earnings' },
  '2026-01-12': { stock: 'mirae-chips', template: 'memory-supply' },
};

/** 첫 출근 때 보는 속보는 평소 뉴스와 같은 소식이다. */
export function firstDayRumor(g: Game): NewsEntry | undefined {
  const day = g.account.startDay;
  const date = g.world.calendar.dateOf(day);
  const rumor = START_RUMORS[date];
  if (!rumor) return;
  const seeded = SEEDED_LIFE_MARKET_SEED.test(g.world.seed);
  const item = g.world.day(day).news.find(e => e.stage === 'rumor' && (seeded
    ? e.stock && e.id === `${date}-fixed-${e.template}:rumor`
    : e.stock === rumor.stock && e.template === rumor.template));
  return item && { item, day };
}

/** 설명 단계는 다음 버튼으로 넘어간다. */
const EXPLANATION_STEPS: StepId[] = ['wait', 'clock', 'speed'];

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
  /** 열린 종목의 주식을 보유하고 있다 */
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
  // 결산이 뜨면 다른 안내보다 먼저 보여 준다
  if (s.settle) return 'settle';
  if (s.view === 'qty0' || s.view === 'qty' || s.view === 'other') return null;
  // 결산 뒤에는 잠자기로 이어진다. 배속을 못 봤다면 따라 하기 뒤 일반 안내가 맡는다.
  if (done.includes('settle')) {
    if (s.canSleep) return 'sleep';
    if (s.open) return 'closeSleep';
    return null;
  }
  for (const id of EXPLANATION_STEPS) {
    if (done.includes(id)) continue;
    if (id === 'wait' && !(s.open && s.view === 'stock' && s.hold)) continue;
    // 배속 단추는 폰을 닫아야 보인다: 폰이 열려 있으면 말없이 기다리지 않고 닫기를 안내한다
    if (id === 'speed' && !s.speed) {
      if (s.open) return 'close';
      continue;
    }
    return id;
  }
  return null;
}

/** 산 뒤 기다리기는 보유한 종목에서만: 폰을 닫거나 목록·미보유 종목으로 가면 건너뛴다 */
export function skipWaitIfGone(g: Game, s: Screen): void {
  const f = g.guide.firstDay;
  if (!f || !g.account.everBought || f.done.includes('wait')) return;
  if (!s.open || s.view === 'list' || (s.view === 'stock' && !s.hold)) passStep(g, 'wait');
}

export function stepOf(id: StepId): FirstDayStep {
  return FIRST_DAY.find((s) => s.id === id)!;
}
