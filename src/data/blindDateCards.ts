import offerArt from '../assets/events/lifeBlindDateOffer.jpg';
import meetArt from '../assets/events/lifeBlindDateMeet.jpg';
// 상대의 얼굴이 처음 나오는 그림(2.1 C1). 35세 재회는 C2가 올 때까지 이 그림을 임시로 쓴다
import firstArt from '../assets/events/blindDateFirst.webp';
import reunionArt from '../assets/events/blindDateReunion.webp';
import messageArt from '../assets/events/lifeMessages.jpg';
// 35세 주말 산책 끝에 상대가 돌아보며 묻는 눈길(2.1 C3). 눈 장면이라 겨울에만 쓴다
import questionArt from '../assets/events/blindDateQuestion.webp';
import houseArt from '../assets/events/lifeForkApartment.webp';
import homeTalkArt from '../assets/events/blindDateHome.webp';
import closingArt from '../assets/events/blindDateClosing.webp';
// 산책 그림은 낮빛 판을 적어 두고, 카드가 열린 시각으로 낮빛·밤 판을 고른다(src/ui/walkArt.ts)
import walkArt from '../assets/events/blindDateWalkDay.webp';
import type { BlindDateChoice, BlindDateHousingMemory, BlindDateStep } from '../engine/blindDateWindows.ts';
import { WEEKEND_PLACES } from './weekend.ts';

export type BlindDateCardId = Exclude<BlindDateStep, 'weekend' | 'weekend-walk' | 'reunion-weekend'>;

export interface StoryAction {
  choice: BlindDateChoice;
  label: string;
  fact: string;
  after?: string;
  confirmWalk?: boolean;
}

interface StoryCard {
  title: string;
  text: string;
  art?: string;
  actions: readonly StoryAction[];
}

const tea = { choice: true, label: '같이 차 마시기' } as const;
const bookTea = { choice: 'tea', label: '다시 만난다' } as const;
const reserveWalk = { choice: 'walk', label: '밖에서 걸을까요' } as const;
const walk = { ...reserveWalk, confirmWalk: true } as const;
const postpone = { choice: 'reschedule', label: '날짜를 바꾼다', fact: '다른 날로 일정을 다시 잡았다.', after: '다른 날로 일정을 다시 잡았다.' } as const;
const decline = { choice: false, label: '오늘은 못 간다' } as const;
const occasional = { choice: 'occasional', label: '가끔 안부', fact: '서로 가끔 안부를 주고받기로 했다.' } as const;
const end = { choice: 'end', label: '관계를 마친다', fact: '서로 이야기를 나누고 관계를 마쳤다.' } as const;

const OUTDOOR_CLOSING = '문 닫기 전, 함께 가게 앞까지 걸었다.';
const TOGETHER_CLOSING = '문 닫기 전, 함께 메뉴판을 다시 펼쳤다.';
const ALONE_CLOSING = '문 닫기 전, 혼자 차를 마시며 첫날을 떠올렸다.';
const MESSAGE_CLOSING = '카페 소식을 전하고 안부를 주고받았다.';
const HOUSING_QUOTE = '함께 살 집의 보증금과 월세 견적을 확인했다.';
const HOUSING_DEFERRED = '함께 살 집에 대한 결정은 미뤘다.';

export const CLOSING_MEMORIES = {
  'closing-visit-together': TOGETHER_CLOSING,
  'closing-visit-alone': ALONE_CLOSING,
  'closing-visit-walk': OUTDOOR_CLOSING,
  'closing-message': MESSAGE_CLOSING,
} as const;

export const BLIND_DATE_RETIREMENT_MEMORIES = {
  quote: {
    contact: '그때 같이 살 집의 견적을 알아봤던 얘기가 나왔다.',
    reflection: '한때 함께 살 집의 견적을 살펴보던 때가 떠오른다.',
    fact: '함께 살 집의 견적을 살펴봤던 때를 잠시 돌아봤다.',
  },
  defer: {
    contact: '함께 살 집 이야기를 미뤘던 때가 떠올랐다.',
    reflection: '한때 함께 살 집에 대한 결정을 미뤄 뒀던 날이 떠오른다.',
    fact: '함께 살 집에 대한 결정을 미뤘던 날을 잠시 돌아봤다.',
  },
  apart: {
    contact: '각자의 집에서 지내기로 했던 이야기가 나왔다.',
    reflection: '각자의 집에서 지내기로 했던 때가 떠오른다.',
    fact: '각자의 집에서 지내기로 했던 때를 잠시 돌아봤다.',
  },
} satisfies Record<BlindDateHousingMemory, { contact: string; reflection: string; fact: string }>;

