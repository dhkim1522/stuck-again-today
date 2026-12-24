// 자동 팝업의 표시 순서와 생활 카드·결산 후보 조회.
// 본 것은 game.seen에 'card:날짜:카드', 'settle:거래일'로 기억한다.

import { LIFE_CARDS } from '../data/lifeCards.ts';
import { isEmployed } from '../engine/employment.ts';
import { TIME } from '../data/time.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { isFirstWeekCard, nextFirstWeekCard, type CardShown, type DayRecord } from '../engine/player.ts';
import type { Game } from './game.ts';

type ScheduledPopup = 'settlement' | 'story' | 'news' | 'life';

interface ChapterPopupState {
  paused: boolean;
  ordering: boolean;
  urgentStory: boolean;
  /** 첫날 저녁 약속처럼 첫날 안내로 정해 둔 카드가 지금 열 차례다. 같은 때 온 속보보다 먼저 연다. */
  firstDayCard?: boolean;
}

/** 호출부는 후보를 실제로 열 수 있을 때까지 순서대로 시도한다. */
export function scheduledPopupOrder(chapter?: ChapterPopupState): readonly ScheduledPopup[] {
  if (!chapter) return ['story', 'life', 'news', 'settlement'];
  if (chapter.paused) return [];
  if (!chapter.ordering) return chapter.firstDayCard ? ['settlement', 'story', 'life', 'news'] : ['settlement', 'story', 'news', 'life'];
  // 주문 중 첫 속보 시도가 현재 시각 검사를 통과하지 못하면 기존처럼 한 번 더 확인한다.
  return chapter.urgentStory ? ['story', 'news', 'story', 'news'] : ['news', 'story', 'news'];
}

function lifeCardsToday(game: Game, at: GameTime) {
  const employed = isEmployed(game.account);
  return game.account.cards.filter(card => card.day === at.day && card.minute <= at.minute && !card.missed &&
    !isFirstWeekCard(game.account, card) && (employed || !LIFE_CARDS.find(item => item.id === card.card)?.employedOnly));
}

export function lifeCardKey(card: CardShown) {
  return `card:${card.key}`;
}

export function lifeAlertKey(card: CardShown) {
  return `life-alerted:${lifeCardKey(card)}`;
}

/** 자동 표시 여부와 별개로 지금 선택할 수 있는 카드. 첫 주 카드는 엔진이 고른 한 장부터 보여 준다. */
export function availableLifeCards(game: Game, at: GameTime): CardShown[] {
  if (game.life && compareTime(at, game.life.deadline) >= 0) return [];
  const first = nextFirstWeekCard(game.account, at);
  const today = lifeCardsToday(game, at).filter(card => card.pending);
  return first ? [first, ...today] : today;
}

/** 밀린 첫 주 이야기나 오늘의 생활 카드. 2.0에서 한 번 표시한 카드는 일정에 남는다. */
export function nextCard(game: Game, t: GameTime, deferSeen = false): CardShown | undefined {
  const { account, seen } = game;
  const isUnseen = (card: CardShown) => !seen.includes(lifeCardKey(card));
  const first = nextFirstWeekCard(account, t);
  if (first && (!deferSeen || isUnseen(first))) return first;
  return lifeCardsToday(game, t).find(card => (!deferSeen && card.pending) || isUnseen(card));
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
