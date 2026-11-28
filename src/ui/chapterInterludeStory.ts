import { CAREER_INTERLUDE } from '../data/careerStory.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { CAREER_STORY_ID, careerOutcome } from '../engine/careerStory.ts';
import { blindDateFactId, type BlindDateStep } from '../engine/blindDateWindows.ts';
import { FAMILY_SHARE, FAMILY_VISIT, NEIGHBOR_CONTACT } from '../data/lifeStoryBundle.ts';

type Story = readonly [string, string, string];

const ordinary: Record<number, Story> = {
  29: [
    '퇴근을 앞둔 사무실에서 서류의 마지막 장을 덮는다. 옆자리의 키보드 소리가 아직 이어진다.',
    '월말이면 책상에 서류가 다시 쌓인다. 식어 버린 커피 옆에서 빠진 줄을 하나씩 살핀다.',
    '몇 해가 흐른 뒤에도 아침 전철은 붐빈다. 나는 빈자리를 찾는 대신 창에 비친 바깥을 본다.',
  ],
  35: [
    '사무실 창밖이 어두워질 때까지 서류를 넘긴다. 마감한 종이를 가지런히 모아 책상에 둔다.',
    '계절이 바뀔 때마다 책상 위 물건을 조금씩 옮긴다. 쓰던 펜은 손에 익어 그대로 남는다.',
    '비가 오는 퇴근길, 창에 맺힌 물방울 너머로 불빛이 번진다. 나는 젖은 소매를 가만히 턴다.',
  ],
  45: [
    '저녁의 창문에 내 얼굴이 비친다. 책상 위를 정리하고 불을 끄자 유리 너머의 불빛이 또렷해진다.',
    '책상 옆에 놓인 검산표에는 손때가 묻었다. 바뀐 숫자를 확인하며 익숙한 순서대로 칸을 채운다.',
    '겨울이 몇 번 지나고도 전철 손잡이의 차가운 감촉은 같다. 나는 흔들리는 몸을 고쳐 세운다.',
  ],
  55: [
    '마지막으로 책상을 정리한다. 오래 쓰던 펜을 가방에 넣고 빈 서랍을 한 번 더 들여다본다.',
    '이튿날 골목에서 시계를 본다. 걸음을 재촉하려다 오늘은 그럴 일이 없다는 걸 떠올린다.',
    '그 봄엔 찻물이 끓는 동안에도 자꾸 시계를 봤다. 몇 번의 겨울이 지나고 찻잎이 펴지는 걸 끝까지 본다.',
  ],
};

const transitionFacts: Record<number, readonly string[]> = {
  29: ['career-month-end-documented', 'household-first-pay:plan', 'coworker-dinner-message:reply'],
  35: ['career-coworker-checked', 'household-renewal:inspect'],
  45: [FAMILY_VISIT, FAMILY_SHARE, 'career-revise-together', 'career-revise-alone', 'household-book-and-account:record'],
  55: [blindDateFactId('retirement-reflection', 'yes'), 'family-check-in:reply', NEIGHBOR_CONTACT, 'household-last-pay:plan'],
};

