import { TIME } from './time.ts';
import { NEW_LIFE_CARDS } from './newLifeStoryCopy.ts';
import { REUNION_STORY, ROMANCE_CARDS, RUNNING_STORY } from './romanceStoryCopy.ts';
import { SHAREHOLDER_CARDS, SHAREHOLDER_STORY } from './shareholderStory.ts';
import type { WeekendPlace } from './weekend.ts';
import type { StoryCond } from '../engine/storyConditions.ts';
import { STORY_CARDS, type StoryId } from './stories/index.ts';

export type StaticStart = { afterStart: number } | { date: string } | { payday: 'first' | 'last' } | { beforeDeadline: number } |
  { weekendAfter: string } | { beforeWeekend: string } | { afterWeekend: string } | { fixed: string; end: string };
/**
 * 계좌에 따라 정해지는 시작일(이야기 2 「사흘」, `src/engine/threeDays.ts`). 판의 기록이 아니라 그때의 계좌로 정한다.
 * - `threeDays` 사흘 첫날에서 n 거래일 뒤
 * - `rebuy` 첫날에서 `after` 거래일 뒤부터 처음 주식을 산 날에서 n 거래일 뒤
 */
export type DynamicStart = { threeDays: number } | { rebuy: number; after: number } | BridgeStart;
/**
 * 큰일 뒤의 빈자리를 잇는 장면(`src/data/stories/bridge.ts`). 반대매매·파산·퇴사·재기·희망퇴직 공고처럼 계좌의 사건에서 날을 센다.
 * 여는 날과 닫는 판정은 `src/engine/bridgeStory.ts`가 정한다. `date`는 날이 정해진 장면의 그 나이 날짜, `latest`는 밀려도 열 수 있는 마지막 날이다.
 */
export interface BridgeStart {
  bridge: 'margin-night' | 'tell' | 'tell-after' | 'first-weekday' | 'two-months' | 'paid-off' | 'umbrella' | 'jian' |
    'notice-dinner' | 'notice-stay';
  date?: string;
  latest?: string;
}
export type Start = StaticStart | DynamicStart;
type ResultKind = 'choice' | 'activity' | 'result';

export interface BundleAction {
  label: string;
  fact: string;
  kind?: ResultKind;
  minutes?: number;
  cost?: number;
  selected?: string;
  requires?: readonly string[];
  place?: WeekendPlace;
  /** 새 이야기(life-v3) 카드에서만 읽는다. 맞지 않으면 버튼을 숨긴다. */
  when?: StoryCond;
  /** 되돌리기 어려운 선택. 누르면 확인 창(`ConfirmationDialog`)을 먼저 띄운다. */
  confirm?: { title: string; text: string; confirm: string; cancel: string };
  /**
   * 사흘의 옷 길(대본 2편 5절). list는 고른 옷을 중고로 올리고(돈은 움직이지 않는다), sell은 판 값이 들어오며 옷이 옷장에서 빠지고,
   * buyback은 같은 값을 내고 옷을 되찾는다. 값은 카드가 아니라 고른 옷에서 정한다(`threeDaysOutfit`).
   */
  outfit?: 'list' | 'sell' | 'buyback';
}

/** 기록에 따라 바뀌는 문장. 맞는 것을 위에서부터 모두 겹친다. */
/**
 * 카드가 열려 있는 동안 화면 위 장소 글과 배경. 집 밖에서 벌어지는 저녁 카드에 쓴다.
 * street면 그날 날씨에 맞는 퇴근길 거리 장면을 배경으로 쓴다. 없으면 시간표의 장면 그대로 둔다.
 */
export interface StoryPlace {
  label: string;
  street?: true;
}

/**
 * 창이 다음 거래일까지 이어지는 카드를 그다음 날(자정을 넘긴 첫날 밤부터)에 볼 때의 화면 글과 그림. 「밤」「내일」처럼 첫날에만 맞는 말을 바꾼다.
 * 아침 집·출근길·회사·퇴근 뒤 어디서 열어도 맞게 쓴다. 기록 문장·선택지와 서버 재생은 바꾸지 않는다.
 */
export interface StoryNextDay {
  title?: string;
  text?: string;
  art?: BundleCard['art'];
  place?: StoryPlace;
}

