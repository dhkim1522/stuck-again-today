import { TIME } from './time.ts';
import { WEEKEND_PLACES, type WeekendPlace } from './weekend.ts';

export const RUNNING_STORY = 'romance-running';
export const REUNION_STORY = 'romance-reunion';
export const RUNNING_PERSON = 'jian';
export const REUNION_PERSON = 'haewon';

export const RUNNING_DATING = 'running-relationship:dating';
export const RUNNING_FRIEND = 'running-relationship:friend';
export const RUNNING_ENDED = 'running-reconnect:end';
export const RUNNING_DEFERRED = 'running-relationship:defer';
export const RUNNING_FOLLOW_UP = 'running-relationship-follow-up';
export const RUNNING_FOLLOW_UP_DATING = 'running-relationship-follow-up:dating';
export const RUNNING_FOLLOW_UP_FRIEND = 'running-relationship-follow-up:friend';
export const RUNNING_FOLLOW_UP_ENDED = 'running-relationship-follow-up:end';
export const REUNION_DATING = 'reunion-relationship:dating';
export const REUNION_FRIEND = 'reunion-relationship:friend';
export const REUNION_DISTANCE_FRIEND = 'reunion-distance:friend';
export const REUNION_RELATIONSHIP = 'reunion-relationship';
export const REUNION_RELATIONSHIP_MISSED = 'reunion-relationship:missed';
export const REUNION_RELATIONSHIP_DATE = '10-01';
export const REUNION_DEFERRED = 'reunion-relationship:defer';
export const REUNION_FOLLOW_UP = 'reunion-relationship-follow-up';
export const REUNION_FOLLOW_UP_DATING = 'reunion-relationship-follow-up:dating';
export const REUNION_FOLLOW_UP_FRIEND = 'reunion-relationship-follow-up:friend';
export const REUNION_FOLLOW_UP_ENDED = 'reunion-relationship-follow-up:end';

const running = { story: RUNNING_STORY, person: RUNNING_PERSON, art: 'romance-running' } as const;
const reunion = { story: REUNION_STORY, person: REUNION_PERSON, art: 'romance-reunion' } as const;
export const RUNNING_DATING_FACTS = [RUNNING_DATING, RUNNING_FOLLOW_UP_DATING] as const;
export const REUNION_DATING_FACTS = [REUNION_DATING, REUNION_FOLLOW_UP_DATING] as const;
const runningRelationship = [RUNNING_FRIEND, RUNNING_FOLLOW_UP_FRIEND, ...RUNNING_DATING_FACTS];
const reunionRelationship = [REUNION_FRIEND, REUNION_FOLLOW_UP_FRIEND, REUNION_DISTANCE_FRIEND, ...REUNION_DATING_FACTS];
const runningClosed = [RUNNING_ENDED, RUNNING_FOLLOW_UP_ENDED] as const;
const runningLate = { ...running, requires: runningRelationship, excludes: runningClosed } as const;
const reunionLate = { ...reunion, requires: reunionRelationship, excludes: [REUNION_FOLLOW_UP_ENDED] } as const;

const firstRun = '07-18';
const secondRun = '07-25';
const runningWalk = '08-08';
const wedding = '09-05';
const reunionWalk = '09-12';
const oldWalk = '09-15';
const oldPhotos = '10-13';

const evening = 18 * 60;

/**
 * 「동네에 달리기 모임이 생겼다」(29세 07-13 월 18:00, 첫 달리기 주말 앞 네 거래일)의 날. 그림이 맑은 노을이라
 * 새 판에서 이날은 맑음으로 둔다. 달리기 이야기는 사흘에 밀리지 않아(`STORY_DEFERRALS`에 없음) 한 주 뒤 날짜는 두지 않는다.
 */
export const RUNNING_CLEAR_DATES = ['2026-07-13'] as const;
const contact = { art: 'messages', minute: evening, days: 4 } as const;
const runningDecision = {
  dating: { label: '서로 교제하기로 한다', fact: '지안과 마음을 확인하고 교제를 시작했다.' },
  friend: { label: '친구로 지낸다', fact: '함께 달리던 지안과 친구로 지내기로 했다.' },
} as const;
const reunionDecision = {
  dating: { label: '서로 교제하기로 한다', fact: '오랜 친구 해원과 마음을 확인하고 교제를 시작했다.' },
  friend: { label: '친구로 지낸다', fact: '오래 알고 지낸 해원과 친구로 지내기로 했다.' },
} as const;

