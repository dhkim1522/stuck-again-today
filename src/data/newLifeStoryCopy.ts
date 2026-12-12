/**
 * 새 이야기 카드의 문구와 확정 기록.
 * 주말 약속은 신청과 실제 참석을 별개로 저장한다.
 */
export const NEW_LIFE_CARDS = {
  'photo-invitation': {
    age: 29, story: 'photo-walk', start: { date: '02-19' }, minute: 18 * 60, days: 5,
    title: '골목 사진 한 장',
    text: '퇴근길에 자주 지나던 가게 앞에 사진 모임 안내가 붙어 있다. 3월의 한 토요일, 각자 휴대폰으로 동네를 찍는다고 한다.',
    art: 'photo-story',
    choices: {
      plan: { label: '토요일에 찍으러 간다', fact: '토요일에 동네 사진을 찍으러 가기로 했다.' },
      rest: { label: '이번에는 쉰다', fact: '사진 모임 안내를 보고 이번에는 쉬기로 했다.' },
    },
  },
  'photo-outing': {
    age: 29, story: 'photo-walk', start: { weekendAfter: '03-01' }, minute: 7 * 60, days: 0,
    untilMinute: 20 * 60, title: '토요일의 사진',
    text: '가게 앞에서 골목을 향해 휴대폰을 든다. 안내에 적힌 모임 사람들과 걸어도, 혼자 찍어도 된다.',
    art: 'photo-story', weekend: true, appointment: true, requires: ['photo-invitation:plan'],
    warning: '이번 주말에 동네 사진을 찍기로 했어요.',
    missed: '사진을 찍으러 가지 못한 채 토요일이 지나갔다.',
    choices: {
      solo: { label: '혼자 골목을 찍는다', fact: '토요일에 혼자 골목과 가게를 사진으로 남겼다.', kind: 'activity', minutes: 60, place: 'photo-solo' },
      group: { label: '모임과 함께 걷는다', fact: '토요일에 사진 모임과 골목을 걸으며 가게를 찍었다.', kind: 'activity', minutes: 60, place: 'photo-group' },
      rest: { label: '집에서 쉰다', fact: '사진을 찍으러 가기로 했던 토요일에 집에서 쉬었다.', place: 'photo-rest' },
    },
  },
  'photo-return': {
    age: 35, story: 'photo-walk', start: { date: '03-08' }, minute: 18 * 60, days: 5,
    title: '달라진 골목',
    text: '동네를 지나다 예전 사진 모임 안내가 붙었던 자리를 본다. 그 앞의 가게 간판이 바뀌어 있다.',
    art: 'photo-story', requires: ['photo-invitation:plan', 'photo-invitation:rest'],
    choices: {
      shoot: { label: '지금의 골목을 찍는다', fact: '서른다섯에 달라진 동네 골목을 사진으로 남겼다.', kind: 'activity', minutes: 15 },
      pass: { label: '바라보고 지나간다', fact: '달라진 골목을 바라보고 집으로 돌아갔다.' },
    },
  },
  'photo-closing': {
    age: 45, story: 'photo-walk', start: { date: '05-08' }, minute: 18 * 60, days: 5,
    title: '가게 앞의 안내문',
    text: '동네 가게 유리에 곧 문을 닫는다는 안내문이 붙었다. 익숙한 골목이 달라지기 전에 잠시 발걸음을 멈춘다.',
    art: 'photo-story', requires: ['photo-outing:solo', 'photo-outing:group', 'photo-return:shoot'],
    choices: {
      shoot: { label: '가게를 사진에 담는다', fact: '문을 닫기 전, 동네 가게를 사진으로 남겼다.', kind: 'activity', minutes: 15 },
      look: { label: '가만히 바라본다', fact: '곧 문을 닫는 동네 가게 앞에 잠시 섰다.' },
    },
  },
  'photo-last-commute': {
    age: 55, story: 'photo-walk', start: { beforeDeadline: 12 }, minute: 18 * 60, days: 5,
    title: '마지막 출근길의 골목',
    text: '은퇴를 앞둔 출근길에 익숙한 골목 쪽으로 시선이 간다. 오래전 휴대폰을 들고 멈췄던 자리다.',
    art: 'photo-story', requires: ['photo-outing:solo', 'photo-outing:group', 'photo-return:shoot'],
    choices: {
      shoot: { label: '한 장 더 찍는다', fact: '마지막 출근을 앞두고 익숙한 골목을 다시 사진에 담았다.', kind: 'activity', minutes: 15 },
      pass: { label: '눈으로 담는다', fact: '마지막 출근을 앞두고 익숙한 골목을 바라봤다.' },
    },
  },
  'photo-old-place': {
    age: 67, story: 'photo-walk', start: { date: '10-08' }, minute: 9 * 60, days: 5,
    title: '처음 걸었던 자리',
    text: '휴대폰을 정리하다 예전에 남긴 동네 사진을 발견한다. 지금의 골목은 어떤 모습일까.',
    art: 'photo-story', requires: ['photo-outing:solo', 'photo-outing:group', 'photo-return:shoot'],
    choices: {
      revisit: { label: '골목에 다시 가서 사진을 찍는다', fact: '예전 사진을 찍었던 골목에서 한 장을 더 찍고 두 사진을 나란히 봤다.', kind: 'activity', minutes: 60 },
      look: { label: '사진을 더 살펴본다', fact: '예전에 찍어 둔 동네 사진을 천천히 살펴봤다.', kind: 'activity', minutes: 15 },
    },
  },
  'lease-visit': {
    age: 35, story: 'home-lease', start: { weekendAfter: '04-17' }, minute: 7 * 60, days: 0,
    untilMinute: 20 * 60, title: '주말에 볼 집',
    text: '살던 집의 계약을 살펴보다 다른 집도 보기로 했다. 방의 창과 동네를 직접 보고 결정할 수 있다.',
    art: 'lease-story', weekend: true, appointment: true, requires: ['household-renewal:view'],
    warning: '이번 주말에 집을 보러 가기로 했어요.',
    missed: '집을 보러 가기로 한 주말은 그대로 지나갔다.',
    choices: {
      visit: { label: '집을 보러 간다', fact: '주말에 다른 집을 직접 둘러봤다.', kind: 'activity', minutes: 60, place: 'lease-visit' },
      rest: { label: '집에서 쉰다', fact: '집을 보러 가기로 했던 주말에 집에서 쉬었다.', place: 'lease-rest' },
    },
  },
  'lease-contract': {
    age: 35, story: 'home-lease', start: { date: '04-20' }, minute: 18 * 60, days: 8,
    title: '집을 보고 난 뒤',
    text: '둘러본 집의 계약 조건을 다시 확인한다. 이사를 결정할지, 지금 집에 남을지 고른다.',
    art: 'lease-story', requires: ['lease-visit:visit'],
    missed: '집을 둘러봤지만 이사할지 결정하지 못했다.',
    choices: {
      move: { label: '새 집으로 이사한다', fact: '집을 둘러본 뒤 이사를 결정하고 새 집의 계약을 확정했다.' },
      stay: { label: '지금 집에 남는다', fact: '다른 집을 둘러본 뒤 지금 집을 유지하기로 했다.' },
    },
  },
  'lease-midlife': {
    age: 45, story: 'home-lease', start: { date: '04-18' }, minute: 18 * 60, days: 5,
    title: '창가의 자리',
    text: '집 창가에 놓아 둔 물건을 정리한다. 계약서를 다시 꺼낼 때마다 그 집을 고르던 날이 떠오른다.',
    art: 'lease-story', requires: ['lease-contract:move', 'lease-contract:stay', 'lease-contract:missed', 'lease-visit:missed', 'lease-visit:rest', 'household-renewal:keep', 'household-renewal:inspect'],
    choices: {
      arrange: { label: '창가를 정리한다', fact: '집 창가를 정리하며 그곳에서 지낸 날들을 돌아봤다.', kind: 'activity', minutes: 30 },
      leave: { label: '그대로 둔다', fact: '창가를 바라보고 물건을 그대로 두었다.' },
    },
  },
  'lease-retirement': {
    age: 55, story: 'home-lease', start: { date: '10-22' }, minute: 18 * 60, days: 5,
    title: '집에서 맞을 아침',
    text: '마지막 출근을 앞두고 집 안을 둘러본다. 곧 이 창가에서 평일 아침을 맞을 시간이 생긴다.',
    art: 'lease-story', requires: ['lease-contract:move', 'lease-contract:stay', 'lease-contract:missed', 'lease-visit:missed', 'lease-visit:rest', 'household-renewal:keep', 'household-renewal:inspect'],
    choices: {
      tidy: { label: '자리를 정돈한다', fact: '은퇴 뒤 아침을 떠올리며 집 안의 자리를 정돈했다.', kind: 'activity', minutes: 30 },
      wait: { label: '천천히 생각한다', fact: '은퇴 뒤 집에서 보낼 아침을 천천히 생각했다.' },
    },
  },
  'lease-morning': {
    age: 67, story: 'home-lease', start: { date: '09-20' }, minute: 9 * 60, days: 5,
    title: '이 집의 오전',
    text: '창가로 햇빛이 들어온다. 오늘은 서두를 일 없이 집 안의 물건을 한 번 둘러본다.',
    art: 'lease-story', requires: ['lease-contract:move', 'lease-contract:stay', 'lease-contract:missed', 'lease-visit:missed', 'lease-visit:rest', 'household-renewal:keep', 'household-renewal:inspect'],
    choices: {
      remember: { label: '계약서를 꺼내 본다', fact: '오래된 집 계약서를 꺼내 보고 그때의 결정을 떠올렸다.', kind: 'activity', minutes: 15 },
      tea: { label: '창가에서 차를 마신다', fact: '익숙한 집의 창가에서 천천히 차를 마셨다.', kind: 'activity', minutes: 15 },
    },
  },
  'dinner-reconnect': {
    age: 35, story: 'coworker-dinner', person: 'first-day-coworker',
    start: { date: '05-09' }, minute: 18 * 60, days: 5, requires: ['coworker-dinner:attended'],
    title: '동기에게 온 연락',
    text: '예전에 같이 저녁을 먹었던 동기에게 연락이 온다. 그날 불판 사진을 아직 가지고 있느냐고 묻는다.',
    art: 'dinner-story',
    choices: {
      reply: { label: '안부를 보낸다', fact: '예전에 같이 저녁을 먹은 동기와 오랜만에 안부를 나눴다.' },
      read: { label: '읽고 넘긴다', fact: '예전에 같이 저녁을 먹은 동기의 연락을 읽어 뒀다.' },
    },
  },
  'dinner-midlife': {
    age: 45, story: 'coworker-dinner', person: 'first-day-coworker',
    start: { date: '07-12' }, minute: 18 * 60, days: 5,
    title: '오래된 저녁 사진',
    text: '휴대폰에서 오래전 함께 먹었던 저녁 사진이 나온다. 사진 속 불판이 접시보다 크게 찍혔다.',
    art: 'dinner-story', requires: ['dinner-reconnect:reply'],
    choices: {
      send: { label: '사진을 보내 안부를 묻는다', fact: '동기에게 오래전 저녁 사진을 보내 안부를 물었다.' },
      keep: { label: '사진을 간직한다', fact: '동기와 먹었던 저녁 사진을 휴대폰에 남겨 두었다.' },
    },
  },
  'dinner-retirement': {
    age: 55, story: 'coworker-dinner', person: 'first-day-coworker',
    start: { date: '11-09' }, minute: 18 * 60, days: 5,
    title: '마지막 출근을 앞두고',
    text: '은퇴를 앞두고 오래전 함께 저녁을 먹은 동기가 떠오른다. 그날 앞접시 사진이 아직 휴대폰에 있다.',
    art: 'dinner-story', requires: ['dinner-reconnect:reply'],
    choices: {
      message: { label: '은퇴 소식을 전한다', fact: '함께 저녁을 먹었던 동기에게 은퇴 소식을 전했다.' },
      keep: { label: '조용히 간직한다', fact: '동기와 먹었던 저녁을 떠올리며 사진을 간직했다.' },
    },
  },
  'dinner-later': {
    age: 67, story: 'coworker-dinner', person: 'first-day-coworker',
    start: { date: '06-12' }, minute: 18 * 60, days: 5,
    title: '다시 저녁을 먹을까',
    text: '예전에 저녁을 함께 먹었던 동기에게서 연락이 온다. 오랜만에 식탁에 마주 앉거나 짧게 안부를 전할 수 있다.',
    art: 'dinner-story', requires: ['dinner-retirement:message', 'dinner-midlife:send'],
    choices: {
      meet: { label: '함께 저녁을 먹는다', fact: '오래전 동기와 다시 식탁에 마주 앉아 저녁을 먹었다.', kind: 'activity', minutes: 60, cost: 18_000 },
      message: { label: '안부를 전한다', fact: '오래전 동기에게 짧게 안부를 전했다.' },
      read: { label: '읽고 넘긴다', fact: '오래전 동기의 연락을 읽어 두었다.' },
    },
  },
} as const;

