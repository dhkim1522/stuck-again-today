import handoverArt from '../assets/events/lifeBills.jpg';
import messageArt from '../assets/events/lifeMessages.jpg';
import type { CareerChoice, CareerContactChoice, CareerOutcome, CareerStep } from '../engine/careerStory.ts';

export const CAREER_RETIREMENT_TEXT = (employer: string) => `${employer}에서 마지막 근무를 마치고 은퇴했다.`;
export const CAREER_TRANSITION_COPY = {
  switch: (previous: string, current: string) => `${previous}에서의 일을 마치고 ${current}에서 일했다.`,
  return: (current: string) => `${current}에 입사해 다시 일하기 시작했다.`,
  resign: (previous: string) => `${previous}에서 퇴사했다.`,
  salary: (work: string, amount: string) => `${work} 월 실수령 ${amount}원.`,
  investor: '주식 투자에 전념하기로 했다.',
  scout: (employer: string) => `${employer}에서 함께 일하자는 연락을 받았다.`,
  scoutAccepted: (employer: string) => `${employer}의 스카우트 제안을 수락했다.`,
  scoutDeclined: (employer: string) => `${employer}의 스카우트 제안을 거절했다.`,
  scoutExpired: (employer: string) => `${employer}의 스카우트 제안에 답하지 않고 기한을 넘겼다.`,
} as const;

export const CAREER_HANDOVER_CANCELLED_TEXT = '회사를 떠나면서 잡아 둔 인계 일정도 취소됐다.';
export const CAREER_HANDOVER_TITLE = '후배에게 월말 검산 인계';
export const CAREER_HANDOVER_WARNING = '오늘 17시에 후배에게 월말 검산을 인계하기로 했어요. 넘기면 팀이 기존 자료로 마무리해요.';
export const CAREER_CURRENT_OWNER_TITLE = '담당자에게 월말 검산 인계';
export const CAREER_CURRENT_OWNER_WARNING = '오늘 17시에 담당자에게 월말 검산을 인계하기로 했어요. 넘기면 팀이 기존 자료로 마무리해요.';

export const CAREER_HANDOVER_RESULTS = {
  demonstrate: '후배가 옆자리에서 검산하는 동안 막힌 셀을 짚어 주었다.',
  share: '최신 파일을 팀 폴더에 올리고 후배가 그 자리에서 열어 봤다.',
  missed: '약속한 인계는 하지 못했다. 팀이 기존 공유본과 작업표로 마무리했다.',
} satisfies Record<CareerOutcome, string>;

export const CAREER_CONTACT_MESSAGES = {
  demonstrate: '검산을 인계받은 담당자에게 연락이 왔다. “그때 같이 보던 표, 아직 쓰고 있어요.”',
  share: '파일을 인계받은 담당자가 작업표 사진을 보냈다. 함께 열어 봤던 검산표에 새 확인 표시가 보인다.',
  missed: '인계 시간을 잡았던 담당자에게 연락이 왔다. “요즘 아침은 어떻게 보내세요?”',
} satisfies Record<CareerOutcome, string>;

export const CAREER_COWORKER_CONTACT_MESSAGES = {
  demonstrate: '월말 표를 맡았던 후배에게 연락이 왔다. “마지막 날 같이 보던 표, 아직 쓰고 있어요.”',
  share: '월말 표를 맡았던 후배가 작업표 사진을 보냈다. 마지막 날 함께 열어 본 파일에 새 확인 표시가 보인다.',
  missed: '예전에 함께 월말 일을 맡았던 후배에게 연락이 왔다. “요즘 아침은 어떻게 보내세요?”',
} satisfies Record<CareerOutcome, string>;

export const CAREER_CONTACT_RESULTS = {
  reply: '안부를 담아 답장을 보냈다.',
  read: '연락을 읽고 답장은 보내지 않았다.',
} satisfies Record<CareerContactChoice, string>;

interface CareerAction {
  choice: CareerChoice;
  label: string;
  fact: string;
}

export const CAREER_SHARED_CHECKS_MEMORY = '전에 공유한 순서도 함께 펼쳤다.';
const coworkerArrival = '같은 팀 후배가 월말 표를 들고 왔다.';
const coworkerPrompt = '이번 마감은 어떻게 나눠 볼까.';
export const CAREER_COWORKER_SHARED_TEXT = `${coworkerArrival} ${CAREER_SHARED_CHECKS_MEMORY} ${coworkerPrompt}`;

