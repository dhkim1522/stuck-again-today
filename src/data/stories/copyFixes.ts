/**
 * 1회차 검수 글 고침(대본 `docs/game-2.0/revamp/stories/9-copy-fixes.md`) 중 예전 판(life-v1·v2)과 함께 쓰는 카드의 새 판 글.
 * 원래 카드의 글은 그대로 두고 life-v3 판에만 겹친다(`STORY_CARD_VARIANTS`, `STORY_CLIP_TEXTS`). 기록 ID는 바꾸지 않는다.
 *
 * - 나1 45세 「집을 알아본 뒤」: 카드 글은 `src/data/blindDateCards.ts`(`BLIND_DATE_HOUSING_FOLLOW_UP_V3`), 여기는 그 기록이 고르는 컷이다.
 * - 나2 「가족」을 누나로: 45세 병원, 55세 다시 온 연락, 67세 내 진료 일정과 그 컷.
 */
import type { StoryVariant } from '../lifeStoryBundle.ts';
import { RUNNING_DATING_FACTS } from '../romanceStoryCopy.ts';

/** 옛 연인과 다시 만나기로 한 기록(`src/engine/datingNow.ts`의 RETURNED_AGAIN과 같다) */
const RETURNED_AGAIN = 'returned-again:go';

/** 언제나 맞는 조건. 이 파일의 변형은 life-v3 판에만 쓴다(`STORY_CARD_VARIANTS`는 새 판에서만 읽는다) */
const ALWAYS = { all: [] } as const;
/** 카드가 열리는 날 회사에 다니는 판(`src/engine/lifeStoryBundle.ts` `WORK_STORY`). 직장이 없는 판은 위 글을 그대로 쓴다 */
const AT_WORK = { all: ['@work-story'] } as const;
/** 카드가 열리는 날 회사에 다니지 않는 판 */
const NOT_AT_WORK = { none: ['@work-story'] } as const;

export const COPY_FIX_CARD_VARIANTS: Readonly<Record<string, readonly StoryVariant[]>> = {
  'family-hospital-visit': [{
    when: ALWAYS,
    warning: '오늘 누나의 병원에 같이 갈 수 있어요.',
    text: '누나의 문자다. “오늘 수면 내시경인데 같이 가기로 한 친구가 못 온대. 보호자가 있어야 한다는데, 올 수 있어?”',
    choices: {
      accompany: { selected: '누나의 병원 일정에 함께 가기로 했다.', fact: '누나와 병원에 다녀왔다.' },
      share: { label: '전화로 정한다', selected: '누나와 전화로 누가 갈지 정하기로 했다.', fact: '누나와 통화해 병원에 함께 갈 사람을 정했다.' },
    },
  }, {
    // 3회차 검수 10번: 평일 낮 병원에 다녀온 판이 회사에 다니면 반차를 냈다
    when: AT_WORK,
    choices: { accompany: { fact: '반차를 내고 누나와 병원에 다녀왔다.' } },
  }],
  'family-check-in': [{
    when: ALWAYS,
    text: '휴대폰에 누나의 이름이 뜬다. 이번에는 어떻게 지내는지 묻는 연락이다.',
    choices: {
      reply: { fact: '다시 온 연락에 누나와 안부를 나눴다.' },
      read: { fact: '누나가 보낸 안부를 읽어 뒀다.' },
    },
  }],
  // 3회차 검수 8번: 55세 「마지막 출근길의 골목」은 저녁(18시)에 열린다. 회사에 다니는 판은 퇴근길이다.
  // 직장이 없는 판은 개인판(`PERSONAL_LATE_LIFE_CARDS`) 「익숙한 골목」 그대로다. 기록 글은 바꾸지 않는다
  'photo-last-commute': [{
    when: AT_WORK,
    title: '퇴근길의 골목',
    text: '은퇴를 앞둔 퇴근길에 익숙한 골목 쪽으로 시선이 간다. 오래전 휴대폰을 들고 멈췄던 자리다.',
  }],
  // 3회차 검수 17번: 첫 달리기에서는 이름을 듣지 못했다. 이름이 처음 나오는 카드다
  'running-second-offer': [{
    when: ALWAYS,
    text: '모임에서 나란히 달린 사람의 메시지다. 이름은 지안이라고 했다. 이번에도 같이 달릴 생각이냐고 묻는다.',
  }],
  // 3회차 검수 22번: 개인판(`PERSONAL_LATE_LIFE_CARDS`) 「창가의 자리」는 저녁에 열린다. 아침 볕은 창가의 성질로 쓴다.
  // 회사에 다니는 판의 「집에서 맞을 아침」은 그대로다
  'lease-retirement': [{
    when: NOT_AT_WORK,
    text: '아침이면 볕이 드는 창가다. 쌓인 물건을 옮기면 의자 하나쯤 놓을 수 있겠다.',
  }],
  // 사귀는 지안에게 안부를 전한다고 하면 남처럼 읽힌다. 헤어졌거나 연락만 하는 판은 원래 글 그대로다
  'running-midlife': [{
    when: { any: [...RUNNING_DATING_FACTS, RETURNED_AGAIN] },
    text: '지안과 처음 함께 달리던 길의 벤치가 새로 바뀌었다. 지안에게도 알려 줄까.',
    choices: {
      send: { label: '알려 준다', fact: '지안에게 함께 달리던 길의 벤치가 바뀌었다고 알려 줬다.' },
      defer: { fact: '지안에게 벤치 이야기는 다음에 하기로 했다.' },
    },
  }],
  'family-own-appointment': [{
    when: ALWAYS,
    choices: { ask: { label: '누나에게 부탁한다', fact: '내 진료 일정에 맞춰 누나에게 도움을 부탁했다.' } },
  }],
};

