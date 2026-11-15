// 저절로 뜨는 것을 언제 띄우나: 생활 카드와 20시 결산. (소식은 news.ts의 newsBetween)
// 본 것은 game.seen에 'card:날짜:카드', 'settle:거래일'로 기억한다.

import type { GameTime } from '../engine/clock.ts';
import type { CardShown, DayRecord } from '../engine/player.ts';
import type { Game } from './game.ts';

/** 아직 보여 주지 않은 생활 카드 (오늘 뜬 것만. 고르는 카드는 오늘 안에 고를 때까지, 지난 날의 것은 엔진이 다음 날 아침 저절로 정한다) */
export function nextCard(game: Game, t: GameTime): CardShown | undefined {
  return game.account.cards.find((c) => c.day === t.day && c.minute <= t.minute && (c.pending || !game.seen.includes(`card:${c.key}`)));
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
