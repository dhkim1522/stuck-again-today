import { isCareerChoice, type CareerChoice, type CareerStep } from '../engine/careerStory.ts';
import type { BlindDateChoice } from '../engine/blindDateWindows.ts';
import type { GameTime } from '../engine/clock.ts';
import {
  blindDateCardDetails, blindDateUrgent, chooseBlindDateCard, nextBlindDateMinute, type BlindDateCard,
} from './blindDate.ts';
import { careerCardDetails, careerUrgent, chooseCareerCard, nextCareerMinute } from './careerStory.ts';
import type { Game } from './game.ts';

export type LifeStoryCardId = BlindDateCard | CareerStep;
export type LifeStoryChoice = BlindDateChoice | CareerChoice;

export interface LifeStoryCardDetails {
  id: LifeStoryCardId;
  from: GameTime;
  title: string;
  text: string;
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

export function lifeStoryCardDetails(game: Game, at: GameTime): LifeStoryCardDetails | undefined {
  return careerCardDetails(game, at) ?? blindDateCardDetails(game, at);
}

export function lifeStoryUrgent(game: Game, at: GameTime) {
  return careerUrgent(game, at) || blindDateUrgent(game, at);
}

export function chooseLifeStoryCard(game: Game, id: LifeStoryCardId, choice: LifeStoryChoice) {
  switch (id) {
    case 'career-offer': case 'career-handover': case 'career-contact':
      if (isCareerChoice(choice)) return chooseCareerCard(game, id, choice);
      break;
    default:
      if (!isCareerChoice(choice)) return chooseBlindDateCard(game, id, choice);
  }
}

export function nextLifeStoryMinute(game: Game, at: GameTime) {
  const career = nextCareerMinute(game, at);
  const blindDate = nextBlindDateMinute(game, at);
  if (career === undefined || blindDate === undefined) return career ?? blindDate;
  return Math.min(career, blindDate);
}