export function chapterInterludeStory(age: number, facts: readonly LifeFact[]): Story {
  const has = (step: BlindDateStep, result: string) =>
    facts.some(fact => fact.storyId === 'blind-date' && fact.id === blindDateFactId(step, result));

  const sameAge = facts.filter(fact => fact.age === age);
  const memory = transitionFacts[age]?.map(id => sameAge.find(fact => fact.id === id)).find(Boolean)?.text;

  if (age === 29) {
    if (has('contact', 'no') || has('continue', 'no') || has('connection', 'end')) return [
      '마주 앉았던 날의 잔이 떠오른다. 나는 마지막 인사를 적고 한참 뒤에야 화면을 끈다.',
      '돌아가는 길에 지나친 카페 앞을 몇 번 더 걷는다. 창가의 자리는 늘 다른 사람들로 채워진다.',
      '시간이 흐르고 문득 그날의 대화가 생각난다. 손에 쥔 컵은 어느새 미지근해져 있다.',
    ];
    if (has('tea', 'missed') || has('weekend-walk', 'missed')) return [
      '달력에 적어 둔 약속을 다시 본다. 함께 보내기로 한 시간은 이미 지나가 있다.',
      '지나친 날짜 위에 손가락을 얹는다. 한동안 그 달력을 넘기지 못한 채 책상 곁에 둔다.',
      '몇 해 뒤 오래된 달력을 정리하다 그 동그라미를 발견한다. 나는 잠시 손을 멈춘다.',
    ];
    if (has('weekend-walk', 'walk') || has('tea', 'walk')) return [
      '나란히 걷던 길에서 작은 가게를 지나친다. 별것 아닌 이야기에 발걸음이 느려진다.',
      '혼자 그 골목을 지날 때면 함께 보았던 간판이 눈에 들어온다. 어느 날 간판이 새것으로 바뀐다.',
      '몇 해가 흐른 뒤에도 골목을 지날 때면 그날의 걸음이 생각난다. 나는 잠깐 속도를 늦춘다.',
    ];
    if (has('weekend', 'yes')) return [
      '소개로 만난 사람과 메뉴판을 사이에 두고 웃는다. 집에 돌아와서도 그 장면이 떠오른다.',
      '일상으로 돌아온 뒤에도 가끔 카페 앞을 지나친다. 창가에는 늘 다른 빛이 들어온다.',
      '몇 해 뒤에도 그날의 웃음은 문득 생각난다. 나는 따뜻한 컵을 두 손으로 감싼다.',
    ];
  }
  if (age === 35 && has('relationship', 'dating')) return [
    '다시 만난 자리에서 앞으로의 시간을 함께하기로 한다. 돌아가는 길이 조금 다르게 느껴진다.',
    '바쁜 날 사이로 안부를 건네는 시간이 생긴다. 짧은 인사에도 서로의 하루가 묻어난다.',
    '몇 번의 계절이 지나도 익숙한 이름은 연락처에 남아 있다. 나는 안부를 묻는 말을 적는다.',
  ];
  if (age === 35 && (has('relationship', 'end') || has('reunion-follow-up', 'end'))) return [
    '오랜만에 마주 앉았던 사람에게 마지막 인사를 건넨다. 식어 가는 잔을 한동안 바라본다.',
    '돌아오는 길에 가로등이 하나씩 켜진다. 각자의 방향으로 걷던 발걸음이 생각난다.',
    '몇 해가 흘러도 그날의 대화는 가끔 떠오른다. 나는 컵을 씻어 제자리에 놓는다.',
  ];
  if (age === 45 && has('april', 'yes')) return [
    '집 계약 갱신을 앞두고 서로 앞으로 어떻게 지낼지 이야기한다.',
    memory ?? '그날 우리는 계속 만나기로 했다.',
    '몇 해 뒤 봄이 오면 그날 나눈 이야기가 떠오른다.',
  ];
  if (age === 55) {
    const outcome = careerOutcome(facts.filter(fact => fact.storyId === CAREER_STORY_ID).map(fact => fact.id));
    const retirement: Story = has('retirement-walk', 'walk') ? [
      '마지막으로 책상을 정리하고 가방을 든다. 함께 걸었던 길이 떠오른다.',
      '나란히 걷던 골목을 다시 지나다가 시계를 본다. 이제는 걸음을 재촉하지 않아도 된다.',
      '몇 번의 겨울이 지나고 아침에 차를 내린다. 찻잎이 천천히 펴지는 동안 창밖을 바라본다.',
    ] : ordinary[55]!;
    return [outcome ? CAREER_INTERLUDE[outcome] : retirement[0],
      has('retirement-walk', 'walk') ? retirement[1] : memory ?? retirement[1], retirement[2]];
  }
  const baseline = ordinary[age] ?? ordinary[29]!;
  return memory ? [baseline[0], memory, baseline[2]] : baseline;
}
