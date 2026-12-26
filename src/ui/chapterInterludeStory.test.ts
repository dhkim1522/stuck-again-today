import { expect, it } from 'vitest';
import { CAREER_INTERLUDE } from '../data/careerStory.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import { chapterInterludeShots } from './chapterInterludeStory.ts';

type Age = (typeof LIFE_AGES)[number];

function fact(storyId: string, id: string, age: Age, date: string, kind: LifeFact['kind'] = 'choice'): LifeFact {
  return { storyId, id, age, date, kind, chapter: LIFE_AGES.indexOf(age) + 1, text: id };
}

function relation(step: string, age: Age, date: string, kind?: LifeFact['kind']) {
  return fact('blind-date', 'blind-date-' + step, age, date, kind);
}

function work(outcome: string, age: Age, date: string, kind?: LifeFact['kind']) {
  return fact('career', 'career-' + outcome, age, date, kind);
}

function household(outcome: string, age: Age, date: string) {
  return fact('household', 'household-' + outcome, age, date);
}

const met = [
  relation('offer-yes', 29, '2026-01-13'),
  relation('weekend-yes', 29, '2026-01-17', 'activity'),
];
const rent = household('first-pay:plan', 29, '2026-01-23');
const check = work('coworker-checked', 35, '2032-03-22');
const reunion = [...met, relation('reconnect-yes', 35, '2032-01-13'), relation('reunion-yes', 35, '2032-01-15', 'activity')];
const dated = [
  ...reunion,
  relation('reunion-follow-up-weekend', 35, '2032-01-16'),
  relation('reunion-weekend-walk', 35, '2032-01-17', 'activity'),
  relation('relationship-dating', 35, '2032-01-19'),
];
const april = [...dated, relation('april-yes', 45, '2042-04-02', 'activity')];
const viewing = [...april, relation('housing-view', 45, '2042-04-03')];
const care = fact('family-care', 'family-hospital-visit:accompany', 45, '2042-06-10', 'activity');
const sharedCare = fact('family-care', 'family-hospital-visit:share', 45, '2042-06-10', 'activity');
const handover = work('handover-accepted', 55, '2052-12-17');
const finalPlan = household('last-pay:plan', 55, '2052-12-25');

interface Fixture {
  label: string;
  age: Age;
  facts: readonly LifeFact[];
  text: readonly [string, string];
  art: readonly [string, string];
}