export const CAREER_CARDS = {
  'career-month-end': {
    title: '월말 표의 마지막 줄',
    text: '월말 합계가 또 맞지 않는다. 내 몫을 마친 뒤 작업 순서를 적어 둘까.',
    art: handoverArt,
    actions: [
      { choice: 'document-checks', label: '순서를 적어 공유한다', fact: '월말 표의 검산 순서를 적어 팀 폴더에 공유했다.' },
      { choice: 'finish-work', label: '맡은 일만 마친다', fact: '맡은 월말 업무를 마쳤다.' },
    ],
  },
  'career-coworker': {
    title: '후배와 월말 표',
    text: `${coworkerArrival} ${coworkerPrompt}`,
    art: handoverArt,
    actions: [
      { choice: 'check-together', label: '함께 검산한다', fact: '후배와 월말 표를 한 줄씩 검산했다.' },
      { choice: 'work-separately', label: '각자 맡은 일을 한다', fact: '후배와 각자 맡은 월말 업무를 마쳤다.' },
    ],
  },
  'career-revise': {
    title: '한 번 더 고치는 순서',
    text: '함께 일했던 후배가 작업표에서 헷갈리는 부분을 짚었다. 이번 마감에서 어떻게 할까.',
    art: handoverArt,
    actions: [
      { choice: 'revise-checks', label: '순서를 같이 고친다', fact: '후배와 월말 작업 순서를 고쳤다.' },
      { choice: 'keep-working', label: '맡은 실무를 이어간다', fact: '작업 순서는 그대로 두고 맡은 실무를 마쳤다.' },
    ],
  },
  'career-offer': {
    title: '마지막 날의 인계',
    text: '예전에 함께 월말 업무를 맡았던 후배가 이제 검산을 이어받는다. 마지막 출근일 17시에 한 시간 같이 볼 수 있냐고 묻는다.',
    art: handoverArt,
    actions: [{ choice: 'schedule-handover', label: '17시에 인계하기로 한다', fact: '마지막 출근일 17시에 후배와 인계하기로 했다.' }],
  },
  'career-handover': {
    title: '마지막으로 넘기는 월말 표',
    text: '후배가 옆자리에 앉았다. 남은 한 시간 동안 월말 검산을 어떻게 넘길까.',
    art: handoverArt,
    actions: [
      { choice: 'demonstrate', label: '직접 보여 준다', fact: CAREER_HANDOVER_RESULTS.demonstrate },
      { choice: 'share', label: '파일을 공유한다', fact: CAREER_HANDOVER_RESULTS.share },
    ],
  },
  'career-contact': {
    title: '오랜만에 온 연락',
    art: messageArt,
    actions: [
      { choice: 'reply', label: '답장을 보낸다', fact: CAREER_CONTACT_RESULTS.reply },
      { choice: 'read', label: '읽고 넘긴다', fact: CAREER_CONTACT_RESULTS.read },
    ],
  },
} satisfies Record<CareerStep, { title: string; text?: string; art: string; actions: readonly CareerAction[] }>;

export const CAREER_SOLO_REVISION = {
  ...CAREER_CARDS['career-revise'],
  text: '팀 작업표에서 검산 순서가 헷갈리는 부분을 발견했다. 이번 마감에서 어떻게 할까.',
  actions: [
    { choice: 'revise-checks', label: '순서를 고친다', fact: '팀 작업표의 월말 검산 순서를 고쳤다.' },
    CAREER_CARDS['career-revise'].actions[1]!,
  ],
} satisfies typeof CAREER_CARDS['career-revise'];

export const CAREER_CURRENT_OWNER_CARDS = {
  'career-offer': {
    ...CAREER_CARDS['career-offer'],
    text: '월말 검산을 이어받을 담당자가 마지막 출근일 17시에 한 시간 함께 볼 수 있냐고 묻는다.',
    actions: [{ choice: 'schedule-handover', label: '17시에 인계하기로 한다', fact: '마지막 출근일 17시에 담당자와 인계하기로 했다.' }],
  },
  'career-handover': {
    ...CAREER_CARDS['career-handover'],
    text: '월말 검산을 맡을 담당자가 옆자리에 앉았다. 남은 한 시간 동안 어떻게 인계할까.',
    actions: [
      { choice: 'demonstrate', label: '직접 보여 준다', fact: '담당자가 옆자리에서 검산하는 동안 막힌 셀을 짚어 주었다.' },
      { choice: 'share', label: '파일을 공유한다', fact: '최신 파일을 팀 폴더에 올리고 담당자가 그 자리에서 열어 봤다.' },
    ],
  },
} satisfies Record<'career-offer' | 'career-handover', { title: string; text: string; art: string; actions: readonly CareerAction[] }>;

export const CAREER_INTERLUDE = {
  demonstrate: '마지막 날, 옆자리에 앉은 담당자가 검산을 해 봤다.',
  share: '마지막 날, 월말 파일을 올리고 담당자와 함께 열어 봤다.',
  missed: '마지막 날의 인계는 놓쳤고, 팀이 기존 자료로 마무리했다.',
} satisfies Record<CareerOutcome, string>;

export const CAREER_ENDING_MEMORIES = {
  demonstrate: '옆자리에서 함께 검산하던 표가 떠오른다.',
  share: '팀 폴더에 올리고 함께 열어 본 파일이 떠오른다.',
  missed: '인계하지 못한 마지막 날과 팀이 마무리한 일이 떠오른다.',
} satisfies Record<CareerOutcome, string>;