/** 55세 「다시 온 연락」 본문 앞에 붙는 회상(새 판). 예전 판은 `FAMILY_CHECK_IN_MEMORY` */
export const FAMILY_CHECK_IN_MEMORY_V3 = {
  visit: '십 년 전, 함께 병원에 다녀왔다.',
  share: '십 년 전, 누가 병원에 갈지 통화로 정했다.',
};

/** 위 변형과 새 판 소개팅 글이 남긴 기록 → 나이 전환 컷 */
export const COPY_FIX_CLIP_TEXTS: Readonly<Record<string, string>> = {
  '견적을 끝까지 봤다. 살림을 못 줄여 각자 집을 갱신하기로 했다.': '함께 살 집의 견적을 봤다. 살림은 못 줄였고 각자 집을 갱신했다.',
  '집 결정을 미뤘다. 갱신 서류는 각자 집 것으로 한 장씩 썼다.': '함께 살 집은 미뤘다. 갱신 서류는 각자 집 것으로 썼다.',
  // 놓친 판의 기록 글은 `src/engine/blindDateWindows.ts`가 정한다. 그 글이 새 판에서 이 문장이 되면 컷도 같은 문장이다
  '함께 살 집은 정하지 못했다. 계약은 각자 집으로 이어졌다.': '함께 살 집은 정하지 못했다. 계약은 각자 집으로 이어졌다.',
  '누나와 병원에 다녀왔다.': '마흔다섯에 누나와 병원에 다녀왔다.',
  '반차를 내고 누나와 병원에 다녀왔다.': '마흔다섯에 반차를 내고 누나와 병원에 다녀왔다.',
  '누나와 통화해 병원에 함께 갈 사람을 정했다.': '누나와 통화해 병원에 함께 갈 사람을 정했다.',
  '다시 온 연락에 누나와 안부를 나눴다.': '다시 온 연락에 누나와 안부를 나눴다.',
  '누나가 보낸 안부를 읽어 뒀다.': '누나가 보낸 안부를 읽어 뒀다.',
  // 55세 「같이 동네 한 바퀴」를 회사에 다니며 저녁에 걸은 판(`src/data/blindDateCards.ts` BLIND_DATE_RETIREMENT_WALK_EVENING, #50).
  // 기본 컷은 「평일 오전에」다. 회사를 나온 판의 컷은 `earlyRetirement.ts` EARLY_RETIREMENT_CLIP_TEXTS가 고른다.
  // 월급 기록이 없는 판(personal)은 예전 개인판처럼 「은퇴를 앞두고」 없이 기록 글 그대로다
  '은퇴를 앞두고 저녁에 함께 동네를 걸었다.': '은퇴를 앞두고 오랫동안 만난 사람과 평일 저녁에 동네를 걸었다.',
  '약속한 날 저녁에 함께 동네를 걸었다.': '약속한 날 저녁에 함께 동네를 걸었다.',
};
