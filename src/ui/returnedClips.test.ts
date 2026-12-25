// 이야기 3 「돌아온 사람」의 나이 전환 컷과 엔딩 한 문장(대본 9절). 결말마다 그 판이 남기는 기록으로 고른다.
import { expect, it, vi } from 'vitest';
import { REUNION_DATING, REUNION_STORY, RUNNING_DATING, RUNNING_ENDED, RUNNING_STORY } from '../data/romanceStoryCopy.ts';
import { RETURNED_PARTNER_BLIND, RETURNED_PARTNER_HAEWON, RETURNED_PARTNER_NONE, RETURNED_STORY } from '../data/stories/returned.ts';
import { INTERLUDE_ART } from '../data/chapterInterludeClips.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';

vi.stubGlobal('location', { hash: '' });
const { chapterInterludeShots } = await import('./chapterInterludeStory.ts');
const { lifeStoryEnding } = await import('./lifeStoryEnding.ts');

type Age = (typeof LIFE_AGES)[number];
function fact(id: string, storyId: string, age: Age, date: string, text = id): LifeFact {
  return { id, storyId, kind: 'choice', age, date, chapter: LIFE_AGES.indexOf(age) + 1, text };
}

const ENDED_TEXT = '지안과 이야기를 나누고 교제를 마무리했다.';
const HAEWON_TEXT = '오랜 친구 해원과 서로의 마음을 확인하고 교제를 시작했다.';
const base = [
  fact(RUNNING_DATING, RUNNING_STORY, 29, '2026-08-10'),
  fact(RUNNING_ENDED, RUNNING_STORY, 35, '2032-06-03', ENDED_TEXT),
];
const withHaewon = [...base, fact(REUNION_DATING, REUNION_STORY, 35, '2032-09-30', HAEWON_TEXT)];

/** 결말의 기록을 날짜 순으로 쌓는다. 숨은 값(지금 사람)은 첫 메시지와 같은 날이다. */
function story(age: Age, ids: readonly string[], start = age === 35 ? '2032-11-01' : '2042-11-03') {
  const day = new Date(`${start}T00:00:00Z`);
  return ids.map((id, index) => {
    const date = new Date(day.getTime() + index * 86_400_000).toISOString().slice(0, 10);
    return fact(id, RETURNED_STORY, age, date, id.startsWith('returned-partner:') ? '·' : id);
  });
}
const texts = (age: number, facts: readonly LifeFact[]) => chapterInterludeShots(age, facts).map(shot => shot.text);
/** 이 이야기의 컷이 나오면 앞뒤 컷이 같은 그림이 아니어야 한다(화면이 멈춘 것처럼 보인다). */
function expectStillsChange(age: number, facts: readonly LifeFact[]) {
  const stills = chapterInterludeShots(age, facts).map(shot => shot.still).filter(Boolean);
  stills.slice(1).forEach((still, index) => expect(still, `${index + 1}번째와 ${index + 2}번째 컷`).not.toBe(stills[index]));
}
const at67 = (facts: readonly LifeFact[]) => lifeStoryEnding(facts);