const fixtures: Fixture[] = [
  {
    label: '회사 검산과 가족 진료 동행을 실제 발생 순서로 편집',
    age: 45, facts: [check, care, work('revise-together', 45, '2042-05-20')],
    text: ['회사에서는 후배와 월말 검산 순서를 고쳤다.', '마흔다섯에 가족과 병원에 다녀왔다.'],
    art: ['demonstrate.webp', 'hospital.webp'],
  },
  {
    label: '소개팅 사양보다 월세와 월말 업무를 우선',
    age: 29, facts: [relation('offer-no', 29, '2026-01-13'), rent, work('month-end-documented', 29, '2026-02-20')],
    text: ['첫 월급을 받고 다음 달 월세를 장부에 적었다.', '회사에서 월말 검산 순서를 정리해 팀에 공유했다.'],
    art: ['ledger.webp', 'office.webp'],
  },
  {
    label: '첫 만남과 다음 달 월세 계획',
    age: 29, facts: [...met, rent],
    text: ['스물아홉에 소개팅으로 한 사람을 만났다.', '첫 월급을 받고 다음 달 월세를 장부에 적었다.'],
    art: ['cafe.webp', 'ledger.webp'],
  },
  {
    label: '첫 만남 뒤 두 번째 약속을 놓침',
    age: 29, facts: [...met, relation('contact-yes', 29, '2026-01-19'), relation('tea-missed', 29, '2026-01-21', 'result')],
    text: ['첫 만남 뒤 다시 보기로 했지만 약속한 날 만나지 못했다.', '그해에도 아침 전철은 늘 붐볐다.'],
    art: ['emptyCafe.webp', 'platform.webp'],
  },
  {
    label: '차 대신 걸은 뒤 가끔 안부를 묻기로 함',
    age: 29, facts: [...met, relation('tea-walk', 29, '2026-01-21', 'activity'), relation('continue-occasional', 29, '2026-01-22')],
    text: ['차 대신 함께 동네를 걸었다. 그 뒤로 가끔 안부를 묻기로 했다.', '그해에도 아침 전철은 늘 붐볐다.'],
    art: ['walk.webp', 'platform.webp'],
  },
  {
    label: '차 대신 걸은 뒤 연락을 마침',
    age: 29, facts: [...met, relation('tea-walk', 29, '2026-01-21', 'activity'), relation('continue-no', 29, '2026-01-22')],
    text: ['차 대신 함께 동네를 걸었다. 그 만남을 끝으로 연락을 마쳤다.', '그해에도 아침 전철은 늘 붐볐다.'],
    art: ['walk.webp', 'platform.webp'],
  },
  {
    label: '실제로 차를 마신 판에서는 산책을 회상하지 않음',
    age: 29, facts: [...met, relation('tea-yes', 29, '2026-01-21', 'activity'), relation('continue-occasional', 29, '2026-01-22')],
    text: ['소개로 만난 사람과 한 번 더 시간을 보냈다. 가끔 서로의 안부를 묻기로 했다.', '그해에도 아침 전철은 늘 붐볐다.'],
    art: ['message.webp', 'platform.webp'],
  },
  {
    label: '재회와 교제 확정, 회사에서의 검산',
    age: 35, facts: [...dated, check],
    text: ['소개로 만났던 사람과 다시 만났다. 주말에 함께 걷고 우리는 연인이 됐다.', '회사에서는 후배와 월말 표를 한 줄씩 검산했다.'],
    art: ['weekend.webp', 'demonstrate.webp'],
  },
  {
    label: '재회 뒤 관계 종료',
    age: 35, facts: [...reunion, relation('reunion-follow-up-end', 35, '2032-01-16')],
    text: ['오랜만에 다시 만났다. 이야기를 나눈 끝에 그만 만나기로 했다.', '일하는 날과 집으로 돌아오는 저녁이 이어졌다.'],
    art: ['separate.webp', 'nightRain.png'],
  },
  {
    label: '교제를 이어가며 각자의 집 유지',
    age: 45, facts: [...april, relation('housing-apart', 45, '2042-04-03')],
    text: ['계속 만나면서 각자의 집을 유지하기로 했다. 지금도 만나고 있다.', '일을 끝내고 집에 돌아오는 날들이 이어졌다.'],
    art: ['doors.webp', 'dayAlley.webp'],
  },
  {
    label: '집 견적 확인과 가족 진료 역할 분담',
    age: 45, facts: [...viewing, relation('housing-follow-up-quote', 45, '2042-04-04'), sharedCare],
    text: ['함께 살 집의 보증금과 월세 견적을 확인했다.', '가족과 통화해 병원에 함께 갈 사람을 정했다.'],
    art: ['listing.webp', 'message.webp'],
  },
  {
    label: '집 결정 보류',
    age: 45, facts: [...viewing, relation('housing-follow-up-defer', 45, '2042-04-04')],
    text: ['함께 살 집을 알아보기로 했다가, 집에 대한 결정은 일단 미뤘다.', '일을 끝내고 집에 돌아오는 날들이 이어졌다.'],
    art: ['housing.webp', 'dayAlley.webp'],
  },
  {
    label: '함께 산책하고 마지막 날 직접 인계',
    age: 55, facts: [...april, handover, relation('retirement-walk', 55, '2052-12-25'),
      relation('retirement-walk-walk', 55, '2052-12-27', 'activity'), work('handover-demonstrate', 55, '2053-01-07', 'activity')],
    text: ['은퇴를 앞두고 오랫동안 만난 사람과 평일 오전에 동네를 걸었다.', CAREER_INTERLUDE.demonstrate],
    art: ['weekend.webp', 'demonstrate.webp'],
  },
  {
    // 새 판에서 회사에 다니며 저녁에 걸은 판(#50). 기록 글이 저녁이면 컷도 「평일 저녁에」다
    label: '저녁에 함께 산책하고 마지막 날 직접 인계',
    age: 55, facts: [...april, handover, relation('retirement-walk', 55, '2052-12-25'),
      { ...relation('retirement-walk-walk', 55, '2052-12-27', 'activity'), text: '은퇴를 앞두고 저녁에 함께 동네를 걸었다.' },
      work('handover-demonstrate', 55, '2053-01-07', 'activity')],
    text: ['은퇴를 앞두고 오랫동안 만난 사람과 평일 저녁에 동네를 걸었다.', CAREER_INTERLUDE.demonstrate],
    art: ['weekend.webp', 'demonstrate.webp'],
  },
  {
    label: '지출을 계획하고 마지막 날 파일 공유',
    age: 55, facts: [handover, finalPlan, work('handover-share', 55, '2053-01-07', 'activity')],
    text: ['마지막 월급을 확인하고 은퇴 뒤의 지출 계획을 적었다.', CAREER_INTERLUDE.share],
    art: ['ledger.webp', 'share.webp'],
  },
  {
    label: '인계 약속을 놓치고 은퇴',
    age: 55, facts: [handover, work('handover-missed', 55, '2053-01-07', 'result')],
    text: ['오래 다닌 회사에서 마지막 출근을 앞두고 있었다.', CAREER_INTERLUDE.missed],
    art: ['platform.webp', 'missed.webp'],
  },
  {
    label: '별도 선택 기록 없이 은퇴',
    age: 55, facts: [],
    text: ['오래 다닌 회사에서 마지막 출근을 앞두고 있었다.', '마지막 근무를 마치고 그해에 은퇴했다.'],
    art: ['platform.webp', 'dayOffice.png'],
  },
];

