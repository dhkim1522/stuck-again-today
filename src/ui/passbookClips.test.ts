// 이야기 5 「아버지의 통장」의 45세 → 55세 전환 컷과 엔딩 한 문장(대본 6절). 결말마다 그 판이 남기는 기록으로 고른다.
import { expect, it, vi } from 'vitest';
import { PASSBOOK_STORY } from '../data/stories/passbook.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';

vi.stubGlobal('location', { hash: '' });
const { chapterInterludeShots } = await import('./chapterInterludeStory.ts');
const { lifeStoryEnding } = await import('./lifeStoryEnding.ts');

type Age = (typeof LIFE_AGES)[number];
/** 결말의 기록을 날짜 순으로 쌓는다. */
function story(age: Age, ids: readonly string[], start = age === 45 ? '2042-10-10' : '2064-03-10') {
  const day = new Date(`${start}T00:00:00Z`);
  return ids.map((id, index): LifeFact => ({
    id, storyId: PASSBOOK_STORY, kind: 'choice', age, chapter: LIFE_AGES.indexOf(age) + 1, text: id,
    date: new Date(day.getTime() + index * 86_400_000).toISOString().slice(0, 10),
  }));
}
const shots = (facts: readonly LifeFact[]) => chapterInterludeShots(45, facts);
const passbookShots = (facts: readonly LifeFact[]) => shots(facts).filter(shot => /통장|두 주/.test(shot.text));
const DEFAULT_ENDING = '오늘은 천천히 하루를 시작해도 된다.';

const HOME = ['passbook-call:go', 'passbook-home:yes'];
const STAYED = ['passbook-call:later'];
const cases: { name: string; ids: string[]; clip?: string; ending?: string }[] = [
  { name: '판 판', ids: [...HOME, 'passbook-open:ask', 'passbook-story:sell', 'passbook-sold:seen'],
    clip: '아버지가 사십 년 넘게 들고 있던 두 주를 팔아 31,000원을 보내왔다.', ending: '아버지는 두 주를 판 돈을 저녁값으로 보내왔다. 31,000원이었다.' },
  { name: '판 판(문자 놓침)', ids: [...HOME, 'passbook-open:ask', 'passbook-story:sell', 'passbook-sold:missed'],
    clip: '아버지에게 두 주를 팔자고 했다. 사십 년 넘게 들고 있던 두 주다.', ending: '팔자고 한 두 주가 아버지의 통장에는 아직 그대로 적혀 있다.' },
  { name: '둔 판', ids: [...HOME, 'passbook-open:ask', 'passbook-story:hold'],
    clip: '아버지의 통장을 받아 왔다. 내 돌 반지를 판 돈으로 산 두 주다.', ending: '아버지가 사십 년 넘게 들고 있던 두 주를 내가 이어서 들고 있다.' },
  { name: '둔 판(대답 못 함)', ids: [...HOME, 'passbook-open:ask', 'passbook-story:missed'],
    clip: '아버지의 통장을 받아 왔다. 내 돌 반지를 판 돈으로 산 두 주다.', ending: '아버지가 사십 년 넘게 들고 있던 두 주를 내가 이어서 들고 있다.' },
  { name: '모르는 판(서랍)', ids: [...HOME, 'passbook-open:keep', 'passbook-father-call:seen'],
    clip: '아버지의 통장을 서랍에 넣었다. 버리지 말라는 전화가 왔다.', ending: '아버지가 왜 그 두 주를 한 번도 팔지 않았는지는 끝내 듣지 못했다.' },
  { name: '모르는 판(통장 카드 놓침)', ids: [...HOME, 'passbook-open:missed', 'passbook-father-call:seen'],
    clip: '아버지의 통장을 서랍에 넣었다. 버리지 말라는 전화가 왔다.', ending: '아버지가 왜 그 두 주를 한 번도 팔지 않았는지는 끝내 듣지 못했다.' },
  { name: '모르는 판(상자)', ids: [...STAYED, 'passbook-parcel:seen', 'passbook-father-call:seen'],
    clip: '아버지의 통장을 서랍에 넣었다. 버리지 말라는 전화가 왔다.', ending: '아버지가 왜 그 두 주를 한 번도 팔지 않았는지는 끝내 듣지 못했다.' },
  { name: '모르는 판·전화 놓침(다녀옴)', ids: [...HOME, 'passbook-open:keep', 'passbook-father-call:missed'],
    clip: '본가에서 가져온 아버지의 통장을 서랍 맨 아래 칸에 넣었다.', ending: '아버지가 왜 그 두 주를 한 번도 팔지 않았는지는 끝내 듣지 못했다.' },
  { name: '모르는 판·전화 놓침(상자)', ids: [...STAYED, 'passbook-parcel:seen', 'passbook-father-call:missed'],
    clip: '본가에서 온 아버지의 통장을 서랍 맨 아래 칸에 넣었다.', ending: '아버지가 왜 그 두 주를 한 번도 팔지 않았는지는 끝내 듣지 못했다.' },
  { name: '상자 놓침·전화 받음', ids: [...STAYED, 'passbook-parcel:missed', 'passbook-father-call:seen'],
    clip: '아버지의 통장을 서랍에 넣었다. 버리지 말라는 전화가 왔다.', ending: '아버지가 왜 그 두 주를 한 번도 팔지 않았는지는 끝내 듣지 못했다.' },
  // 통장을 본 적이 없는 판은 컷도 67세 카드도 없다.
  { name: '본 적 없음', ids: ['passbook-call:missed', 'passbook-parcel:missed', 'passbook-father-call:missed'] },
];

it.each(cases)('「$name」의 전환 컷과 엔딩은 그 판의 기록만 말한다', ({ ids, clip, ending }) => {
  const facts45 = story(45, ids);
  const found = passbookShots(facts45);
  if (clip) {
    expect(found.map(shot => shot.text)).toEqual([clip]);
    expect(found[0]!.still).toBeTruthy();
  } else expect(found).toEqual([]);
  // 엔딩은 67세 서랍 카드를 본 판에만 쓴다.
  expect(lifeStoryEnding(facts45) ?? DEFAULT_ENDING).toBe(DEFAULT_ENDING);
  const facts67 = ending ? [...facts45, ...story(67, ['passbook-drawer:seen'])] : facts45;
  expect(lifeStoryEnding(facts67) ?? DEFAULT_ENDING).toBe(ending ?? DEFAULT_ENDING);
});

it('서랍 카드를 뜯지 않은 판은 엔딩 문장이 없다', () => {
  const facts = [...story(45, [...HOME, 'passbook-open:ask', 'passbook-story:hold']), ...story(67, ['passbook-drawer:missed'])];
  expect(lifeStoryEnding(facts) ?? DEFAULT_ENDING).toBe(DEFAULT_ENDING);
});