/**
 * life-v3 판의 45세 「집을 알아본 뒤」와 55세 회상(대본 9 나1). 견적을 본 두 사람은 각자 한 집 살림을 줄이지 못해
 * 각자 집을 갱신한다. 기록 키(quote·defer)는 그대로이고 글만 바꾼다. 예전 판은 위의 글 그대로다.
 */
const HOUSING_QUOTE_V3 = '견적을 끝까지 봤다. 살림을 못 줄여 각자 집을 갱신하기로 했다.';
const HOUSING_DEFERRED_V3 = '집 결정을 미뤘다. 갱신 서류는 각자 집 것으로 한 장씩 썼다.';
export const BLIND_DATE_HOUSING_FOLLOW_UP_V3 = {
  text: '찾아본 집은 보증금 2,000만 원에 월세 85만 원이다. 이 사람이 방을 센다. “둘이 살기엔 넉넉한데, 살림 둘은 안 들어가겠어요.”',
  actions: {
    quote: { label: '견적을 끝까지 본다', fact: HOUSING_QUOTE_V3, after: HOUSING_QUOTE_V3 },
    defer: { label: '지금은 보류한다', fact: HOUSING_DEFERRED_V3, after: HOUSING_DEFERRED_V3 },
  },
} as const;
export const BLIND_DATE_RETIREMENT_MEMORIES_V3 = {
  ...BLIND_DATE_RETIREMENT_MEMORIES,
  quote: {
    contact: '살림을 못 줄여 각자 집을 갱신했던 해의 얘기가 나왔다.',
    reflection: '견적만 보고 각자 집을 갱신했던 해가 떠오른다.',
    fact: '견적만 보고 각자 집을 갱신했던 해를 잠시 돌아봤다.',
  },
  defer: {
    contact: '집 얘기를 미루고 각자 갱신 서류를 썼던 때가 떠올랐다.',
    reflection: '집 결정을 미루고 각자 갱신 서류를 쓰던 날이 떠오른다.',
    fact: '집 결정을 미루고 각자 갱신 서류를 쓰던 날을 돌아봤다.',
  },
} satisfies Record<BlindDateHousingMemory, { contact: string; reflection: string; fact: string }>;

export const BLIND_DATE_PERSONAL_COPY = {
  retirement: {
    title: '오랜만의 안부',
    text: '한동안 안부를 묻지 못했다. 함께 동네를 한 바퀴 걸어 볼까.',
    messageText: '한동안 안부를 묻지 못했다. 오랜만에 연락해 볼까.',
    choices: {
      walk: { label: '산책을 제안한다', fact: '함께 동네를 걷기로 했다.' },
      message: { label: '안부를 전한다', fact: '오랜만에 짧게 안부를 주고받았다.' },
      no: { label: '오늘은 쉰다', fact: '오늘은 혼자 시간을 보내기로 했다.' },
    },
  },
  walk: '약속한 날에 함께 동네를 걸었다.',
  reflection: { text: '한때 함께 앞날을 이야기하던 날들이 떠오른다.', fact: '예전에 관계를 마쳤던 때를 잠시 돌아봤다.' },
  warning: '예전에 만났던 사람을 돌아볼 이야기가 있어요.',
};

export const BLIND_DATE_RETIREMENT_COPY = {
  messageTitle: '마지막 월급날의 안부',
  messageText: '마지막 월급이 들어왔다. 오랜만에 은퇴 소식을 전할까.',
  messageAfterMemory: '은퇴 소식과 함께 안부를 전할까.',
  walkAfterMemory: '은퇴 전에 함께 동네를 한 바퀴 걸어 볼까.',
  reflectionOpening: '마지막 월급이 들어왔다.',
  reflectionWarning: '마지막 월급날 돌아볼 이야기가 있어요.',
};

