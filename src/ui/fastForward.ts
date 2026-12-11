// 다음 소식까지 감기 (기획서 7장 "친구 피드백 뒤 결정"). 별도 테스트판의 테스트 도구에서 쓴다.
// 누르면 시계가 빠르게 감기다가 다음 사건 창·생활 카드·20:00 결산 중 먼저 오는 것에서 멈추고 그 창이 뜬다.
// 시계만 빨리 갈 뿐, 주가·애프터·생활비는 평소처럼 그 시각까지 계산된다(game.ts now·tick). 같은 시드면 같은 세상.
// 장 열기 전(07:00~08:00)은 출근하기, 결산 뒤는 잠자기가 맡으므로 이 단추는 08:00부터 20:00 전까지만.

import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { loadAccount, saveAccount, sync } from '../engine/player.ts';
import type { Game } from './game.ts';
import { newsBetween, type NewsEntry } from './news.ts';
import { inChapterBreakingQueue, nextChapterBreakingAt } from './chapterBreaking.ts';
import { nextLifeStoryMinute } from './lifeStoryCards.ts';

/** 어디서 멈추나: 새 소식(사건 창), 생활 카드, 20:00 결산 */
export type FfStop = 'news' | 'card' | 'settle';

/** 감을 수 있는 때: 장이 열린 08:00부터 결산(20:00) 전까지 */
export function canFastForward(t: GameTime): boolean {
  return t.minute >= TIME.preOpen && t.minute < TIME.afterClose;
}

/**
 * 지금(t) 뒤에 처음 오는 멈출 자리. 소식이 결산 뒤에만 있으면 결산에서 멈춘다.
 * 생활 카드는 오늘 뜰지·언제 뜰지가 날짜 시드로 정해져 있어, 계좌를 베껴 결산까지 정산해 보고 안다(진짜 계좌는 그대로)
 */
export function nextStop(g: Game, t: GameTime, queued: readonly NewsEntry[] = []): { at: GameTime; why: FfStop } | null {
  if (!canFastForward(t)) return null;
  const end = { day: t.day, minute: TIME.afterClose };
  let best: { at: GameTime; why: FfStop } = { at: end, why: 'settle' };
  const first = g.life ? nextChapterBreakingAt(g, t.day) : t.minute;
  if (first !== undefined) {
    const candidates = newsBetween(t, end, g.world);
    const waiting = g.life && queued.some(entry => inChapterBreakingQueue(g, entry, t));
    const news = g.life ? candidates.find(entry =>
      inChapterBreakingQueue(g, entry, { day: t.day, minute: entry.item.minute })) : candidates[0];
    const minute = waiting
      ? Math.max(first, Math.floor(t.minute) + 1)
      : Math.max(first, news?.item.minute ?? Infinity);
    if (minute < best.at.minute) best = { at: { day: t.day, minute }, why: 'news' };
  }
  const copy = loadAccount(saveAccount(g.account));
  sync(copy, g.world, end);
  const card = copy.cards
    .filter((c) => c.day === t.day && c.minute > t.minute)
    .sort((a, b) => a.minute - b.minute)[0];
  if (card && card.minute < best.at.minute) best = { at: { day: t.day, minute: card.minute }, why: 'card' };
  const story = nextLifeStoryMinute(g, t);
  if (story !== undefined && story < best.at.minute) best = { at: { day: t.day, minute: story }, why: 'card' };
  return best;
}

/**
 * 감는 데 걸리는 현실 시간 (ms): 게임 1분에 8ms(1초에 두 시간 남짓), 짧아도 0.6초, 길어도 3초(08:00에서 결산까지 다 감아도).
 * 처음과 끝은 천천히 돌아(game.ts ffAt), 멈출 때 시계가 그 시각에 내려앉는 것이 보인다
 */
export const FF_MS_PER_MINUTE = 8;
export const FF_MIN_MS = 600;
export const FF_MAX_MS = 3000;
export function ffDuration(minutes: number): number {
  return Math.min(FF_MAX_MS, Math.max(FF_MIN_MS, minutes * FF_MS_PER_MINUTE));
}