it.each(fixtures)('$label', ({ age, facts, text, art }) => {
  const shots = chapterInterludeShots(age, facts);
  expect(shots.slice(0, 2).map(shot => shot.text)).toEqual(text);
  for (const [index, image] of art.entries()) {
    expect(shots[index]?.still?.endsWith('/' + image)).toBe(true);
    expect(shots[index]?.alt).toBeTruthy();
  }
  expect(shots[2]).toEqual({
    ...chapterInterludeShots(age, [])[2],
    arrival: true,
  });
  expect(chapterInterludeShots(age, [...facts].reverse())).toEqual(shots);
});

it.each([
  {
    label: '사진 모임과 골목 촬영',
    record: fact('photo-walk', 'photo-outing:group', 29, '2026-03-07', 'activity'),
    text: '사진 모임과 골목을 걸으며 가게를 찍었다.',
    image: 'photoGroup.webp',
    alt: '골목 가게를 사진에 담는 사진 모임 사람들',
  },
  {
    label: '주말 집 구경',
    record: fact('home-lease', 'lease-visit:visit', 35, '2032-04-17', 'activity'),
    text: '주말에 다른 집을 직접 둘러봤다.',
    image: 'leaseVisit.webp',
    alt: '둘러본 빈집의 창과 창밖 동네',
  },
  {
    label: '살고 있는 집의 창가 정리',
    record: fact('home-lease', 'lease-midlife:arrange', 45, '2042-04-18', 'activity'),
    text: '살고 있는 집의 창가를 정리하며 지나온 날들을 돌아봤다.',
    image: 'windowSeat.webp',
    alt: '물건을 정돈한 집의 창가',
  },
])('$label 회고에 생활 기록에 맞는 정지화가 나온다', ({ record, text, image, alt }) => {
  const [shot] = chapterInterludeShots(record.age, [record]);
  expect(shot).toMatchObject({ text, alt });
  expect(shot.still?.endsWith('/' + image)).toBe(true);
  expect(shot.motion).toBeUndefined();
});