export const BLIND_DATE_TEA_OUTCOMES = {
  yes: { title: '같이 차를 마셨어요', memory: '29세에 이 사람과 다시 차를 마셨다.' },
  walk: { title: '함께 동네를 걸었어요', memory: '29세에 이 사람과 차 대신 동네를 걸었다.' },
  no: {
    title: '오늘은 못 간다고 답했어요',
    memory: '29세에 다시 만나기로 했지만 그날은 못 간다고 답했다.',
  },
  missed: {
    title: '약속 시간 안에 만나지 못했어요',
    memory: '29세에 다시 만나기로 했지만 약속 시간이 지나 그날 만나지 못했다.',
  },
  reschedule: {
    title: '약속 날짜를 바꿨어요',
    memory: '29세에 다시 만나기로 하고 약속 날짜를 한 번 바꿨다.',
  },
} as const;

export const BLIND_DATE_RECONNECT_MEMORIES = {
  booked: '29세에 이 사람과 다시 만나기로 약속했다.',
  introduced: '29세에 동기의 소개로 이 사람을 처음 만났다.',
};

/** life-v3 판의 29·35세 연락 문장(재주행 검수 3차 12·13·16). 35세 안부는 29세 갈래에 맞춘 첫 문장 하나로 시작한다 */
export const BLIND_DATE_REUNION_V3 = {
  connection: '주말에 같이 걸은 사람에게 메시지가 왔다. “헤어질 때 하려던 말이 있었어요. 요즘 일이 바빠서 자주는 못 볼 것 같아요. 그래도 가끔 안부는 물어요.”',
  reunionFollowUp: '다시 만난 그 사람에게서 짧은 연락이 왔다. 이번 주말에도 시간이 있냐고 묻는다.',
  reconnectMessage: '“오늘 그 카페 앞을 지나는데 메뉴판을 세 번 읽었다던 얘기가 생각났어요. 오랜만에 차 한잔할래요?”',
  reconnectFrom: {
    yes: '스물아홉에 차를 마셨던 사람에게서 메시지가 왔다.',
    walk: '스물아홉에 차 대신 동네를 같이 걸었던 사람에게서 메시지가 왔다.',
    no: '스물아홉에 다시 만나기로 했다가 못 간다고 답했던 사람에게서 메시지가 왔다.',
    missed: '스물아홉에 다시 만나기로 했지만 만나지 못했던 사람에게서 메시지가 왔다.',
    reschedule: '스물아홉에 약속 날짜를 한 번 바꿨던 사람에게서 메시지가 왔다.',
    booked: '스물아홉에 다시 만나기로 했던 사람에게서 메시지가 왔다.',
    introduced: '스물아홉에 동기의 소개로 만났던 사람에게서 메시지가 왔다.',
  },
} as const;

