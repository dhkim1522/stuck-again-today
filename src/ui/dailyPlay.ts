import { compareTime } from '../engine/clock.ts';
import { followedStock, nextDailyStop } from '../engine/dailyStop.ts';
import { bundleFactIds } from '../engine/lifeStoryBundle.ts';
import { sync } from '../engine/player.ts';
import { now, touch, type Game } from './game.ts';

export function applyDailyStop(game: Game, expectedDay: number) {
  const real = Date.now();
  const from = now(game, real);
  const life = game.life;
  if (!life || from.day !== expectedDay || compareTime(from, game.account.at) < 0) return;
  sync(game.account, game.world, from);
  const stop = nextDailyStop(game.account, game.world, from, life.deadline, bundleFactIds(life.facts));
  if (!stop) return;
  sync(game.account, game.world, stop.at);
  game.clock = { ...game.clock, real, game: stop.at };
  // Ties retain all directly relevant headlines in market order after an arriving story.
  const articles = stop.kind !== 'settlement' && stop.at.minute > from.minute
    ? game.world.day(from.day).news.filter(item => item.date === game.world.calendar.dateOf(from.day) &&
      item.minute === stop.at.minute && followedStock(game.account, item.stock)).map(item => item.id)
    : [];
  game.dailyArrival = articles.length ? { ...stop, articles } : stop;
  touch(game, stop.at);
  return { ok: true as const, stop, from, watch: [...game.account.watch] };
}
