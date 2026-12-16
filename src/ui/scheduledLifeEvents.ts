import type { GameTime } from '../engine/clock.ts';
import { cardText, type CardShown } from '../engine/player.ts';
import type { Game } from './game.ts';
import { isLifeStoryDismissed, lifeStoryCardCandidates, lifeStoryWindowKey, type LifeStoryCardDetails } from './lifeStoryCards.ts';
import { stockOf } from './market.ts';
import { availableLifeCards, lifeCardKey } from './popups.ts';

export type ScheduledLifeEvent =
  | { kind: 'card'; key: string; title: string; card: CardShown }
  | { kind: 'story'; key: string; title: string; card: LifeStoryCardDetails };

export function lifeStoryEventKey(card: LifeStoryCardDetails) {
  return `story:${lifeStoryWindowKey(card)}`;
}

export function scheduledLifeEvents(game: Game, at: GameTime): ScheduledLifeEvent[] {
  return [
    ...lifeStoryCardCandidates(game, at)
      .filter(card => !card.notice || !isLifeStoryDismissed(game, card)).map(card => ({ kind: 'story' as const, key: lifeStoryEventKey(card), title: card.title, card })),
    ...availableLifeCards(game, at).map(card => ({
      kind: 'card' as const, key: lifeCardKey(card), title: cardText(card, id => stockOf(id).name).title, card,
    })),
  ];
}
