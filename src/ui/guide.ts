import { WORLD_NOTICE } from '../data/guide.ts';
import type { Game } from './game.ts';

/** 옛 저장의 세계가 바뀌었음을 처음 한 번 알린다. */
export function pendingWorldNotice(game: Game) {
  return game.guide.renewed && !game.guide.seen.includes(WORLD_NOTICE.id) ? WORLD_NOTICE : undefined;
}
