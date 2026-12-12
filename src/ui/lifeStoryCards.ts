import { isCareerChoice, isCareerStep, type CareerChoice, type CareerStep } from '../engine/careerStory.ts';
import { isBlindDateOption, type BlindDateChoice } from '../engine/blindDateWindows.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { isBundleChoice, isBundleStep, type BundleChoice, type BundleStep } from '../engine/lifeStoryBundle.ts';
import {
  blindDateCardDetails, blindDateUrgent, chooseBlindDateCard, nextBlindDateMinute, type BlindDateCard,
} from './blindDate.ts';
import { careerCardDetails, careerUrgent, chooseCareerCard, nextCareerMinute } from './careerStory.ts';
import type { Game } from './game.ts';
import { bundleCardDetails, chooseBundleCard, nextBundleMinute } from './lifeStoryBundle.ts';

export type LifeStoryCardId = BlindDateCard | CareerStep | BundleStep;
export type LifeStoryChoice = BlindDateChoice | CareerChoice | BundleChoice;

export interface LifeStoryCardDetails {
  id: LifeStoryCardId;
  from: GameTime;
  priority?: number;
  title: string;
  text: string;
  details?: readonly { label: string; value: string; emphasis?: boolean }[];
  status?: string;
  art?: string;
  actions: readonly {
    choice: LifeStoryChoice;
    label: string;
    confirmWalk?: boolean;
    cost: number;
    requiredCash: number;
    minutes: number;
  }[];
}

export function lifeStoryWindowKey(card: LifeStoryCardDetails) {
  return `${card.id}:${card.from.day}`;
}

export function lifeStoryDismissedKey(card: LifeStoryCardDetails) {
  return `story-dismissed:${lifeStoryWindowKey(card)}`;
}

export function lifeStoryReadKey(card: LifeStoryCardDetails) {
  return `story-read:${lifeStoryWindowKey(card)}`;
}

export function isLifeStoryDismissed(game: Game, card: LifeStoryCardDetails) {
  return game.seen.includes(lifeStoryDismissedKey(card)) ||
    (game.seen.includes(`story-dismissed:${card.id}`) &&
      !game.life?.facts.some(fact => fact.id === `blind-date-${card.id}-reschedule`));
}

export function lifeStoryCardCandidates(game: Game, at: GameTime): LifeStoryCardDetails[] {
  const career = careerCardDetails(game, at);
  const blindDate = blindDateCardDetails(game, at);
  const cards = bundleCardDetails(game, at);
  if (career) cards.push({ ...career, priority: careerUrgent(game, at) ? 1 : 0 });
  if (blindDate) cards.push({ ...blindDate, priority: blindDateUrgent(game, at) ? 1 : 0 });
  return cards.filter(card => card.actions.length > 0)
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || compareTime(b.from, a.from));
}

export function chooseLifeStoryCard(game: Game, id: LifeStoryCardId, choice: LifeStoryChoice) {
  if (isCareerStep(id)) {
    if (isCareerChoice(choice)) return chooseCareerCard(game, id, choice);
  } else if (isBundleStep(id)) {
    if (isBundleChoice(id, choice)) return chooseBundleCard(game, id, choice);
  } else if (typeof choice === 'boolean' || isBlindDateOption(choice)) {
    return chooseBlindDateCard(game, id, choice);
  }
}

export function nextLifeStoryMinute(game: Game, at: GameTime) {
  const minutes = [nextCareerMinute(game, at), nextBlindDateMinute(game, at), nextBundleMinute(game, at)]
    .filter(minute => minute !== undefined);
  if (minutes.length) return Math.min(...minutes);
}
