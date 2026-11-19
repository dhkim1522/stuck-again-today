// 저절로 뜨는 것을 언제 띄우나: 생활 카드와 20시 결산. (소식은 news.ts의 newsBetween)
// 본 것은 game.seen에 'card:날짜:카드', 'settle:거래일'로 기억한다.

import type { GameTime } from '../engine/clock.ts';
import { isFirstWeekCard, nextFirstWeekCard, type CardShown, type DayRecord } from '../engine/player.ts';
import type { Game } from './game.ts';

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

/** 오늘 결산을 봤나 (잠자기 버튼은 그 뒤에) */
export function settleSeen(game: Game, t: GameTime): boolean {
  return game.seen.includes(`settle:${t.day}`);
}