it('예전·미래 장의 결과를 재생하지 않고 선행의 나이, 이야기, 날짜를 모두 검증한다', () => {
  const quote = relation('housing-follow-up-quote', 45, '2042-04-04');
  const unmatched = [
    relation('housing-view', 45, '2042-04-08'),
    relation('housing-view', 55, '2042-04-03'),
    { ...relation('housing-view', 45, '2042-04-03'), storyId: 'household' },
  ];
  expect(chapterInterludeShots(45, [...april, ...unmatched, quote])[0].text).toBe('계속 만나면서 함께 살 집을 알아보기로 했다.');
  expect(chapterInterludeShots(45, [...april, ...unmatched.slice(1), quote])[0].text).toBe('집 계약을 갱신할 때가 됐다. 우리는 앞으로도 계속 만나기로 했다.');
  expect(chapterInterludeShots(35, [rent, care, handover])).toEqual(chapterInterludeShots(35, []));
  const early = relation('reunion-yes', 35, '2032-01-15', 'activity');
  expect(chapterInterludeShots(35, [early, relation('weekend-yes', 35, '2032-01-14', 'activity')])).toEqual(chapterInterludeShots(35, []));
});

it('나중에 발생한 결과와 다른 생활 영역을 고르고, 같은 날짜는 기록 입력 순서에 영향을 받지 않는다', () => {
  const contact = relation('weekend-yes', 29, '2026-01-17', 'activity');
  const dinner = fact('coworker-dinner', 'coworker-dinner-message:reply', 29, '2026-01-16');
  expect(chapterInterludeShots(29, [contact, dinner, rent]).slice(0, 2).map(s => s.text)).toEqual(fixtures[2]!.text);

  const revision = work('revise-alone', 45, '2042-05-20');
  const duplicate = { ...revision, date: '2042-06-11' };
  expect(chapterInterludeShots(45, [duplicate, care, revision]).slice(0, 2).map(s => s.text)).toEqual([
    '마흔다섯에 가족과 병원에 다녀왔다.', '팀 작업표의 월말 검산 순서를 고쳤다.',
  ]);
  const sameDay = { ...revision, date: care.date };
  expect(chapterInterludeShots(45, [sameDay, care])).toEqual(chapterInterludeShots(45, [care, sameDay]));
});

it('미이행·확정 결과와 단순 수락·선택 사실을 구분한다', () => {
  const familySelection = fact('family-care', 'family-hospital-visit-selection:accompany', 45, care.date);
  expect(chapterInterludeShots(45, [familySelection])).toEqual(chapterInterludeShots(45, []));
  expect(chapterInterludeShots(55, [handover, relation('retirement-walk', 55, '2052-12-25')])).toEqual(chapterInterludeShots(55, []));
  expect(chapterInterludeShots(55, [work('handover-missed', 55, '2053-01-07', 'result')])).toEqual(chapterInterludeShots(55, []));
  expect(chapterInterludeShots(45, [...viewing, relation('housing-follow-up-missed', 45, '2042-05-01', 'result')])[0].text)
    .toBe('함께 살 집을 알아보기로 했지만, 집에 대한 결정을 내리지 못했다.');
  // life-v3 판의 놓침 기록 글(대본 9 나1)은 컷도 같은 문장이다
  const v3Missed = { ...relation('housing-follow-up-missed', 45, '2042-05-01', 'result'),
    text: '함께 살 집은 정하지 못했다. 계약은 각자 집으로 이어졌다.' };
  expect(chapterInterludeShots(45, [...viewing, v3Missed])[0].text)
    .toBe('함께 살 집은 정하지 못했다. 계약은 각자 집으로 이어졌다.');
});

it('혼자 한 계약 갱신과 관계의 결과를 별개로 보여 준다', () => {
  const shots = chapterInterludeShots(45, [...dated, relation('april-end', 45, '2042-04-02'),
    relation('housing-apart', 45, '2042-04-03')]);
  expect(shots.slice(0, 2).map(s => s.text)).toEqual([
    '앞으로 어떻게 지낼지 이야기를 나누고 서로의 관계를 마쳤다.', '지금 살고 있는 집의 계약을 갱신했다.',
  ]);
});