export const LEGACY_REUNION_RELATIONSHIP_START = { afterWeekend: reunionWalk } as const;

function weekend(date: string, requires: string, place: WeekendPlace, minutes: number, declined: string, missed: string) {
  const { title, description, result } = WEEKEND_PLACES[place];
  return {
    start: { weekendAfter: date }, minute: TIME.wakeMinute, days: 0, title, text: description,
    appointment: true, requires: [requires], warning: title, missed,
    choices: {
      yes: { label: title, fact: result, kind: 'activity', minutes, place },
      no: { label: '이번에는 가지 않는다', fact: declined },
    },
  } as const;
}

export const ROMANCE_CARDS = {
  'running-offer': {
    ...running, age: 29, start: { beforeWeekend: firstRun }, minute: evening, days: 4, art: 'running-notice',
    title: '동네에 달리기 모임이 생겼다',
    text: '게시판에 주말 아침 함께 달릴 사람을 찾는 글이 붙었다. 천천히 달리는 사람도 환영한단다.',
    missed: '동네 달리기 모임의 첫 안내를 보지 못한 채 주말이 왔다.',
    choices: {
      yes: { label: '가 보기로 한다', fact: '토요일에 동네 달리기 모임에 가 보기로 했다.' },
      no: { label: '이번에는 쉰다', fact: '동네 달리기 모임에 이번에는 가지 않기로 했다.' },
    },
  },
  'running-first-run': {
    ...running, age: 29, ...weekend(firstRun, 'running-offer:yes', 'running-first-run', 60,
      '첫 달리기 모임 대신 다른 주말 활동을 골랐다.', '달리기 모임에 가기로 했지만 첫 주말은 지나갔다.'),
  },
  'running-second-offer': {
    ...running, ...contact, age: 29, start: { beforeWeekend: secondRun },
    title: '다음 주에도 달릴까',
    text: '지난번에 나란히 달렸던 지안이 이번에도 같이 달릴 생각이냐고 묻는다.',
    requires: ['running-first-run:yes'],
    missed: '지안이 보낸 다음 달리기 제안에 답하지 못했다.',
    choices: {
      yes: { label: '다시 가기로 한다', fact: '다음 주말에도 지안과 달리기로 했다.' },
      no: { label: '이번에는 쉰다', fact: '지안에게 이번 주말은 쉬겠다고 답했다.' },
    },
  },
  'running-second-run': {
    ...running, age: 29, ...weekend(secondRun, 'running-second-offer:yes', 'running-second-run', 60,
      '지안과 달리기로 했던 주말에 다른 활동을 골랐다.', '지안과 다시 달리기로 한 주말이 지나갔다.'),
  },
  'running-schedule': {
    ...running, ...contact, age: 29, start: { afterWeekend: secondRun }, booking: runningWalk,
    title: '시간을 맞춰 볼까',
    text: '다음 주말에 지안과 달리려던 참에 야근 일정이 잡혔다. 지안이 그날은 쉬고, 그다음 주말에 천천히 걷자고 한다.',
    requires: ['running-second-run:yes'],
    missed: '지안과 산책할 날짜를 정하지 못했다.',
    choices: {
      yes: { label: '다른 날을 정한다', fact: '야근 일정이 있는 주말을 피해 지안과 걷기로 했다.' },
      no: { label: '안부만 전한다', fact: '지안에게 안부를 전하고 이번에는 만날 날짜를 잡지 않았다.' },
    },
  },
  'running-walk': {
    ...running, age: 29, ...weekend(runningWalk, 'running-schedule:yes', 'running-walk', 60,
      '지안과 걷기로 했던 주말에 다른 활동을 골랐다.', '지안과 걷기로 한 주말이 지나갔다.'),
    art: 'park',
  },
  'running-relationship': {
    ...running, ...contact, age: 29, start: { afterWeekend: runningWalk },
    title: '지안과 앞으로 어떻게 지낼까',
    text: '함께 걷고 돌아온 뒤, 지안에게서 앞으로도 자주 만나고 싶다는 연락이 왔다.',
    requires: ['running-walk:yes'],
    missed: '지안과 앞으로 어떻게 지낼지 답하지 못했다.',
    choices: {
      ...runningDecision,
      defer: { label: '지금은 생각해 본다', fact: '지안에게 마음을 정리할 시간이 필요하다며 다음에 다시 이야기하자고 말했다.' },
    },
  },
  [RUNNING_FOLLOW_UP]: {
    ...running, ...contact, age: 29, start: { date: '08-24' }, days: 8,
    title: '공원 길을 떠올리며',
    text: '지안이 함께 달리고 걷던 공원 길이 생각난다며 연락했다. 지난번에 미룬 이야기를 다시 꺼내 볼까.',
    requires: [RUNNING_DEFERRED],
    missed: '지안과 미뤄 둔 이야기를 다시 나눌 기회를 놓쳤다.',
    choices: {
      ...runningDecision,
      end: { label: '여기까지만 한다', fact: '지안과 앞으로의 관계를 더 이어 가지 않기로 했다.' },
    },
  },
  'running-reconnect': {
    ...running, ...contact, age: 35, start: { date: '06-15' },
    title: '지안의 안부',
    text: '지안이 예전에 함께 뛰던 공원 길을 지나갔다며 안부를 묻는다.',
    requires: ['running-second-run:yes'],
    excludes: runningClosed,
    missed: '오랜만에 안부를 물어 온 지안에게 답하지 못했다.',
    choices: {
      reply: { label: '답장을 보낸다', fact: '예전에 함께 달렸던 지안에게 답장을 보냈다.', kind: 'activity' },
      pass: { label: '이번에는 답하지 않는다', fact: '지안이 전한 안부를 읽어 뒀다.' },
      end: { label: '교제를 정리한다', fact: '지안과 이야기를 나누고 교제를 마무리했다.', requires: RUNNING_DATING_FACTS },
    },
  },
  'running-midlife': {
    ...runningLate, ...contact, age: 45, start: { date: '07-06' },
    title: '공원 벤치에서 지안 생각',
    text: '예전에 함께 달리던 길의 벤치가 새로 바뀌었다. 지안에게도 알려 줄까.',
    missed: '지안에게 공원 벤치 이야기를 전할 기회가 지나갔다.',
    choices: {
      send: { label: '안부를 전한다', fact: '바뀐 공원 벤치 이야기를 꺼내며 지안에게 안부를 전했다.', kind: 'activity' },
      defer: { label: '다음에 한다', fact: '지안에게 전하려던 안부는 다음으로 미뤘다.' },
    },
  },
  'running-retirement': {
    ...runningLate, ...contact, age: 55, start: { payday: 'last' }, minute: 18 * 60 + 15, days: 3,
    title: '지안에게 전할 소식',
    text: '마지막 월급이 들어왔다. 지안에게 은퇴를 앞뒀다는 이야기를 전할까.',
    choices: {
      send: { label: '은퇴 소식을 전한다', fact: '지안에게 마지막 월급을 받았다고 전했다.', kind: 'activity' },
      defer: { label: '다음에 한다', fact: '지안에게 은퇴 소식을 전하는 일은 다음으로 미뤘다.' },
    },
  },
  'running-old-offer': {
    ...runningLate, ...contact, age: 67, start: { beforeWeekend: oldWalk }, minute: 9 * 60, art: 'messages-home',
    title: '지안과 예전 공원 길을 걸을까',
    text: '지안이 토요일에 예전 공원 입구에서 만나 천천히 걷자고 한다.',
    missed: '지안과 공원을 걸을지 답하지 못했다.',
    choices: {
      yes: { label: '함께 걷기로 한다', fact: '토요일에 지안과 예전 공원 길을 걷기로 했다.' },
      no: { label: '이번에는 쉰다', fact: '지안과의 공원 산책은 이번에 사양했다.' },
    },
  },
  'running-old-walk': {
    ...running, age: 67, ...weekend(oldWalk, 'running-old-offer:yes', 'running-old-walk', 60,
      '지안과 공원을 걷기로 했던 주말에 다른 활동을 골랐다.', '지안과 예전 공원 길을 걷기로 한 주말이 지나갔다.'),
  },
  'reunion-offer': {
    ...reunion, age: 35, start: { beforeWeekend: wedding }, minute: evening, days: 4, art: 'reunion-invite',
    title: '동기의 결혼식 초대',
    text: '오랜만에 동기에게 청첩장을 받았다. 이번 주말, 예전에 알던 얼굴들도 온다고 한다.',
    missed: '동기의 청첩장에 답하지 못한 채 결혼식 날이 왔다.',
    choices: {
      yes: { label: '가 보기로 한다', fact: '동기의 결혼식에 가 보기로 했다.' },
      no: { label: '마음만 전한다', fact: '동기에게 축하 인사만 전하기로 했다.' },
    },
  },
  'reunion-wedding': {
    ...reunion, age: 35, ...weekend(wedding, 'reunion-offer:yes', 'reunion-wedding', 120,
      '동기의 결혼식 대신 다른 주말 활동을 골랐다.', '가기로 했던 동기의 결혼식 날이 지나갔다.'),
  },
  'reunion-contact': {
    ...reunion, ...contact, age: 35, start: { beforeWeekend: reunionWalk },
    title: '그때 못 한 이야기가 있다',
    text: '결혼식에서 다시 만난 해원에게 연락이 왔다. 토요일에 천천히 걸으며 얘기하자고 한다.',
    requires: ['reunion-wedding:yes'],
    missed: '해원이 보낸 산책 제안에 답하지 못했다.',
    choices: {
      yes: { label: '함께 걷기로 한다', fact: '토요일에 해원과 만나 걷기로 했다.' },
      no: { label: '안부만 나눈다', fact: '해원과 안부를 나누고 이번에는 만날 날짜를 잡지 않았다.' },
    },
  },
  'reunion-walk': {
    ...reunion, age: 35, ...weekend(reunionWalk, 'reunion-contact:yes', 'reunion-walk', 60,
      '해원과 걷기로 했던 주말에 다른 활동을 골랐다.', '해원과 걷기로 한 주말이 지나갔다.'),
    art: 'park',
  },
  'reunion-distance': {
    ...reunion, ...contact, age: 35, start: { afterWeekend: reunionWalk },
    title: '다른 도시에서 온 제안',
    text: '해원이 다른 도시에서 일할 기회를 받았다. 어떻게 할지 고민 중이지만 앞으로도 연락하고 싶다고 한다.',
    requires: ['reunion-walk:yes'],
    missed: '해원과 앞으로 어떤 식으로 연락할지 이야기하지 못했다.',
    choices: {
      yes: { label: '서로 연락을 이어 간다', fact: '어느 도시에 있든 해원과 서로 시간을 맞춰 연락해 보기로 했다.' },
      friend: { label: '가끔 안부를 나눈다', fact: '오랜 친구 해원과 가끔 안부를 나누며 지내기로 했다.' },
    },
  },
  [REUNION_RELATIONSHIP]: {
    ...reunion, ...contact, age: 35, start: { date: REUNION_RELATIONSHIP_DATE }, days: 8,
    title: '멀어져도 이어 가고 싶다',
    text: '해원이 어느 곳에 있더라도 서로 시간을 맞춰 보고 싶다고 한다. 해원과 앞으로 어떻게 지낼지 이야기해 볼까.',
    requires: ['reunion-distance:yes'],
    missed: '해원과 앞으로 어떻게 지낼지 답하지 못했다.',
    choices: {
      ...reunionDecision,
      defer: { label: '지금은 생각해 본다', fact: '해원에게 마음을 정리할 시간이 필요하다며 다음에 다시 이야기하자고 말했다.' },
    },
  },
  [REUNION_FOLLOW_UP]: {
    ...reunion, ...contact, age: 35, start: { date: '10-25' }, days: 8,
    title: '해원에게서 다시 온 연락',
    text: '해원이 일자리 제안을 아직 고민하고 있다며 연락했다. 서로 시간을 맞춰 보기로 했었다. 지난번에 미룬 이야기를 다시 꺼내 볼까.',
    requires: [REUNION_DEFERRED],
    missed: '해원과 미뤄 둔 이야기를 다시 나눌 기회를 놓쳤다.',
    choices: {
      ...reunionDecision,
      end: { label: '여기까지만 한다', fact: '해원과 앞으로의 관계를 더 이어 가지 않기로 했다.' },
    },
  },
  'reunion-midlife': {
    ...reunionLate, ...contact, age: 45, start: { date: '09-21' },
    title: '해원에게 동기 모임 소식을 전할까',
    text: '예전 동기들이 모인다는 소식을 들었다. 해원이 알면 반가워할 이름도 보인다.',
    missed: '해원에게 동기 모임 소식을 전할 기회가 지나갔다.',
    choices: {
      send: { label: '안부를 전한다', fact: '동기 모임 이야기를 꺼내며 해원에게 안부를 전했다.', kind: 'activity' },
      defer: { label: '다음에 한다', fact: '해원에게 전하려던 동기 모임 이야기는 다음으로 미뤘다.' },
    },
  },
  'reunion-retirement': {
    ...reunionLate, ...contact, age: 55, start: { payday: 'last' }, minute: evening + 30, days: 3,
    title: '해원에게 전할 소식',
    text: '마지막 월급이 들어왔다. 예전에 서로의 일 이야기를 나눴던 해원이 떠오른다.',
    choices: {
      send: { label: '마지막 월급 소식을 전한다', fact: '해원에게 마지막 월급을 받았다고 전했다.', kind: 'activity' },
      defer: { label: '다음에 한다', fact: '해원에게 은퇴 소식을 전하는 일은 다음으로 미뤘다.' },
    },
  },
  'reunion-old-offer': {
    ...reunionLate, ...contact, age: 67, start: { beforeWeekend: oldPhotos }, minute: 9 * 60, art: 'messages-home',
    title: '해원과 오래된 사진을 볼까',
    text: '해원이 그날 결혼식 사진을 다시 찾았다. 토요일에 만나 사진 속 사람들 이름을 맞혀 보자고 한다.',
    missed: '해원과 오래된 사진을 함께 볼지 답하지 못했다.',
    choices: {
      yes: { label: '같이 보기로 한다', fact: '토요일에 해원과 오래된 사진을 함께 보기로 했다.' },
      no: { label: '이번에는 사양한다', fact: '해원과 오래된 사진을 함께 보는 약속은 이번에 사양했다.' },
    },
  },
  'reunion-old-photos': {
    ...reunion, age: 67, ...weekend(oldPhotos, 'reunion-old-offer:yes', 'reunion-old-photos', 60,
      '해원과 사진을 보기로 했던 주말에 다른 활동을 골랐다.', '해원과 오래된 사진을 보기로 한 주말이 지나갔다.'),
    art: 'reunion-old-photos',
  },
} as const;