export const BLIND_DATE_CARDS: Record<BlindDateCardId, StoryCard> = {
  offer: {
    title: '동기가 소개팅을 제안했다',
    text: '점심을 먹고 나오는데 동기가 아는 사람을 소개해 주겠다고 한다. 이번 주말에 시간이 있냐고 묻는다.',
    art: offerArt,
    actions: [
      { choice: 'first', label: '나간다', fact: '동기의 소개로 주말에 만나기로 했다.' },
      { choice: false, label: '사양한다', fact: '동기의 소개팅 제안을 사양했다.' },
    ],
  },
  contact: {
    title: '잘 들어갔냐는 연락이 왔다',
    text: '주말에 만난 사람에게 메시지가 왔다. 다음에는 천천히 차라도 마시자고 한다.',
    art: messageArt,
    actions: [
      { ...bookTea, fact: '소개로 만난 사람과 다시 만나기로 했다.' },
      { ...reserveWalk, fact: '차 대신 밖에서 함께 걷기로 했다.' },
      { choice: false, label: '인사하고 마친다', fact: '첫 만남 뒤 인사를 건네고 연락을 마쳤다.' },
    ],
  },
  tea: {
    title: '같이 차 마시기',
    text: '주말에 만난 사람과 차를 마시기로 한 저녁이다.',
    art: firstArt,
    actions: [
      { ...tea, fact: '소개로 만난 사람과 다시 차를 마셨다.', after: '지난번에 못 다 한 얘기를 이어 갔다. 차가 식은 것도 모르고 한참 앉아 있었다.' },
      { ...walk, fact: '소개로 만난 사람과 차 대신 동네를 걸었다.', after: '차 대신 둘이서 한 시간쯤 동네를 걸었다.' },
      postpone,
      { ...decline, fact: '다시 만나기로 했지만 그날은 못 간다고 답했다.' },
    ],
  },
  continue: {
    title: '다음 주말, 같이 걸을까',
    text: '지난번에 못 다 한 이야기가 생각나던 참에 메시지가 왔다. 다음에는 주말에 한 바퀴 걷자고 한다.',
    art: messageArt,
    actions: [
      { choice: 'weekend', label: '다시 약속한다', fact: '다음 주말에 만나 함께 걷기로 했다.' },
      occasional,
      { choice: false, label: '여기서 마친다', fact: '두 번째 만남 뒤 연락을 마쳤다.' },
    ],
  },
  connection: {
    title: '가끔 안부를 묻기로',
    // 함께 걸은 주말 다음 월요일 08:05에 뜬다(blindDateWindows의 connection 창). 그 자리 이야기가 아니라 그 뒤에 온 메시지로 쓴다
    text: '주말에 같이 걸은 사람에게 메시지가 왔다. “헤어질 때 하려던 말이 있었어요. 앞으로 가끔 서로 안부 물어요.”',
    art: messageArt,
    actions: [occasional, end],
  },
  reconnect: {
    title: '오랜만에 안부가 왔다',
    text: '예전에 만난 사람에게 메시지가 왔다. “오늘 그 카페 앞을 지나는데 메뉴판을 세 번 읽었다던 얘기가 생각났어요. 오랜만에 차 한잔할래요?”',
    art: messageArt,
    actions: [
      { ...bookTea, label: '시간을 낸다', fact: '오랜만에 온 연락에 답하고 다시 만나기로 했다.' },
      { ...reserveWalk, fact: '오랜만에 온 연락에 답하고 함께 걷기로 했다.' },
      { choice: false, label: '안부만 전한다', fact: '오랜만에 온 연락에 안부를 전했다.' },
    ],
  },
  reunion: {
    title: '오랜만에 차 한 잔',
    text: '다시 차를 마시기로 한 저녁이다. 약속 장소는 예전에 갔던 카페다.',
    art: reunionArt,
    actions: [
      { ...tea, fact: '예전에 소개로 만났던 사람과 오랜만에 차를 마셨다.', after: '오래 지나 다시 마주 앉았다. 메뉴판은 그대로였다.' },
      { ...walk, fact: '예전에 소개로 만났던 사람과 오랜만에 동네를 걸었다.', after: '오래 지나 다시 만난 사람과 나란히 동네를 걸었다.' },
      postpone,
      { ...decline, fact: '다시 잡은 약속에는 못 간다고 답했다.' },
    ],
  },
  'reunion-follow-up': {
    title: '이번 주말에 한 번 더',
    text: '헤어지고 나서 짧은 연락이 왔다. 이번 주말에도 시간이 있냐고 묻는다.',
    art: messageArt,
    actions: [
      { choice: 'weekend', label: '다시 약속한다', fact: '주말에 만나 함께 걷기로 했다.' },
      occasional,
      end,
    ],
  },
  relationship: {
    title: '앞으로도 만날까요',
    // 산책한 주말 다음 월요일 08:05에 뜬다. 예전 판은 답하기 전까지 판 끝까지, 새 판(life-v3)은 받은 지 42일까지 남는다
    text: '주말에 같이 걸은 사람의 메시지다. “산책 때 하려던 말이 있어요. 우리 앞으로도 만날까요?”',
    art: messageArt,
    actions: [{ choice: 'dating', label: '교제하기', fact: '서로 교제하기로 했다.' }, occasional, end],
  },
  april: {
    title: '오랜만에 꺼낸 이야기',
    text: '집 계약을 갱신할 때가 됐다. 앞으로 어떻게 지내고 싶은지 오랜만에 둘이 이야기한다.',
    // 4월 초 해 질 무렵 부엌 식탁(C4). 교제하지 않은 판의 안부 글은 `BLIND_DATE_APRIL_OCCASIONAL_ART`
    art: homeTalkArt,
    actions: [
      { choice: true, label: '계속 만난다', fact: '서로 이야기를 나누고 계속 만나기로 했다.' },
      occasional,
      end,
    ],
  },
  housing: {
    title: '앞으로 지낼 집',
    text: '계약을 갱신하기 전에 앞으로 지낼 집을 생각해 본다.',
    art: houseArt,
    actions: [
      { choice: 'apart', label: '각자 집을 유지한다', fact: '서로 각자의 집에서 지내기로 했다.' },
      { choice: 'view', label: '함께 살 집을 알아본다', fact: '함께 살 만한 집을 알아보기로 했다.' },
    ],
  },
  'housing-follow-up': {
    title: '집을 알아본 뒤',
    text: '함께 살 집으로 찾아본 곳은 보증금 2,000만 원에 월세 85만 원이다. 화면을 돌려 보여 주자 둘 다 잠깐 말이 없다.',
    art: messageArt,
    actions: [
      { choice: 'quote', label: '견적을 확인한다', fact: HOUSING_QUOTE, after: HOUSING_QUOTE },
      { choice: 'defer', label: '지금은 보류한다', fact: HOUSING_DEFERRED, after: HOUSING_DEFERRED },
    ],
  },
  retirement: {
    title: '은퇴를 앞둔 산책',
    text: '마지막 출근을 앞두고 있다. 그 전에 함께 동네를 한 바퀴 걸어 볼까.',
    art: walkArt,
    actions: [
      { choice: 'walk', label: '산책을 제안한다', fact: '마지막 월급을 받은 뒤 함께 산책하기로 했다.' },
      { choice: 'message', label: '은퇴 소식을 전한다', fact: '은퇴 소식을 전하고 짧게 안부를 주고받았다.' },
      { choice: false, label: '오늘은 쉰다', fact: '은퇴를 앞두고 혼자 보낼 오전을 생각했다.' },
    ],
  },
  'retirement-walk': {
    title: '같이 동네 한 바퀴',
    text: '같이 걷기로 한 날이다. 익숙한 길을 평일 오전에 함께 걸어 본다.',
    art: walkArt,
    actions: [
      { choice: 'walk', label: '같이 걷는다', fact: '은퇴를 앞두고 함께 동네를 걸었다.', after: '은퇴를 앞두고 함께 동네를 걸었다.' },
      postpone,
      { ...decline, fact: '동네를 함께 걷기로 했지만 그날은 못 간다고 답했다.' },
    ],
  },
  'retirement-reflection': {
    title: '그때의 집 이야기',
    text: '마지막 월급이 들어왔다. 한때 함께 앞날을 이야기하던 날들이 떠오른다.',
    art: houseArt,
    actions: [{ choice: true, label: '잠시 돌아본다', fact: '은퇴를 앞두고 예전에 관계를 마쳤던 때를 잠시 돌아봤다.' }],
  },
  closing: {
    title: '문 닫기 전, 그 카페',
    text: '처음 만났던 카페가 이번 달에 문을 닫는다.',
    art: messageArt,
    actions: [
      { choice: 'together', label: '같이 가자고 한다', fact: '카페가 문을 닫기 전에 함께 차를 마시기로 했다.' },
      { choice: 'alone', label: '혼자 들르기로 한다', fact: '문 닫기 전에 혼자 카페에 들르기로 했다.' },
      { choice: 'walk', label: '산책을 제안한다', fact: '문 닫기 전에 함께 가게 앞까지 걷기로 했다.' },
      { choice: 'message', label: '안부를 전한다', fact: MESSAGE_CLOSING, after: MESSAGE_CLOSING },
      { choice: false, label: '그대로 지나친다', fact: '처음 만난 카페의 폐점 소식을 들었다.' },
    ],
  },
  'closing-visit': {
    title: '다시 펼친 메뉴판',
    text: '문을 닫기 전에, 처음 마주 앉았던 카페에서 함께 차를 마시기로 한 날이다.',
    // 11월 중순 저녁, 등이 켜진 첫 만남의 자리(C5). 혼자 들른 판과 산책 판은 `BLIND_DATE_CLOSING_VISITS`
    art: closingArt,
    actions: [
      { choice: true, label: '함께 차 마시기', fact: TOGETHER_CLOSING, after: TOGETHER_CLOSING },
      { ...walk, label: '산책을 제안한다', fact: OUTDOOR_CLOSING, after: OUTDOOR_CLOSING },
      postpone,
      { ...decline, fact: '카페가 문을 닫기 전에 만나기로 했지만 그날은 가지 못했다.' },
    ],
  },
};