export interface StoryVariant {
  when: StoryCond;
  title?: string;
  text?: string;
  missed?: string;
  /** 바뀐 본문에 맞는 그림. 없으면 카드의 그림을 쓴다. */
  art?: BundleCard['art'];
  /** 바뀐 본문의 장소. 없으면 카드의 장소를 쓴다. */
  place?: StoryPlace;
  /** 바뀐 본문의 다음 날 판. 카드의 다음 날 판 위에 겹친다. */
  nextDay?: StoryNextDay;
  /** 바뀐 본문에 맞는 건너뛰기 알림(`BundleCard.warning`) */
  warning?: string;
  hide?: readonly string[];
  choices?: Readonly<Record<string, { label?: string; fact?: string; selected?: string; kind?: ResultKind; minutes?: number }>>;
  /** 카드가 열리는 날을 옮긴다. 맞는 변형 중 마지막 것을 쓴다. 옮긴 카드는 월급날 조건과 개인판 문장을 쓰지 않는다. */
  start?: Start;
  minute?: number;
  days?: number;
  untilMinute?: number;
}

export interface BundleCard {
  age: number;
  story: 'household' | 'family-care' | 'coworker-dinner' | 'neighbor' | 'photo-walk' | 'home-lease' |
    typeof SHAREHOLDER_STORY | typeof RUNNING_STORY | typeof REUNION_STORY | StoryId;
  person?: string;
  start: Start;
  minute: number;
  days: number;
  untilMinute?: number;
  title: string;
  text: string;
  /** none은 그림 없이 글만 보인다(맞는 그림이 없는 변형) */
  art: 'none' | 'bills' | 'messages' | 'park' | 'photo-story' | 'lease-story' | 'dinner-story' |
    'shareholder-meeting' | 'shareholder-cinema' | 'romance-running' | 'romance-reunion' | 'reunion-invite' |
    'running-notice' | 'reunion-old-photos' | 'commute' | 'blind-date-meet' | 'wedding' | 'queue-shop' |
    'returned-night-message' | 'returned-rain-park' | 'returned-table-alert' | 'returned-bus-stop' | 'returned-umbrella-left' |
    'returned-empty-seat' | 'returned-park-again' | 'returned-key-rain' | 'retire-offer-meeting' | 'retire-offer-box' | 'retire-offer-night' |
    'passbook-box' | 'proof-room-feed' | 'messages-home' | 'returned-key-clear' | 'returned-board-autumn' |
    'returned-empty-seat-diner' | 'returned-cafe-window' | 'passbook-drawer' | 'proof-room-silent' | 'limited-queue-summer' |
    'three-days-warehouse' | 'three-days-handover' | 'limited-shoe-box' | 'limited-watch-box' |
    'bridge-umbrella-sill' | 'retire-offer-pantry' | 'retire-offer-notice-monitor';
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
  /** 아래는 새 이야기(life-v3) 카드에서만 읽는다. */
  when?: StoryCond;
  variants?: readonly StoryVariant[];
  /**
   * 창이 열릴 때 남기는 숨은 기록. 같은 앞부분(`:` 앞)이 없을 때 처음 맞는 것 하나만 남긴다.
   * `chance`가 있으면 판 시드와 앞부분으로 한 번 굴린 값(0 이상 1 미만)이 그보다 작을 때만 맞는다.
   * 같은 앞부분의 표시는 모두 같은 값을 쓰므로 새로고침·이어하기·서버 재생에서 바뀌지 않는다.
   */
  marks?: readonly { fact: string; when?: StoryCond; chance?: number }[];
  /** 열리기 전까지 일정표에 이 제목과 여는 시각을 보인다(약속처럼 시계를 멈추지는 않는다). */
  scheduleTitle?: string;
  /** 돈이 드는 버튼이 현금 부족으로 막혔을 때 카드에 쓰는 문장 */
  shortfall?: string;
  /** 나이가 다른 카드가 같은 기록 ID를 쓸 때의 앞부분. 없으면 카드 키를 쓴다. */
  factStep?: string;
  /** 앞 카드에 답한 바로 뒤에 뜨는 카드. 다른 카드보다 먼저 보인다. */
  chained?: true;
  /** 카드가 열려 있는 동안의 장소 글과 배경. 화면에만 쓰고 저장·서버 재생과는 상관없다. */
  place?: StoryPlace;
  /** 창이 열린 다음 거래일부터 보이는 화면 글과 그림. 화면에만 쓴다. */
  nextDay?: StoryNextDay;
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
  ...STORY_CARDS,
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
    text: '장부를 펼치고 주식 계좌를 열어 둔다.',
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
      read: { label: '읽고 넘긴다', fact: '가족이 보낸 안부를 읽어 뒀다.' },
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
      read: { label: '읽고 넘긴다', fact: '공원에서 보자는 이웃의 연락을 읽고 일정을 잡지 않았다.' },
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
    text: '오늘은 공원 화단 앞 벤치에서 이웃을 만나기로 한 날이다.',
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
    text: '정산을 앞두고 장부를 펼친다. 이번 달 지출과 주식 계좌를 볼까?',
    art: 'bills',
    warning: '오늘 저녁에 마지막 정산이 있어요.',
    choices: {
      check: { label: '계좌를 확인한다', fact: '마지막 정산 주간에 남은 현금과 투자 계좌를 확인했다.' },
      keep: { label: '오늘은 그대로 둔다', fact: '마지막 정산 주간에 장부를 확인하고 그 자리에서는 주문하지 않았다.' },
    },
  },
} as const satisfies Record<string, BundleCard>;

