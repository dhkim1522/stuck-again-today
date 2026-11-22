// 자동 팝업의 표시 순서와 생활 카드·결산 후보 조회.
// 본 것은 game.seen에 'card:날짜:카드', 'settle:거래일'로 기억한다.

import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { isFirstWeekCard, nextFirstWeekCard, type CardShown, type DayRecord } from '../engine/player.ts';
import type { Game } from './game.ts';

type ScheduledPopup = 'settlement' | 'story' | 'news' | 'life';

interface ChapterPopupState {
  paused: boolean;
  ordering: boolean;
  urgentStory: boolean;
}

/** 호출부는 후보를 실제로 열 수 있을 때까지 순서대로 시도한다. */
export function scheduledPopupOrder(chapter?: ChapterPopupState): readonly ScheduledPopup[] {
  if (!chapter) return ['story', 'life', 'news', 'settlement'];
  if (chapter.paused) return [];
  if (!chapter.ordering) return ['settlement', 'story', 'news', 'life'];
  // 주문 중 첫 속보 시도가 현재 시각 검사를 통과하지 못하면 기존처럼 한 번 더 확인한다.
  return chapter.urgentStory ? ['story', 'news', 'story', 'news'] : ['news', 'story', 'news'];
}

/** 밀린 첫 주 이야기나 오늘의 아직 보지 못한 생활 카드. */
export function nextCard(game: Game, t: GameTime): CardShown | undefined {
  const { account, seen } = game;
  return nextFirstWeekCard(account, t) ?? account.cards.find((c) =>
    c.day === t.day && c.minute <= t.minute && !isFirstWeekCard(account, c) && (c.pending || !seen.includes(`card:${c.key}`)),
  );
}

/** 오늘 결산이 나왔는데 아직 보지 않았나 */
export function unseenSettle(game: Game, t: GameTime): DayRecord | undefined {
  const rec = game.account.days.find((d) => d.day === t.day);
  return rec && !game.seen.includes(`settle:${rec.day}`) ? rec : undefined;
}

/** 날짜를 넘긴 선택으로 생긴 지난 결산은 시각과 무관하게 먼저 제시할 수 있다. */
export function dueSettlement(game: Game, t: GameTime, crossed?: DayRecord): DayRecord | undefined {
  const record = crossed ?? unseenSettle(game, t);
  return record && (record.day < t.day || t.minute >= TIME.afterClose) ? record : undefined;
}

/** 오늘 결산을 봤나 (잠자기 버튼은 그 뒤에) */
export function settleSeen(game: Game, t: GameTime): boolean {
  return game.seen.includes(`settle:${t.day}`);
}
