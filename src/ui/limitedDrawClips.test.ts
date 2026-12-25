// 이야기 6 「한정판 추첨」의 나이 전환 컷과 엔딩 한 문장(대본 7절). 결말마다 그 판이 남기는 기록으로 고른다.
import { expect, it, vi } from 'vitest';
import { LIMITED_DRAW_STORY } from '../data/stories/limitedDraw.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';

vi.stubGlobal('location', { hash: '' });
const { chapterInterludeShots } = await import('./chapterInterludeStory.ts');
const { lifeStoryEnding } = await import('./lifeStoryEnding.ts');

type Age = 35 | 45;
function story(age: Age, ids: readonly string[]) {
  const day = new Date(`${age === 35 ? '2032' : '2042'}-08-09T00:00:00Z`);
  return ids.map((id, index): LifeFact => ({
    id, storyId: LIMITED_DRAW_STORY, kind: 'choice', age, chapter: LIFE_AGES.indexOf(age) + 1, text: id,
    date: new Date(day.getTime() + index * 86_400_000).toISOString().slice(0, 10),
  }));
}
const drawShots = (age: Age, facts: readonly LifeFact[]) =>
  chapterInterludeShots(age, facts).filter(shot => /구름밟기|한결/.test(shot.text)).map(shot => shot.text);
const DEFAULT_ENDING = '오늘은 천천히 하루를 시작해도 된다.';

const won = (age: Age) => [`draw-${age}-entry:apply`, `draw-${age}-result:win`];
const lost = (age: Age) => [`draw-${age}-entry:apply`, `draw-${age}-result:lose`];
const cases: { name: string; age: Age; ids: string[]; clip?: string; ending?: string; before?: string[] }[] = [
  { name: '되판 판', age: 35, ids: [...won(35), 'draw-35-buy:buy', 'draw-35-use:resell', 'draw-35-price:up', 'draw-35-after:seen'],
    clip: '당첨된 구름밟기 0호를 뜯지도 않고 52만 원에 팔았다.' },
  { name: '신은 판', age: 35, ids: [...won(35), 'draw-35-buy:buy', 'draw-35-use:wear'],
    clip: '당첨된 구름밟기 0호를 신고 다녔다. 밑창이 먼저 닳았다.', ending: '구름밟기 0호는 밑창이 닳은 채 신발장 맨 위 칸에 있다.' },
  { name: '상자째 둔 판', age: 35, ids: [...won(35), 'draw-35-buy:buy', 'draw-35-use:missed'],
    clip: '당첨된 구름밟기 0호를 상자째 신발장에 넣어 두었다.', ending: '구름밟기 0호는 지금도 상자째 신발장에 있다. 한 번도 신지 않았다.' },
  { name: '웃돈 판', age: 35, ids: [...lost(35), 'draw-35-lost:seen', 'draw-35-resale:buy'],
    clip: '추첨에서 떨어진 구름밟기 0호를 웃돈 주고 샀다.', ending: '구름밟기 0호는 밑창이 닳은 채 신발장 맨 위 칸에 있다.' },
  { name: '포기한 판', age: 35, ids: [...won(35), 'draw-35-buy:pass'], clip: '당첨된 구름밟기 0호를 사지 않았다. 259,000원이 아까웠다.' },
  { name: '기한을 넘긴 판', age: 35, ids: [...won(35), 'draw-35-buy:missed'], clip: '당첨된 구름밟기 0호의 결제 기한을 넘겼다. 당첨은 취소됐다.' },
  { name: '떨어지고 닫은 판', age: 35, ids: [...lost(35), 'draw-35-lost:seen', 'draw-35-resale:close'],
    clip: '구름밟기 0호 추첨에서 떨어졌다. 응모는 무료였다.' },
  { name: '떨어진 것도 못 본 판', age: 35, ids: [...lost(35), 'draw-35-lost:missed', 'draw-35-resale:missed'],
    clip: '구름밟기 0호 추첨에 응모했다. 당첨 알림은 오지 않았다.' },
  { name: '지나친 판', age: 35, ids: ['draw-35-entry:skip'] },
  { name: '응모 카드를 놓친 판', age: 35, ids: ['draw-35-entry:missed'] },
  { name: '시계를 찬 판', age: 45, ids: [...won(45), 'draw-45-buy:buy', 'draw-45-use:wear'],
    clip: '당첨된 한결 30주년을 손목에 찼다. 문고리에 한 번 긁혔다.', ending: '한결 30주년은 아직 손목에 있다. 시세는 그 뒤로 찾아보지 않았다.' },
  { name: '시계를 되판 판', age: 45, ids: [...won(45), 'draw-45-buy:buy', 'draw-45-use:resell'],
    clip: '당첨된 한결 30주년을 차 보지도 않고 135만 원에 팔았다.' },
  { name: '시계를 상자째 둔 판', age: 45, ids: [...won(45), 'draw-45-buy:buy', 'draw-45-use:missed'],
    clip: '당첨된 한결 30주년을 상자째 서랍에 넣어 두었다.', ending: '한결 30주년은 지금도 상자째 서랍에 있다. 한 번도 차지 않았다.' },
  // 둘 다 가졌으면 시계가 먼저다.
  { name: '신발도 시계도 가진 판', age: 45, before: [...won(35), 'draw-35-buy:buy', 'draw-35-use:wear'],
    ids: [...lost(45), 'draw-45-lost:seen', 'draw-45-resale:buy'],
    clip: '추첨에서 떨어진 한결 30주년을 웃돈 주고 샀다.', ending: '한결 30주년은 아직 손목에 있다. 시세는 그 뒤로 찾아보지 않았다.' },
  { name: '십 년 만에 또 떨어진 판', age: 45, before: [...lost(35), 'draw-35-lost:seen', 'draw-35-resale:close'],
    ids: [...lost(45), 'draw-45-lost:seen', 'draw-45-resale:close'], clip: '한결 30주년 추첨에서 떨어졌다. 십 년 뒤에도 응모는 무료였다.' },
  { name: '처음 떨어진 판', age: 45, ids: [...lost(45), 'draw-45-lost:seen', 'draw-45-resale:missed'],
    clip: '한결 30주년 추첨에서 떨어졌다. 응모는 무료였다.' },
  { name: '시계를 포기한 판', age: 45, ids: [...won(45), 'draw-45-buy:pass'], clip: '당첨된 한결 30주년을 사지 않았다. 690,000원이 아까웠다.' },
];

it.each(cases)('「$name」의 전환 컷과 엔딩은 그 판의 기록만 말한다', ({ age, ids, before, clip, ending }) => {
  const facts = [...story(35, before ?? []), ...story(age, ids)];
  expect(drawShots(age, facts)).toEqual(clip ? [clip] : []);
  expect(lifeStoryEnding(facts) ?? DEFAULT_ENDING).toBe(ending ?? DEFAULT_ENDING);
});
