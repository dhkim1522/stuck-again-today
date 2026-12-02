import { REUNION_DATING_FACTS, REUNION_FOLLOW_UP, REUNION_RELATIONSHIP, REUNION_STORY,
  RUNNING_DATING_FACTS, RUNNING_ENDED, RUNNING_FOLLOW_UP, RUNNING_STORY } from '../data/romanceStoryCopy.ts';

export function isRomanceFollowUp(step: string) {
  return step === RUNNING_FOLLOW_UP || step === REUNION_FOLLOW_UP;
}

export function isVersionedRomanceChoice(step: string) {
  return step === REUNION_RELATIONSHIP || isRomanceFollowUp(step);
}

export function isRomanceBundle(story: string) {
  return story === RUNNING_STORY || story === REUNION_STORY;
}

export function canStartRelationship(story: string, facts: readonly string[], datingBlindDate = false) {
  const datingRunner = RUNNING_DATING_FACTS.some(id => facts.includes(id)) && !facts.includes(RUNNING_ENDED);
  return (story === RUNNING_STORY || !datingRunner) &&
    (story === REUNION_STORY || !REUNION_DATING_FACTS.some(id => facts.includes(id))) &&
    (story === 'blind-date' || !datingBlindDate);
}