/** 교제하지 않은 판의 45세 4월 안부 카드는 둘이 식탁에 앉은 그림(C4) 대신 지금의 집 그림을 쓴다 */
export const BLIND_DATE_APRIL_OCCASIONAL_ART = houseArt;

/** 35세 「앞으로도 만날까요」는 산책한 주말 다음 월요일 아침에 메시지로 뜬다. 그림은 보는 날이 겨울일 때만 그 주말의 산책길로 바꾼다. */
export const BLIND_DATE_RELATIONSHIP_RECALL = {
  art: questionArt,
  season: 'winter',
} as const;

/** 새 판에서 받은 지 15일이 지나도 답하지 않은 「앞으로도 만날까요」의 문장 (닫히는 날은 blindDateWindows.ts RELATIONSHIP_REPLY_DAYS) */
export const BLIND_DATE_RELATIONSHIP_LATE_TEXT = '답장을 미룬 사이 메시지가 한참 아래로 내려갔다. “우리 앞으로도 만날까요?”';

export const BLIND_DATE_SOLO_HOUSING: StoryCard = {
  title: '앞으로 지낼 집',
  text: '지금 사는 집의 계약을 갱신할 때가 됐다. 갱신하면 이 동네에서 조금 더 지낼 수 있다.',
  art: houseArt,
  actions: [{ choice: 'apart', label: '지금 집에 계속 산다', fact: '지금 살고 있는 집의 계약을 갱신했다.' }],
};

