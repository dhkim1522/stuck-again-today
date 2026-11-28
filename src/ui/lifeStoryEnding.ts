import { CAREER_ENDING_MEMORIES } from '../data/careerStory.ts';
import { blindDateFactId } from '../engine/blindDateWindows.ts';
import { CAREER_STORY_ID, careerContactChoice, careerOutcome } from '../engine/careerStory.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { blindDateEnding } from './blindDatePresentation.ts';

const cafeMessage = blindDateFactId('closing', 'message');
const cafeVisits = (['together', 'alone', 'walk'] as const).map(result => blindDateFactId('closing-visit', result));

export function lifeStoryEnding(facts: readonly LifeFact[]): string | undefined {
  const career = facts.filter(fact => fact.storyId === CAREER_STORY_ID);
  const coworkerContact = career.find(fact => fact.age === 67 && careerContactChoice(fact.id));
  const cafe = facts.filter(fact => fact.age === 67 && fact.storyId === 'blind-date' &&
    (fact.id === cafeMessage || (fact.kind === 'activity' && cafeVisits.includes(fact.id))))
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  if (cafe && (!coworkerContact || cafe.date > coworkerContact.date)) return blindDateEnding([cafe]);
  if (coworkerContact) return coworkerContact.text;
  const outcome = careerOutcome(career.filter(fact => fact.age === 55).map(fact => fact.id));
  return outcome ? CAREER_ENDING_MEMORIES[outcome] : blindDateEnding(facts);
}
