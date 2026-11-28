import { CAREER_ENDING_MEMORIES } from '../data/careerStory.ts';
import { HOUSEHOLD_FINAL } from '../data/lifeStoryBundle.ts';
import { blindDateFactId } from '../engine/blindDateWindows.ts';
import { CAREER_STORY_ID, careerContactChoice, careerOutcome } from '../engine/careerStory.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { blindDateEnding } from './blindDatePresentation.ts';

const cafeMessage = blindDateFactId('closing', 'message');
const cafeVisits = (['together', 'alone', 'walk'] as const).map(result => blindDateFactId('closing-visit', result));
const lateLifeMemories = new Set([
  'family-own-appointment:ask', 'family-own-appointment:note', 'neighbor-meeting:meet', 'neighbor-greeting:greet',
]);

export function lifeStoryEnding(facts: readonly LifeFact[]): string | undefined {
  const recent = facts.slice().reverse().filter(fact => fact.age === 67).sort((a, b) => b.date.localeCompare(a.date));
  for (const fact of recent) {
    if (fact.storyId === 'blind-date' &&
      (fact.id === cafeMessage || fact.kind === 'activity' && cafeVisits.includes(fact.id))) return blindDateEnding([fact]);
    if (fact.storyId === CAREER_STORY_ID && careerContactChoice(fact.id) || lateLifeMemories.has(fact.id)) return fact.text;
  }

  const outcome = careerOutcome(facts.filter(fact => fact.age === 55 && fact.storyId === CAREER_STORY_ID).map(fact => fact.id));
  if (outcome) return CAREER_ENDING_MEMORIES[outcome];
  return recent.find(fact => fact.id === HOUSEHOLD_FINAL)?.text ?? blindDateEnding(facts);
}

const turningPoints = new Set([
  'career.retired', 'career-handover-demonstrate', 'career-handover-share',
  'career-month-end-documented', 'career-coworker-checked', 'career-revise-together', 'career-revise-alone',
  'family-hospital-visit:accompany', 'family-hospital-visit:share', 'neighbor-meeting:meet',
  blindDateFactId('relationship', 'dating'), blindDateFactId('relationship', 'occasional'),
  blindDateFactId('relationship', 'end'), blindDateFactId('closing-visit', 'together'),
]);

function importance(fact: LifeFact): number {
  if (turningPoints.has(fact.id)) return 0;
  if (lateLifeMemories.has(fact.id) || fact.kind === 'activity' ||
    fact.kind === 'result' && !/[-:]missed$/.test(fact.id)) return 1;
  return 2;
}

export function lifeStoryTimeline(facts: readonly LifeFact[]): LifeFact[] {
  const byChapter = new Map<number, LifeFact[]>();
  const chronological = facts.slice().sort((a, b) => a.chapter - b.chapter || a.date.localeCompare(b.date));
  for (const fact of chronological) {
    const entries = byChapter.get(fact.chapter);
    if (entries) entries.push(fact);
    else byChapter.set(fact.chapter, [fact]);
  }
  return [...byChapter.values()].flatMap(entries => {
    const first = entries.reduce((best, fact, index) => importance(fact) < importance(entries[best]!) ? index : best, 0);
    return [...entries.splice(first, 1), ...entries];
  });
}