export const PERSONAL_LATE_LIFE_CARDS: Partial<Record<keyof typeof BUNDLE_CARDS, Pick<BundleCard, 'title' | 'text' | 'choices'>>> = {
  'photo-last-commute': {
    title: '익숙한 골목',
    text: '오래전 휴대폰을 들고 멈췄던 골목을 다시 지난다.',
    choices: {
      shoot: { label: '한 장 더 찍는다', fact: '익숙한 골목을 다시 사진에 담았다.', kind: 'activity', minutes: 15 },
      pass: { label: '눈으로 담는다', fact: '익숙한 골목을 가만히 바라봤다.' },
    },
  },
  'lease-retirement': {
    title: '창가의 자리',
    text: '아침에 볕이 드는 창가를 바라본다. 쌓인 물건을 옮기면 의자 하나쯤 놓을 수 있겠다.',
    choices: {
      tidy: { label: '자리를 정돈한다', fact: '아침에 앉을 창가를 정돈했다.', kind: 'activity', minutes: 30 },
      wait: { label: '천천히 생각한다', fact: '창가에서 보낼 아침을 생각했다.' },
    },
  },
  'dinner-retirement': {
    title: '예전 저녁 사진',
    text: '오래전 함께 저녁을 먹었던 동기가 떠오른다. 그날 앞접시 사진이 아직 휴대폰에 있다.',
    choices: {
      message: { label: '안부를 전한다', fact: '함께 저녁을 먹었던 동기에게 오랜만에 안부를 전했다.' },
      keep: BUNDLE_CARDS['dinner-retirement'].choices.keep,
    },
  },
  'running-retirement': {
    title: '지안에게 전할 안부',
    text: '예전에 지안과 함께 달리던 길이 떠오른다. 오랜만에 안부를 물어볼까.',
    choices: {
      send: { label: '안부를 전한다', fact: '같이 달리던 길을 떠올리며 지안에게 안부를 전했다.', kind: 'activity' },
      defer: { label: '다음에 한다', fact: '지안에게 안부를 전하는 일은 다음으로 미뤘다.' },
    },
  },
  'reunion-retirement': {
    title: '해원에게 전할 안부',
    text: '예전에 차를 마시며 서로의 일 이야기를 나눴던 해원이 떠오른다.',
    choices: {
      send: { label: '안부를 전한다', fact: '예전에 나눴던 이야기를 떠올리며 해원에게 안부를 전했다.', kind: 'activity' },
      defer: { label: '다음에 한다', fact: '해원에게 안부를 전하는 일은 다음으로 미뤘다.' },
    },
  },
};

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
  profit: (amount: string) => `이번 장에서 투자로 ${amount}을 벌었다.`,
  loss: (amount: string) => `이번 장에서 투자로 ${amount}을 잃었다.`,
  shortfall: '지금 현금으로는 다음 달 월세와 생활비를 모두 내기 어렵다.',
  orders: (count: number) => count ? `마지막 주에 주문 ${count}건이 체결됐다.` : '마지막 주에 직접 체결한 주문은 없었다.',
  final: (cash: string, trades: boolean, pnl: string) => trades
    ? `마지막 정산을 마쳤다. 투자 손익 ${pnl}, 정산 후 순자산 ${cash}.`
    : `67세에는 매매 없이 마지막 정산을 마쳤다. 정산 후 순자산 ${cash}.`,
};
