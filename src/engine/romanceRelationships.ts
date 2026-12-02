import { REUNION_DATING, REUNION_STORY, RUNNING_DATING, RUNNING_ENDED, RUNNING_STORY } from '../data/romanceStoryCopy.ts';

export function isRomanceBundle(story: string) {
  return story === RUNNING_STORY || story === REUNION_STORY;
}

export function canStartRelationship(story: string, facts: readonly string[], datingBlindDate = false) {
  const datingRunner = facts.includes(RUNNING_DATING) && !facts.includes(RUNNING_ENDED);
  return (story === RUNNING_STORY || !datingRunner) &&
    (story === REUNION_STORY || !facts.includes(REUNION_DATING)) &&
    (story === 'blind-date' || !datingBlindDate);
}
