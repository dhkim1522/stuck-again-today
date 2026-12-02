import { TIME } from './time.ts';
import { NEW_LIFE_CARDS } from './newLifeStoryCopy.ts';
import { REUNION_STORY, ROMANCE_CARDS, RUNNING_STORY } from './romanceStoryCopy.ts';
import { SHAREHOLDER_CARDS, SHAREHOLDER_STORY } from './shareholderStory.ts';
import type { WeekendPlace } from './weekend.ts';

type Start = { afterStart: number } | { date: string } | { payday: 'first' | 'last' } | { beforeDeadline: number } |
  { weekendAfter: string } | { beforeWeekend: string } | { afterWeekend: string } | { fixed: string; end: string };
type ResultKind = 'choice' | 'activity' | 'result';

interface BundleAction {
  label: string;
  fact: string;
  kind?: ResultKind;
  minutes?: number;
  cost?: number;
  selected?: string;
  requires?: readonly string[];
  place?: WeekendPlace;
}

interface BundleCard {
  age: number;
  story: 'household' | 'family-care' | 'coworker-dinner' | 'neighbor' | 'photo-walk' | 'home-lease' |
    typeof SHAREHOLDER_STORY | typeof RUNNING_STORY | typeof REUNION_STORY;
  person?: string;
  start: Start;
  minute: number;
  days: number;
  untilMinute?: number;
  title: string;
  text: string;
  art: 'bills' | 'messages' | 'park' | 'photo-story' | 'lease-story' | 'dinner-story' |
    'shareholder-meeting' | 'shareholder-cinema' | 'romance-running' | 'romance-reunion';
  choices: Record<string, BundleAction>;
  requires?: readonly string[];
  excludes?: readonly string[];
  dinner?: true;
  booking?: string;
  appointment?: true;
  appointmentTitle?: string;
  weekend?: true;
  missed?: string;
  warning?: string;
}

export const FAMILY_VISIT = 'family-hospital-visit:accompany';
export const FAMILY_SHARE = 'family-hospital-visit:share';
export const NEIGHBOR_CONTACT = 'neighbor-introduction:exchange';
export const NEIGHBOR_BOOKED = 'neighbor-contact:schedule';
export const HOUSEHOLD_FINAL_CARD = 'household-final-week';
export const HOUSEHOLD_FINAL = 'household-final-settlement';
export const COWORKER_DINNER_ATTENDED = 'coworker-dinner:attended';

