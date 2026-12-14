import { canTakeDesignatedDrive, completeDesignatedDrive } from '../engine/designatedDriver.ts';
import type { GameTime } from '../engine/clock.ts';
import { sync } from '../engine/player.ts';
import { now, touch, type Game } from './game.ts';
import { settleSeen } from './popups.ts';

export function canDriveTonight(game: Game, at: GameTime): boolean {
  return !!game.life && !game.activeSideJob && game.pendingShopDay === undefined && !game.designatedDrive && !game.confirmingDesignatedDrive &&
    settleSeen(game, at) && canTakeDesignatedDrive(game.account, at, game.life.deadline);
}

export function applyDesignatedDrive(game: Game, expectedDay: number) {
  const from = now(game);
  if (from.day !== expectedDay || !game.life || !canDriveTonight(game, from)) return;
  sync(game.account, game.world, from);
  const receipt = completeDesignatedDrive(game.account, from, game.life.deadline);
  if (!receipt) return;
  game.designatedDrive = from;
  game.clock = { ...game.clock, game: receipt.to, real: Date.now() };
  sync(game.account, game.world, receipt.to);
  touch(game, receipt.to);
  return { ok: true as const, receipt };
}
