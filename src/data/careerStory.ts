import handoverArt from '../assets/events/lifeBills.jpg';
import messageArt from '../assets/events/lifeMessages.jpg';
import type { CareerChoice, CareerContactChoice, CareerOutcome, CareerStep } from '../engine/careerStory.ts';

export const CAREER_HANDOVER_TITLE = '후배에게 월말 검산 인계';
export const CAREER_HANDOVER_WARNING = '오늘 17시에 후배에게 월말 검산을 인계하기로 했어요. 넘기면 팀이 기존 자료로 마무리해요.';

export const CAREER_HANDOVER_RESULTS = {
  demonstrate: '후배가 옆자리에서 검산하는 동안 막힌 셀을 짚어 주었다.',
  share: '최신 파일을 팀 폴더에 올리고 후배가 그 자리에서 열어 봤다.',
  missed: '약속한 인계는 하지 못했다. 팀이 기존 공유본과 작업표로 마무리했다.',
} satisfies Record<CareerOutcome, string>;

export const CAREER_CONTACT_MESSAGES = {
  demonstrate: '후배에게 연락이 왔다. “그때 마지막 줄부터 보랬죠. 아직도 그렇게 해요.”',
  share: '후배가 숫자를 가린 작업표 사진을 보냈다. 예전에 적은 ‘필터 풀고 합계’ 옆에 새 확인 표시가 붙어 있다.',
  missed: '예전에 함께 일한 후배에게 연락이 왔다. “요즘 아침은 어떻게 보내세요?”',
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

export const CAREER_CARDS = {
  'career-offer': {
    title: '마지막 날의 인계',
    text: '마지막 출근 날, 후배가 월말 검산을 이어받기로 했다. 후배가 17시에 한 시간 같이 볼 수 있냐고 묻는다.',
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
      { choice: 'read', label: '읽고 둔다', fact: CAREER_CONTACT_RESULTS.read },
    ],
  },
} satisfies Record<CareerStep, { title: string; text?: string; art: string; actions: readonly CareerAction[] }>;

export const CAREER_INTERLUDE = {
  demonstrate: '마지막 날, 후배가 옆자리에서 검산을 해 봤다.',
  share: '마지막 날, 월말 파일을 올리고 후배와 함께 열어 봤다.',
  missed: '마지막 날의 인계는 놓쳤고, 팀이 기존 자료로 마무리했다.',
} satisfies Record<CareerOutcome, string>;

export const CAREER_ENDING_MEMORIES = {
  demonstrate: '옆자리에서 함께 보던 마지막 줄이 떠오른다.',
  share: '팀 폴더에 올리고 함께 열어 본 파일이 떠오른다.',
  missed: '인계하지 못한 마지막 날과 팀이 마무리한 일이 떠오른다.',
} satisfies Record<CareerOutcome, string>;