export const BUNDLE_CARDS = {
  ...NEW_LIFE_CARDS,
  ...SHAREHOLDER_CARDS,
  ...ROMANCE_CARDS,
  'household-first-pay': {
    age: 29, story: 'household', start: { payday: 'first' }, minute: 19 * 60, days: 4,
    title: '첫 월급과 월세',
    text: '첫 월급이 들어왔다. 다음 달 월세를 내고 나면 얼마가 남을지 장부를 펴 본다.',
    art: 'bills',
    choices: {
      plan: { label: '월세 계획을 적는다', fact: '첫 월급을 받은 뒤 다음 월세를 장부에 적었다.' },
      keep: { label: '지금대로 둔다', fact: '첫 월급과 다음 월세를 확인하고 지금대로 지내기로 했다.' },
    },
  },
  'coworker-dinner-message': {
    age: 29, story: 'coworker-dinner', person: 'first-day-coworker', start: { afterStart: 4 }, minute: 18 * 60, days: 3, dinner: true,
    title: '동기의 저녁 연락',
    text: '같이 고기를 먹었던 동기가 그날 찍은 사진을 보냈다. 불판 옆에 내 앞접시가 보인다.',
    art: 'messages',
    choices: {
      reply: { label: '안부를 전한다', fact: '함께 저녁을 먹었던 동기에게 안부를 전했다.' },
      pass: { label: '지나친다', fact: '함께 저녁을 먹었던 동기의 사진을 보고 답장을 남기지 않았다.' },
    },
  },
  'household-renewal': {
    age: 35, story: 'household', start: { date: '04-11' }, minute: 18 * 60, days: 4,
    title: '갱신 봉투',
    text: '집 계약 갱신 봉투를 식탁 위에 놓는다. 서랍은 이번에도 한 번에 닫히지 않는다.',
    art: 'bills',
    choices: {
      inspect: { label: '고칠 곳을 살펴본다', fact: '갱신 봉투를 열어 보고 집에서 고칠 곳을 살펴봤다.', kind: 'activity', minutes: 30 },
      keep: { label: '지금대로 둔다', fact: '갱신 봉투를 읽고 집을 지금대로 쓰기로 했다.' },
      view: { label: '주말에 집을 보러 간다', fact: '주말에 다른 집을 살펴보기로 했다.' },
    },
  },
  'family-hospital-visit': {
    age: 45, story: 'family-care', person: 'family', start: { date: '06-10' }, minute: 9 * 60, days: 0, untilMinute: 16 * 60,
    title: '병원에 가는 날',
    warning: '오늘 가족의 병원 일정에 시간을 낼 수 있어요.',
    text: '가족이 병원에 갈 때 함께 가 줄 수 있냐고 묻는다. 전화를 걸어 다른 가족과 일을 나눌 수도 있다.',
    art: 'messages',
    choices: {
      accompany: {
        label: '함께 다녀온다', selected: '가족의 병원 일정에 함께 가기로 했다.',
        fact: '가족과 병원에 다녀왔다.', kind: 'activity', minutes: 120,
      },
      share: {
        label: '역할을 나눈다', selected: '가족과 전화로 병원 일정을 나누기로 했다.',
        fact: '가족과 통화해 병원에 함께 갈 사람을 정했다.', kind: 'activity', minutes: 30,
      },
    },
  },
  'household-book-and-account': {
    age: 45, story: 'household', start: { date: '09-07' }, minute: 18 * 60, days: 4,
    title: '장부와 계좌',
    text: '장부와 계좌를 나란히 켜 둔다.',
    art: 'bills',
    choices: {
      record: { label: '두 숫자를 적는다', fact: '생활비와 투자 손익을 장부에 따로 적었다.' },
      check: { label: '계좌만 살펴본다', fact: '투자 계좌와 남은 현금을 살펴봤다.' },
    },
  },
  'family-check-in': {
    age: 55, story: 'family-care', person: 'family', start: { date: '09-09' }, minute: 18 * 60, days: 4,
    title: '다시 온 연락',
    text: '휴대폰에 가족의 이름이 뜬다. 이번에는 어떻게 지내는지 묻는 연락이다.',
    art: 'messages',
    requires: [FAMILY_VISIT, FAMILY_SHARE],
    choices: {
      reply: { label: '안부를 나눈다', fact: '다시 온 연락에 가족과 안부를 나눴다.', kind: 'activity', minutes: 15 },
      read: { label: '읽고 둔다', fact: '가족이 보낸 안부를 읽어 뒀다.' },
    },
  },
  'neighbor-introduction': {
    age: 55, story: 'neighbor', person: 'neighbor', start: { date: '10-14' }, minute: 18 * 60, days: 4,
    title: '이웃의 초대',
    text: '복도에서 만난 이웃이 가끔 안부를 주고받자며 연락처를 알려 준다.',
    art: 'messages',
    choices: {
      exchange: { label: '연락처를 받는다', fact: '복도에서 만난 이웃과 연락처를 주고받았다.', kind: 'result' },
      greet: { label: '인사만 나눈다', fact: '복도에서 이웃과 인사만 나눴다.' },
    },
  },
  'household-last-pay': {
    age: 55, story: 'household', start: { payday: 'last' }, minute: 19 * 60, days: 4,
    title: '마지막 월급',
    text: '마지막 월급이 들어왔다. 다음 달부터 장부의 월급 칸은 비어 있을 것이다.',
    art: 'bills',
    choices: {
      plan: { label: '지출 계획을 적는다', fact: '마지막 월급을 확인하고 은퇴 뒤의 지출 계획을 적었다.' },
      check: { label: '잔액만 확인한다', fact: '마지막 월급이 들어온 뒤 잔액을 확인했다.' },
    },
  },
  'family-own-appointment': {
    age: 67, story: 'family-care', person: 'family', start: { date: '05-12' }, minute: 9 * 60, days: 4,
    title: '내 진료 일정',
    text: '이번에는 내 진료 날짜가 적힌 문자가 왔다. 달력을 펴고 그날 시간을 맞춰 본다.',
    art: 'messages',
    requires: [FAMILY_VISIT, FAMILY_SHARE],
    choices: {
      ask: { label: '가족에게 도움을 부탁한다', fact: '내 진료 일정에 맞춰 가족에게 도움을 부탁했다.' },
      note: { label: '직접 적어 둔다', fact: '내 진료 날짜를 직접 달력에 적어 뒀다.' },
    },
  },
  'neighbor-contact': {
    age: 67, story: 'neighbor', person: 'neighbor', start: { date: '11-03' }, minute: 9 * 60, days: 4,
    title: '이웃의 연락',
    text: '예전에 연락처를 받았던 이웃에게 연락이 왔다.',
    art: 'messages',
    requires: [NEIGHBOR_CONTACT],
    choices: {
      schedule: { label: '만날 일정을 잡는다', fact: '이웃과 공원에서 만나기로 했다.' },
      read: { label: '읽고 둔다', fact: '공원에서 보자는 이웃의 연락을 읽고 일정을 잡지 않았다.' },
      pass: { label: '이번에는 사양한다', fact: '공원에서 보자는 이웃의 연락에 이번에는 어렵다고 답했다.' },
    },
  },
  'neighbor-greeting': {
    age: 67, story: 'neighbor', person: 'neighbor', start: { date: '11-03' }, minute: 9 * 60, days: 4,
    title: '산책길의 이웃',
    text: '동네를 걷다 낯이 익은 이웃을 마주친다. 이웃은 화단 앞에서 걸음을 늦춘다.',
    art: 'messages',
    excludes: [NEIGHBOR_CONTACT],
    choices: {
      greet: { label: '먼저 인사한다', fact: '산책길에 마주친 이웃에게 먼저 인사했다.', kind: 'result' },
      pass: { label: '그대로 지나간다', fact: '산책길에 마주친 이웃을 지나 집으로 갔다.' },
    },
  },
  'neighbor-meeting': {
    age: 67, story: 'neighbor', person: 'neighbor', start: { date: '11-25' }, minute: 16 * 60 + 30, days: 0, untilMinute: 18 * 60 + 30,
    title: '이웃과 만나기',
    text: '공원에서 이웃과 만나기로 한 날이다. 약속한 쪽으로 걸으면 화단 앞 벤치가 나온다.',
    art: 'park',
    requires: [NEIGHBOR_BOOKED],
    appointment: true,
    missed: '공원에서 이웃과 만나기로 했지만 약속 시간에 가지 못했다.',
    warning: '오늘 공원에서 이웃과 만나기로 했어요.',
    choices: {
      meet: { label: '이웃을 만나러 간다', fact: '약속한 날 공원에서 이웃을 만나 이야기를 나눴다.', kind: 'activity', minutes: 60 },
    },
  },
  [HOUSEHOLD_FINAL_CARD]: {
    age: 67, story: 'household', start: { beforeDeadline: 4 }, minute: TIME.preOpen, days: 4,
    title: '마지막 주문 전',
    text: '정산을 앞두고 장부를 펼친다. 이번 달 지출을 적어 둔 옆에 주식 계좌를 열 수 있다.',
    art: 'bills',
    warning: '오늘 저녁에 마지막 정산이 있어요.',
    choices: {
      check: { label: '계좌를 확인한다', fact: '마지막 정산 주간에 남은 현금과 투자 계좌를 확인했다.' },
      keep: { label: '오늘은 그대로 둔다', fact: '마지막 정산 주간에 장부를 확인하고 그 자리에서는 주문하지 않았다.' },
    },
  },
} as const satisfies Record<string, BundleCard>;