/** 67세 폐점 카페(만나는 중, 함께 가기로 한 갈래)의 새 판 글(story-fixes-3 7번) */
export const BLIND_DATE_CLOSING_V3 = {
  invite: '이 사람이 사진 한 장을 보냈다. 우리가 처음 만난 카페의 폐점 안내다. 문을 닫기 전에 함께 들를까.',
  together: '이 사람과 처음 마주 앉았던 카페다. 문을 닫기 전에 함께 차를 마시기로 한 날이다.',
} as const;

export const BLIND_DATE_CLOSING_VISITS: Record<'alone' | 'walk', StoryCard> = {
  alone: {
    title: '마지막으로 들른 카페',
    text: '폐점 안내문이 붙은 카페에 혼자 들르기로 한 날이다. 처음 긴장해서 읽던 메뉴판이 떠오른다.',
    art: meetArt,
    actions: [
      { choice: true, label: '혼자 차 마시기', fact: ALONE_CLOSING, after: ALONE_CLOSING },
      postpone,
      { ...decline, fact: '카페가 문을 닫기 전에 들르기로 했지만 그날은 가지 못했다.' },
    ],
  },
  walk: {
    title: '가게 앞까지 걸을까',
    text: '카페가 문을 닫기 전에 가게 앞까지 함께 걷기로 한 날이다.',
    art: walkArt,
    actions: [
      { choice: true, label: '가게 앞까지 걷는다', fact: OUTDOOR_CLOSING, after: OUTDOOR_CLOSING },
      postpone,
      { ...decline, fact: '가게 앞까지 함께 걷기로 했지만 그날은 만나지 못했다.' },
    ],
  },
};

export const BLIND_DATE_WEEKENDS = {
  weekend: {
    place: 'blind-date',
    art: firstArt,
    done: '소개로 한 사람을 만났다.',
    declined: '예정된 소개팅에는 나가지 않고 주말을 보냈다.',
  },
  'weekend-walk': {
    place: 'blind-date-walk',
    art: walkArt,
    done: WEEKEND_PLACES['blind-date-walk'].result,
    declined: '함께 걷기로 한 주말에 다른 일을 했다.',
  },
  'reunion-weekend': {
    place: 'blind-date-walk',
    art: walkArt,
    done: WEEKEND_PLACES['blind-date-walk'].result,
    declined: '다시 만나 함께 걷기로 한 주말에 다른 일을 했다.',
  },
} as const;

/**
 * 새 판(life-v3)의 「같이 동네 한 바퀴」는 회사에 다니는 판만 같은 날 저녁에 걷는다(#50, `BlindDateWindow.evening`).
 * 희망퇴직으로 나갔거나 그 밖에 회사를 떠난 판과 기존 판은 위 카드의 글(평일 오전) 그대로다
 */
export const BLIND_DATE_RETIREMENT_WALK_EVENING_TEXT = '같이 걷기로 한 날이다. 저녁을 먹고 익숙한 길을 함께 걸어 본다.';
/** 저녁에 걷는 판의 기록 글. 나이 전환 컷은 `src/data/stories/copyFixes.ts` `COPY_FIX_CLIP_TEXTS`로 「평일 저녁에」 컷을 고른다 */
export const BLIND_DATE_RETIREMENT_WALK_EVENING = {
  walked: '은퇴를 앞두고 저녁에 함께 동네를 걸었다.',
  /** 월급 기록이 없는 재직 판(personal)의 산책 */
  personalWalked: '약속한 날 저녁에 함께 동네를 걸었다.',
} as const;
