import { expect, it } from 'vitest';
import { CLOSING_MEMORIES } from '../data/blindDateCards.ts';
import { blindDateFactId, type BlindDateStep } from '../engine/blindDateWindows.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { lifeStoryEnding, lifeStoryTimeline } from './lifeStoryEnding.ts';

function cafeFact(step: BlindDateStep, result: string, kind: LifeFact['kind'], date: string, age = 67): LifeFact {
  const id = blindDateFactId(step, result);
  return { id, storyId: 'blind-date', age, chapter: age === 29 ? 1 : 5, kind, date, text: id };
}

const firstMeeting = cafeFact('weekend', 'yes', 'activity', '2026-01-17', 29);
const booking = cafeFact('closing', 'together', 'choice', '2064-11-03');
const cafeVisit = cafeFact('closing-visit', 'together', 'activity', '2064-11-17');
const neighbor: LifeFact = {
  id: 'neighbor-meeting:meet', storyId: 'neighbor', age: 67, chapter: 5,
  kind: 'activity', date: '2064-11-25', text: '공원에서 이웃을 만났다.',
};
const settlement: LifeFact = {
  id: 'household-final-settlement', storyId: 'household', age: 67, chapter: 5,
  kind: 'result', date: '2065-01-13', text: '마지막 정산을 마쳤다.',
};

it('나중에 이웃을 만나도 실제 카페 방문을 기억하고 일대기에는 두 사건을 순서대로 남긴다', () => {
  const facts = [settlement, neighbor, booking, cafeVisit, firstMeeting];
  expect(lifeStoryEnding(facts)).toBe(CLOSING_MEMORIES['closing-visit-together']);
  expect(lifeStoryTimeline(facts)).toEqual([firstMeeting, booking, cafeVisit, neighbor, settlement]);
});

it.each([
  ['missed', 'result', '문 닫기 전 가기로 했던 카페에 끝내 가지 못했다. 처음 마주 앉았던 날이 떠오른다.'],
  ['no', 'choice', '문 닫기 전 가기로 했던 카페에는 가지 않기로 했다. 처음 마주 앉았던 날이 떠오른다.'],
] as const)('실제 예약의 최종 결과가 %s였던 경우에만 카페에 가지 않은 일을 기억한다', (result, kind, text) => {
  const skipped = cafeFact('closing-visit', result, kind, '2064-11-17');
  expect(lifeStoryEnding([firstMeeting, booking, skipped, neighbor, settlement])).toBe(text);
  expect(lifeStoryEnding([firstMeeting, skipped, settlement])).toBe('오늘은 천천히 하루를 시작해도 된다.');
  expect(lifeStoryEnding([booking, skipped, neighbor])).toBe(neighbor.text);
});

it('폐점 전 연락할 기회를 놓친 판을 방문 약속을 놓친 판과 구분한다', () => {
  const unnoticed = { ...cafeFact('closing', 'missed', 'result', '2064-11-17'), text: '카페의 마지막 영업 소식에 답하지 못했다.' };
  expect(lifeStoryEnding([firstMeeting, unnoticed, settlement])).toBe('카페가 문을 닫기 전에 연락할 기회를 놓쳤다.');
  expect(lifeStoryTimeline([firstMeeting, unnoticed, settlement])).toContainEqual(unnoticed);
  const ended = cafeFact('contact', 'no', 'choice', '2026-01-19', 29);
  expect(lifeStoryEnding([firstMeeting, ended, unnoticed, settlement])).toBe('카페가 문을 닫기 전에 들를 기회를 놓쳤다.');
  expect(lifeStoryEnding([firstMeeting, booking, settlement])).toBe('오늘은 천천히 하루를 시작해도 된다.');
});