export const BUNDLE_CARD_LIST: Readonly<Record<keyof typeof BUNDLE_CARDS, BundleCard>> = BUNDLE_CARDS;

export const neighborBookingCopy = {
  offer: (date: string) => `${date}에 공원에서 만날 수 있냐고 묻는다.`,
  booked: (date: string) => `이웃과 ${date}에 공원에서 만나기로 했다.`,
};

export const FAMILY_CHECK_IN_MEMORY = {
  visit: '함께 병원에 다녀왔던 가족이다.',
  share: '누가 병원에 함께 갈지 통화로 정했던 가족이다.',
};

export const householdCopy = {
  costs: (rent: string, daily: string, cash: string) => `월세 ${rent}, 하루 생활비 ${daily}, 남은 현금 ${cash}.`,
  noTrade: '이 장에서 매매한 기록은 아직 없다.',
  flat: '이 장의 투자 손익은 0원이다.',
  profit: (amount: string) => `이 장의 투자 손익은 ${amount} 수익이다.`,
  loss: (amount: string) => `이 장의 투자 손익은 ${amount} 손실이다.`,
  shortfall: '지금 현금으로는 다음 달 월세와 생활비를 모두 내기 어렵다.',
  orders: (count: number) => count ? `마지막 주간에 ${count}건의 주문이 체결됐다.` : '마지막 주간에 직접 체결한 주문은 없었다.',
  final: (cash: string, trades: boolean, pnl: string) => trades
    ? `마지막 정산을 마쳤다. 투자 손익 ${pnl}, 정산 후 순자산 ${cash}.`
    : `67세에는 매매 없이 마지막 정산을 마쳤다. 정산 후 순자산 ${cash}.`,
};
