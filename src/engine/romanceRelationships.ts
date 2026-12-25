import { REUNION_DATING_FACTS, REUNION_FOLLOW_UP, REUNION_RELATIONSHIP, REUNION_STORY,
  RUNNING_DATING_FACTS, RUNNING_ENDED, RUNNING_FOLLOW_UP, RUNNING_STORY } from '../data/romanceStoryCopy.ts';
import {
  RETURNED_AGAIN, RETURNED_BREAK, RETURNED_JIAN, RETURNED_LET_PARTNER, RETURNED_PARTNER_HAEWON, RETURNED_STORY,
} from '../data/stories/returned.ts';

export function isRomanceFollowUp(step: string) {
  return step === RUNNING_FOLLOW_UP || step === REUNION_FOLLOW_UP;
}

export function isVersionedRomanceChoice(step: string) {
  return step === REUNION_RELATIONSHIP || isRomanceFollowUp(step);
}

export function isRomanceBundle(story: string) {
  return story === RUNNING_STORY || story === REUNION_STORY || story === RETURNED_STORY;
}

export function canStartRelationship(story: string, facts: readonly string[], datingBlindDate = false) {
  // 3편 「돌아온 사람」(life-v3에서만 생기는 기록): 지안과 다시 만났거나, 해원이 떠났다.
  const backWithJian = facts.some(id => id.startsWith(RETURNED_JIAN)) && facts.includes(RETURNED_AGAIN);
  const haewonLeft = facts.includes(RETURNED_PARTNER_HAEWON) &&
    (facts.includes(RETURNED_BREAK) || facts.includes(RETURNED_LET_PARTNER));
  const datingRunner = backWithJian || RUNNING_DATING_FACTS.some(id => facts.includes(id)) && !facts.includes(RUNNING_ENDED);
  const datingReunion = !haewonLeft && REUNION_DATING_FACTS.some(id => facts.includes(id));
  return (story === RUNNING_STORY || !datingRunner) &&
    (story === REUNION_STORY || !datingReunion) &&
    (story === 'blind-date' || !datingBlindDate);
}