export const NEW_LIFE_INTERLUDE_COPY: Record<string, string> = {
  'photo-outing:solo': '토요일에 혼자 골목을 걸으며 가게를 사진에 담았다.',
  'photo-outing:group': '사진 모임과 골목을 걸으며 가게를 찍었다.',
  'photo-outing:missed': '사진을 찍으러 가지 못한 채 토요일이 지나갔다.',
  'photo-return:shoot': '달라진 골목에 다시 서서 지금의 풍경을 찍었다.',
  'photo-closing:shoot': '문을 닫기 전, 동네 가게를 사진으로 남겼다.',
  'photo-last-commute:shoot': '마지막 출근을 앞두고 익숙한 골목을 다시 사진에 담았다.',
  'lease-visit:visit': '주말에 다른 집을 직접 둘러봤다.',
  'lease-contract:move': '집을 둘러본 뒤 이사를 결정하고 계약을 확정했다.',
  'lease-contract:stay': '다른 집을 둘러본 뒤 지금 집을 유지하기로 했다.',
  'lease-visit:missed': '집을 보러 가기로 했던 주말은 지나갔다.',
  'lease-midlife:arrange': '살고 있는 집의 창가를 정리하며 지나온 날들을 돌아봤다.',
  'lease-retirement:tidy': '은퇴 뒤 아침을 떠올리며 집 안의 자리를 정돈했다.',
  'dinner-reconnect:reply': '예전에 함께 저녁을 먹었던 동기와 오랜만에 안부를 나눴다.',
  'dinner-midlife:send': '동기에게 오래전 저녁 사진을 보내 안부를 물었다.',
  'dinner-retirement:message': '함께 저녁을 먹었던 동기에게 은퇴 소식을 전했다.',
};

export const NEW_LIFE_ENDING_COPY: Record<string, string> = {
  'photo-old-place:revisit': '예전 사진을 찍었던 골목에서 한 장을 더 찍고 두 사진을 나란히 봤다.',
  'photo-old-place:look': '오래전 찍어 둔 동네 사진을 천천히 넘겨 봤다.',
  'lease-morning:remember': '오래된 집 계약서를 꺼내 그때의 결정을 떠올렸다.',
  'lease-morning:tea': '오래 지낸 집의 창가에서 천천히 차를 마셨다.',
  'dinner-later:meet': '오래전 동기와 다시 마주 앉아 함께 저녁을 먹었다.',
  'dinner-later:message': '오래전 함께 저녁을 먹은 동기에게 안부를 전했다.',
};