it('이전 진료에서 시작된 가족 연락과 이웃 관계를 다음 장의 활동보다 먼저 보여 준다', () => {
  const neighbor = fact('neighbor', 'neighbor-introduction:exchange', 55, '2052-10-14', 'result');
  const familyReply = fact('family-care', 'family-check-in:reply', 55, '2052-09-09', 'activity');
  const futureMeeting = fact('neighbor', 'neighbor-meeting:meet', 67, '2064-11-25', 'activity');
  const legacyHousing = fact('housing', 'housing-2', 35, '2033-01-11');
  const shots = chapterInterludeShots(55, [neighbor, familyReply, sharedCare, legacyHousing, futureMeeting]);
  expect(shots.slice(0, 2).map(s => s.text)).toEqual([
    '다시 온 연락에 가족과 안부를 나눴다.', '복도에서 만난 이웃과 연락처를 주고받았다.',
  ]);
});

it('새 아침은 각 나이의 도착 장면을 사용하고 은퇴 기본방은 정지 그림과 모션도 제공한다', () => {
  expect(chapterInterludeShots(29, [])[2]).toEqual({ text: '몇 해가 지나 서른다섯의 아침을 맞았다.', arrival: true });
  expect(chapterInterludeShots(35, [])[2]).toEqual({ text: '시간이 흘러 마흔다섯의 아침이 왔다.', arrival: true });
  expect(chapterInterludeShots(45, [])[2]).toEqual({ text: '몇 해가 더 지나 쉰다섯의 아침을 맞았다.', arrival: true });
  expect(chapterInterludeShots(55, [])[2]).toMatchObject({
    text: '예순일곱의 아침이다. 이제 평일 아침이 내 시간이다.',
    arrival: true,
    still: expect.stringMatching(/\/retire\.webp$/),
    motion: expect.stringMatching(/\/retire-motion\.webp$/),
  });
});

it('같은 날 기록된 주거 선택은 선행의 교제 유지 컷을 명시적으로 대체한다', () => {
  const sameDayPlan = relation('housing-view', 45, '2042-04-02');
  const shots = chapterInterludeShots(45, [...april, sameDayPlan, care]);
  expect(shots.slice(0, 2).map(s => s.text)).toEqual([
    '계속 만나면서 함께 살 집을 알아보기로 했다.', '마흔다섯에 가족과 병원에 다녀왔다.',
  ]);
});

it('인계 구좌 앞으로 날짜순 배치할 수 있는 다른 결과를 고르고, 없으면 중립 컷을 채운다', () => {
  const result = work('handover-share', 55, '2053-01-07', 'activity');
  const laterPlan = { ...finalPlan, date: '2053-01-08' };
  const neighbor = fact('neighbor', 'neighbor-introduction:exchange', 55, '2052-10-14', 'result');
  expect(chapterInterludeShots(55, [result, handover, laterPlan, neighbor]).slice(0, 2).map(s => s.text)).toEqual([
    '복도에서 만난 이웃과 연락처를 주고받았다.', CAREER_INTERLUDE.share,
  ]);
  expect(chapterInterludeShots(55, [result, handover, laterPlan]).slice(0, 2).map(s => s.text)).toEqual([
    '오래 다닌 회사에서 마지막 출근을 앞두고 있었다.', CAREER_INTERLUDE.share,
  ]);
  expect(chapterInterludeShots(55, [result, handover, { ...finalPlan, date: result.date }])[0].text)
    .toBe('마지막 월급을 확인하고 은퇴 뒤의 지출 계획을 적었다.');
});

it('계좌나 잔액만 확인한 기록은 회고 컷을 바꾸지 않는다', () => {
  expect(chapterInterludeShots(45, [household('book-and-account:check', 45, '2042-09-08')]))
    .toEqual(chapterInterludeShots(45, []));
  expect(chapterInterludeShots(55, [household('last-pay:check', 55, '2052-12-25')]))
    .toEqual(chapterInterludeShots(55, []));
});
