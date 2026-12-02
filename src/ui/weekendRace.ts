import type { RaceChoice } from '../data/weekendRace.ts';
import type { GameTime } from '../engine/clock.ts';
import { bundleFactIds } from '../engine/lifeStoryBundle.ts';
import { portfolio, sync } from '../engine/player.ts';
import { raceWeekendWindow, settleWeekendRace } from '../engine/weekendRace.ts';
import { now, type Game } from './game.ts';

function weekendWindow(game: Game, at: GameTime) {
  const life = game.life;
  return life && raceWeekendWindow(game.account, game.world, at, life.deadline, bundleFactIds(life.facts));
}

export function canRaceWeekend(game: Game, at: GameTime): boolean {
  return !!weekendWindow(game, at);
}

export function applyRaceWeekend(game: Game, expectedDay: number, choice: RaceChoice) {
  const from = now(game);
  if (from.day !== expectedDay) return;
  sync(game.account, game.world, from);
  const window = weekendWindow(game, from);
  if (!window) return;
  const fromTotal = portfolio(game.account, game.world, from).total;
  const race = settleWeekendRace(game.account, game.world, from, choice);
  if (!race) return;
  game.weekendVisit = { from, fromTotal, weekendPlace: 'racecourse', race };
  game.clock = { ...game.clock, game: window.to, real: Date.now() };
  sync(game.account, game.world, window.to);
  return { ok: true, race, from, declined: window.declined };
}

export async function chooseRaceWeekend(game: Game, expectedDay: number, choice: RaceChoice) {
  return game.commands?.race(expectedDay, choice);
}
