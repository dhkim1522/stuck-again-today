import { CAREER_ENDING_MEMORIES } from '../data/careerStory.ts';
import { SHAREHOLDER_ATTENDED, SHAREHOLDER_COMPARED, SHAREHOLDER_READ, SHAREHOLDER_STORY } from '../data/shareholderStory.ts';
import { shareholderStoryCopy } from '../data/shareholderStoryCopy.ts';
import { NEW_LIFE_ENDING_COPY } from '../data/newLifeStoryCopy.ts';
import { ROMANCE_ENDING_COPY } from '../data/romanceStoryCopy.ts';
import { blindDateClosingMissedCopy, blindDateFactId, blindDateRelationship } from '../engine/blindDateWindows.ts';
import { CAREER_STORY_ID, careerContactChoice, careerOutcome } from '../engine/careerStory.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { blindDateEnding } from './blindDatePresentation.ts';

const cafeMessage = blindDateFactId('closing', 'message');
const cafePlans = ['together', 'alone', 'walk'] as const;
const cafeBookings = cafePlans.map(result => blindDateFactId('closing', result));
const cafeVisits = cafePlans.map(result => blindDateFactId('closing-visit', result));
const cafeVisitMissed = blindDateFactId('closing-visit', 'missed');
const cafeVisitDeclined = blindDateFactId('closing-visit', 'no');
const cafeNoticeMissed = blindDateFactId('closing', 'missed');
const firstMeetingId = blindDateFactId('weekend', 'yes');
export const ordinaryEndingMemory = '오늘은 천천히 하루를 시작해도 된다.';
const lateLifeMemories = new Set([
  'family-own-appointment:ask', 'family-own-appointment:note', 'neighbor-meeting:meet', 'neighbor-greeting:greet',
]);

export function lifeStoryEnding(facts: readonly LifeFact[]): string | undefined {
  const recent = facts.slice().reverse().filter(fact => fact.age === 67).sort((a, b) => b.date.localeCompare(a.date));
  const romanceMemories = recent.slice().reverse().flatMap(fact => {
    const id = fact.id as keyof typeof ROMANCE_ENDING_COPY;
    return fact.kind === 'activity' && Object.hasOwn(ROMANCE_ENDING_COPY, id) ? [ROMANCE_ENDING_COPY[id]] : [];
  });
  if (romanceMemories.length) return romanceMemories.join(' ');
  const cafeFacts = recent.filter(fact => fact.storyId === 'blind-date');
  const visit = cafeFacts.find(fact => fact.kind === 'activity' && cafeVisits.includes(fact.id));
  if (visit) return blindDateEnding([visit]);

  const firstMeeting = facts.find(fact => fact.age === 29 && fact.storyId === 'blind-date' &&
    fact.kind === 'activity' && fact.id === firstMeetingId);
  if (firstMeeting) {
    const missedVisit = cafeFacts.find(fact => (fact.kind === 'result' && fact.id === cafeVisitMissed ||
      fact.kind === 'choice' && fact.id === cafeVisitDeclined) &&
      cafeFacts.some(booking => booking.kind === 'choice' && cafeBookings.includes(booking.id) &&
        firstMeeting.date <= booking.date && booking.date <= fact.date));
    if (missedVisit?.id === cafeVisitMissed) {
      return '문 닫기 전 가기로 했던 카페에 끝내 가지 못했다. 처음 마주 앉았던 날이 떠오른다.';
    }
    if (missedVisit?.id === cafeVisitDeclined) {
      return '문 닫기 전 가기로 했던 카페에는 가지 않기로 했다. 처음 마주 앉았던 날이 떠오른다.';
    }
    if (cafeFacts.some(fact => fact.kind === 'result' && fact.id === cafeNoticeMissed && firstMeeting.date <= fact.date)) {
      return blindDateClosingMissedCopy(blindDateRelationship(facts.map(fact => fact.id)));
    }
  }

  const message = cafeFacts.find(fact => fact.id === cafeMessage);
  if (message) return blindDateEnding([message]);
  const contact = recent.find(fact => fact.storyId === CAREER_STORY_ID && careerContactChoice(fact.id));
  if (contact) return contact.text;
  const newStory = recent.find(fact => Object.hasOwn(NEW_LIFE_ENDING_COPY, fact.id));
  if (newStory) return NEW_LIFE_ENDING_COPY[newStory.id];
  const outcome = careerOutcome(facts.filter(fact => fact.age === 55 && fact.storyId === CAREER_STORY_ID).map(fact => fact.id));
  if (outcome) return CAREER_ENDING_MEMORIES[outcome];
  return recent.find(fact => lateLifeMemories.has(fact.id))?.text ?? ordinaryEndingMemory;
}

export function lifeStoryTimeline(facts: readonly LifeFact[]): LifeFact[] {
  const copy = shareholderStoryCopy.retrospect;
  const memories = new Map<string, string>([
    [SHAREHOLDER_ATTENDED, copy.attended], [SHAREHOLDER_READ[0], copy.read], [SHAREHOLDER_READ[1], copy.read],
    [SHAREHOLDER_COMPARED, copy.compared],
  ]);
  return facts.flatMap(fact => {
    if (fact.storyId !== SHAREHOLDER_STORY) return [fact];
    if (fact.kind !== 'activity') return [];
    if (fact.id.startsWith(`${SHAREHOLDER_STORY}:trade:`)) return [fact];
    const memory = memories.get(fact.id);
    return memory ? [{ ...fact, text: memory }] : [];
  }).sort((a, b) => a.chapter - b.chapter || a.date.localeCompare(b.date));
}