export const ROMANCE_FOLLOW_UP_INTERLUDE_COPY = {
  [RUNNING_FOLLOW_UP_DATING]: '지안과 미뤄 둔 이야기를 다시 나누고 교제를 시작했다.',
  [RUNNING_FOLLOW_UP_FRIEND]: '지안과 미뤄 둔 이야기를 나누고 친구로 지내기로 했다.',
  [RUNNING_FOLLOW_UP_ENDED]: '지안과 미뤄 둔 이야기를 나누고 관계는 여기까지로 했다.',
  [REUNION_FOLLOW_UP_DATING]: '해원과 미뤄 둔 이야기를 다시 나누고 교제를 시작했다.',
  [REUNION_FOLLOW_UP_FRIEND]: '해원과 미뤄 둔 이야기를 나누고 친구로 지내기로 했다.',
  [REUNION_FOLLOW_UP_ENDED]: '해원과 미뤄 둔 이야기를 나누고 관계는 여기까지로 했다.',
} as const;

export const ROMANCE_ENDING_COPY = {
  'running-old-walk:yes': '지안과 다시 걸은 공원 길이 떠오른다. 이제는 쉬어 갈 벤치도 서로 먼저 알아본다.',
  'reunion-old-photos:yes': '해원과 오래된 사진을 들여다봤다. 사진 속에서 먼저 웃기 시작한 사람이 누구였는지는 아직도 의견이 다르다.',
} as const;