const H = RETURNED_PARTNER_HAEWON;
const B = RETURNED_PARTNER_BLIND;
const N = RETURNED_PARTNER_NONE;
const cases: { name: string; partner: string; ids: string[]; clip?: string; ending?: string }[] = [
  { name: '가', partner: H, ids: ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:tell', 'returned-second:go', 'returned-rain-ex:let', 'returned-after:seen'],
    clip: '지안에게 우산을 돌려받았다. 그날 저녁 해원에게 전화를 걸었다.', ending: '비가 오면 그 우산을 쓴다. 살 하나가 휘었지만 아직 잘 펴진다.' },
  { name: '가(월요일 놓침)', partner: H, ids: ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:tell', 'returned-second:go', 'returned-rain-ex:let', 'returned-after:missed'],
    clip: '지안에게 우산을 돌려받았다. 지안은 빗속을 뛰어갔다.', ending: '비가 오면 그 우산을 쓴다. 살 하나가 휘었지만 아직 잘 펴진다.' },
  { name: '나 · 소개팅', partner: B, ids: ['returned-board:seen', B, 'returned-contact:reply', 'returned-tell:hide', 'returned-seen:truth', 'returned-rain-ex:let', 'returned-after:seen'],
    clip: '지안에게 우산을 돌려받았다. 그날 저녁 소개로 만난 사람과 차를 마셨다.', ending: '비가 오면 그 우산을 쓴다. 살 하나가 휘었지만 아직 잘 펴진다.' },
  { name: '다', partner: H, ids: ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:tell', 'returned-second:go', 'returned-rain-ex:hold', 'returned-confess:break', 'returned-answer:seen', 'returned-again:go'],
    clip: '해원에게 헤어지자고 말했다. 열하루 뒤 지안을 다시 만났다.', ending: '비가 오면 지안이 우산을 들고 나온다. 원래는 내 우산이었다.' },
  { name: '다 · 소개팅', partner: B, ids: ['returned-board:seen', B, 'returned-contact:reply', 'returned-tell:tell', 'returned-second:go', 'returned-rain-ex:hold', 'returned-confess:break', 'returned-answer:seen', 'returned-again:go'],
    clip: '소개로 만난 사람에게 헤어지자고 말했다. 열하루 뒤 지안을 다시 만났다.', ending: '비가 오면 지안이 우산을 들고 나온다. 원래는 내 우산이었다.' },
  { name: '자', partner: H, ids: ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:tell', 'returned-second:go', 'returned-rain-ex:hold', 'returned-confess:break', 'returned-answer:seen', 'returned-again:missed'],
    clip: '해원에게 헤어지자고 말했다. 지안이 기다린 금요일에는 나가지 못했다.', ending: '공원 입구를 지나면 나가지 못한 금요일이 떠오른다. 우산은 끝내 못 받았다.' },
  { name: '차', partner: H, ids: ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:tell', 'returned-second:go', 'returned-rain-ex:hold', 'returned-confess:stay', 'returned-answer:seen', 'returned-settle:take'],
    clip: '지안을 붙잡았다가 해원에게 돌아갔다. 해원의 답은 한 주 뒤에 왔다.', ending: '비가 오면 경비실에서 찾아온 우산을 쓴다. 쪽지는 한 줄이었다.' },
  { name: '차(경비실 카드 놓침)', partner: H, ids: ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:tell', 'returned-second:go', 'returned-rain-ex:hold', 'returned-confess:stay', 'returned-answer:seen', 'returned-settle:missed'],
    clip: '해원에게 지안을 붙잡았었다고 말했다. 지안에게는 못 간다고 답했다.' },
  // 「카」의 컷(20)은 기존 컷이 먼저다. 해원 판은 6월의 정리와 해원과의 교제 시작 두 컷이 자리를 채운다.
  { name: '카', partner: H, ids: ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:tell', 'returned-second:go', 'returned-rain-ex:hold', 'returned-confess:missed', 'returned-settle:take'],
    ending: '서랍에 지안의 쪽지가 있다. 우산은 어디 두었는지 모르겠다.' },
  { name: '카(찾지 않음)', partner: H, ids: ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:tell', 'returned-second:go', 'returned-rain-ex:hold', 'returned-confess:missed', 'returned-settle:missed'] },
  { name: '라', partner: H, ids: ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:hide', 'returned-seen:lie', 'returned-rain-partner:hold', 'returned-after:seen'],
    clip: '정류장에서 해원을 붙잡았다. 버스는 그냥 지나갔다.', ending: '정류장을 지나면 그날 건넌 횡단보도가 떠오른다. 신호가 참 길었다.' },
  { name: '마', partner: H, ids: ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:hide', 'returned-seen:lie', 'returned-rain-partner:let', 'returned-after:seen'],
    clip: '해원이 탄 버스가 떠났다. 손에는 우산만 남았다.', ending: '정류장에서 건너가지 않은 날이 가끔 떠오른다. 버스는 지금도 제시간에 온다.' },
  { name: '파', partner: B, ids: ['returned-board:seen', B, 'returned-contact:reply', 'returned-tell:hide', 'returned-seen:lie', 'returned-rain-partner:missed', 'returned-after:seen'],
    clip: '지안에게 우산을 돌려받았다. 길 건너에 소개로 만난 사람이 서 있었다.', ending: '비가 오면 그 우산을 쓴다. 살 하나가 휘었지만 아직 잘 펴진다.' },
  { name: '파(월요일 놓침)', partner: H, ids: ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:hide', 'returned-seen:lie', 'returned-rain-partner:missed', 'returned-after:missed'] },
  { name: '바', partner: N, ids: ['returned-board:seen', N, 'returned-contact:reply', 'returned-second:go', 'returned-rain-ex:hold', 'returned-after:seen', 'returned-again:go'],
    clip: '우산은 지안에게 두고 왔다. 두 주 뒤 금요일에 지안을 다시 만났다.', ending: '비가 오면 지안이 우산을 들고 나온다. 원래는 내 우산이었다.' },
  { name: '타', partner: N, ids: ['returned-board:seen', N, 'returned-contact:reply', 'returned-second:go', 'returned-rain-ex:hold', 'returned-after:seen', 'returned-again:missed'],
    clip: '지안을 붙잡았다. 두 주 뒤 지안이 기다린 금요일에는 나가지 못했다.', ending: '공원 입구를 지나면 나가지 못한 금요일이 떠오른다. 두 번째 금요일이었다.' },
  { name: '사', partner: N, ids: ['returned-board:seen', N, 'returned-contact:reply', 'returned-second:go', 'returned-rain-ex:let', 'returned-after:seen'],
    clip: '지안에게 우산을 돌려받았다. 지안은 빗속을 뛰어갔다.', ending: '비가 오면 그 우산을 쓴다. 살 하나가 휘었지만 아직 잘 펴진다.' },
  { name: '아', partner: N, ids: ['returned-board:seen', N, 'returned-contact:reply', 'returned-second:desk', 'returned-left:take'],
    clip: '경비실에서 지안이 맡긴 우산과 쪽지를 찾아왔다.', ending: '서랍에 지안의 쪽지가 있다. 우산은 어디 두었는지 모르겠다.' },
  { name: '아(찾지 않음)', partner: N, ids: ['returned-board:seen', N, 'returned-contact:reply', 'returned-second:desk', 'returned-left:missed'] },
];

it.each(cases)('35세 「$name」 결말의 전환 컷과 엔딩은 그 판의 기록만 말한다', ({ partner, ids, clip, ending }) => {
  const before = partner === H ? withHaewon : partner === B
    ? [...base, fact('blind-date-weekend-yes', 'blind-date', 29, '2026-05-02'), fact('blind-date-relationship-dating', 'blind-date', 35, '2032-09-20')]
    : base;
  const facts = [...before, ...story(35, ids)];
  const shots = texts(35, facts);
  if (clip) {
    expect(shots).toContain(clip);
    if (clip !== '경비실에서 지안이 맡긴 우산과 쪽지를 찾아왔다.') {
      // 그해의 관계는 11월의 결말로 요약한다(39). 6월의 정리와 해원과의 교제 시작은 나오지 않는다.
      expect(shots).not.toContain(ENDED_TEXT);
      expect(shots).not.toContain(HAEWON_TEXT);
    }
  }
  const story35 = shots.filter(text => /지안|해원|소개로 만난/.test(text) && text !== ENDED_TEXT && text !== HAEWON_TEXT);
  if (!clip) expect(story35, '컷을 쓰지 않는 판').toEqual([]);
  // 「아」의 컷(20)은 대표가 아니라 6월의 정리 컷(메시지 그림)과 짝으로 나와 둘 다 메시지 그림이다. 짝 컷은 바꾸지 않는다.
  if (clip && clip !== '경비실에서 지안이 맡긴 우산과 쪽지를 찾아왔다.') expectStillsChange(35, facts);
  expect(at67(facts) ?? '').toBe(ending ?? '오늘은 천천히 하루를 시작해도 된다.');
});

it('「아」「카」의 컷(20)은 기존 컷보다 뒤다. 자리가 남으면 6월의 정리 컷 다음에 나오고, 해원 판에서는 기존 두 컷이 나온다', () => {
  const kaFacts = [...withHaewon, ...story(35, ['returned-board:seen', H, 'returned-contact:reply', 'returned-tell:tell', 'returned-second:go',
    'returned-rain-ex:hold', 'returned-confess:missed', 'returned-settle:take'])];
  expect(texts(35, kaFacts).slice(0, 2)).toEqual([ENDED_TEXT, HAEWON_TEXT]);
  const facts = [...base, ...story(35, ['returned-board:seen', N, 'returned-contact:reply', 'returned-second:desk', 'returned-left:take'])];
  const shots = texts(35, facts);
  expect(shots.indexOf(ENDED_TEXT)).toBeGreaterThanOrEqual(0);
  expect(shots).toContain('경비실에서 지안이 맡긴 우산과 쪽지를 찾아왔다.');
});

const april = [
  fact('blind-date-weekend-yes', 'blind-date', 29, '2026-05-02'),
  fact('blind-date-relationship-dating', 'blind-date', 35, '2032-09-20'),
  fact('blind-date-april-end', 'blind-date', 45, '2042-04-15', '앞으로 어떻게 지낼지 이야기를 나누고 서로의 관계를 마쳤다.'),
];
const APRIL_END_CLIP = '앞으로 어떻게 지낼지 이야기를 나누고 서로의 관계를 마쳤다.';
const cafe: { name: string; ids: string[]; clip?: string; ending: string; aprilFirst?: boolean }[] = [
  { name: '다시 만남', ids: ['returned-cafe:seen', 'returned-contact:reply', 'returned-second:go', 'returned-rain-ex:hold', 'returned-again:go'],
    clip: '4월에 헤어진 사람을 처음 만난 카페에서 다시 만났다. 열쇠는 그대로 맡겼다.', ending: '내 집 열쇠 하나는 지금도 소개로 만난 사람이 갖고 있다. 돌려 달라고 한 적은 없다.' },
  { name: '붙잡고 못 나감', ids: ['returned-cafe:seen', 'returned-contact:reply', 'returned-second:go', 'returned-rain-ex:hold', 'returned-again:missed'],
    clip: '4월에 헤어진 사람이 기다린 금요일에 카페로 나가지 못했다.', ending: '내 집 열쇠 하나는 아직 소개로 만난 사람에게 있다. 그 금요일에 받으러 가지 못했다.' },
  { name: '보냄', ids: ['returned-cafe:seen', 'returned-contact:reply', 'returned-second:go', 'returned-rain-ex:let', 'returned-after:seen'],
    clip: '4월에 헤어진 사람에게 열쇠를 돌려받았다. 그 사람은 먼저 나갔다.', ending: '서랍 속 열쇠는 한 번도 다시 쓰지 않았다. 그래도 버리지는 않았다.' },
  { name: '우편함', ids: ['returned-cafe:seen', 'returned-contact:reply', 'returned-second:desk', 'returned-left:take'],
    clip: '4월에 헤어진 사람이 우편함에 넣어 둔 열쇠를 꺼냈다.', ending: '우편함을 열 때면 열쇠가 든 봉투가 가끔 떠오른다. 요즘은 고지서만 온다.', aprilFirst: true },
  { name: '우편함(꺼내지 않음)', ids: ['returned-cafe:seen', 'returned-contact:reply', 'returned-second:desk', 'returned-left:missed'],
    ending: '오늘은 천천히 하루를 시작해도 된다.', aprilFirst: true },
];

it.each(cafe)('45세 소개팅 상대 판 「$name」의 컷과 엔딩', ({ ids, clip, ending, aprilFirst }) => {
  const facts = [...april, ...story(45, ids)];
  const shots = texts(45, facts);
  if (clip) expect(shots).toContain(clip);
  else expect(shots.filter(text => text.startsWith('4월에 헤어진 사람'))).toEqual([]);
  if (clip) expectStillsChange(45, facts);
  // 39짜리 컷은 4월 컷(33)을 대신하고, 우편함 판(20)은 4월 컷이 먼저다.
  if (aprilFirst) expect(shots[0]).toBe(APRIL_END_CLIP);
  else expect(shots).not.toContain(APRIL_END_CLIP);
  expect(at67(facts)).toBe(ending);
});

it('정류장 컷은 비 그림, 못 간다고 답한 컷은 메시지 그림이고, 옆의 「집으로 돌아오는 저녁」은 맑은 밤 귀갓길 그림으로 바뀐다', () => {
  const shots = (partner: string, ids: string[]) => chapterInterludeShots(35, [...(partner === H ? withHaewon : base), ...story(35, ids)]);
  const hold = shots(H, cases.find(item => item.name === '라')!.ids);
  expect(hold.slice(0, 2).map(shot => [shot.text, shot.still])).toEqual([
    ['정류장에서 해원을 붙잡았다. 버스는 그냥 지나갔다.', INTERLUDE_ART.rain.still],
    ['일하는 날과 집으로 돌아오는 저녁이 이어졌다.', INTERLUDE_ART.homeward.still],
  ]);
  const told = shots(H, cases.find(item => item.name === '차(경비실 카드 놓침)')!.ids);
  expect(told.find(shot => shot.text.startsWith('해원에게 지안을 붙잡았었다고'))!.still).toBe(INTERLUDE_ART.message.still);
});

it('「라」로 끝난 뒤 45세 4월에 소개팅 상대와 관계를 마친 판은 정류장 엔딩을 쓰지 않는다', () => {
  const ids = ['returned-board:seen', B, 'returned-contact:reply', 'returned-tell:hide', 'returned-seen:lie', 'returned-rain-partner:hold', 'returned-after:seen'];
  const facts = [...april.slice(0, 2), ...story(35, ids), april[2]!];
  expect(at67(facts)).toBe('오늘은 천천히 하루를 시작해도 된다.');
});

it('이 이야기가 없는 판은 컷과 엔딩이 그대로다', () => {
  expect(texts(35, withHaewon)).toContain(HAEWON_TEXT);
  expect(at67(withHaewon)).toBe('오늘은 천천히 하루를 시작해도 된다.');
});
