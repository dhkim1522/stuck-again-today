// 생활 이벤트 카드 (기획서 6장). 주 1~2회 뜨는 주인공의 일상. 한 묶음 더하면 카드가 늘어난다.
// 화면은 "생활" 딱지, 제목, 설명, 그림, 돈 한 줄과 버튼을 사용한다.
//
// 두 가지 모양
// - 확인만 하는 카드: label과 cash를 적는다. 뜨는 순간 돈이 들어오거나 나가고 "확인"만 누른다.
// - 고르는 카드: choices에 두 개를 적는다. minutes는 직접 선택했을 때 흐르는 게임 시간(분).
//
// 글 규칙 (docs/pixel/UI_RULES.md "말투")
// - 제목은 한글 한 자를 1, 그 밖을 0.5로 세어 22 이하(두 줄까지). 설명과 after는 50 이하(세 줄까지). content.test.ts가 확인한다.
// - "~다"로 끝나는 담담한 서술에 자조적인 웃음 한 방울.
// - {stock}은 게임이 그때 고른 종목 이름으로 바꿔 넣는다(tip 카드).
// - 금액은 임시값이다. 시작 자금·월급 수치가 정해지면 함께 맞춘다.
//
// 뜨는 방식 (엔진 src/engine/player.ts)
// - 거래일마다 정해진 시각(날짜 시드)에 카드가 뜰지 정한다. 평소에는 하루 30% (주 1~2회, src/data/money.ts).
// - always 카드는 조건이 맞는 날 반드시 뜬다(명절 전날, 연말, 2월 환급).
// - 조건(when)이 맞고 쉬는 기간(cooldown)이 아닌 카드 중에서 weight 비율로 고른다.
// - 계좌 상태(mood) 조건이 있는 카드는 플레이어마다 다를 수 있다. 나머지는 같은 날 모두에게 같은 카드가 뜬다.

import { TIME } from './time.ts';

export interface LifeChoice {
  /** 버튼에 쓰는 말 (짧게) */
  label: string;
  /** 현금 증감(원). 나가는 돈은 음수 */
  cash: number;
  minutes?: number;
  /** 고른 뒤에 보이는 한 줄 */
  after: string;
  /** 돈 말고 일어나는 일. watchTip: 추천받은 종목을 관심 종목에 담는다 */
  effect?: 'watchTip';
}

export interface LifeCard {
  employedOnly?: boolean;
  id: string;
  /** 작은 도트 그림 이름 (docs/pixel/life-icons.js) */
  pic: string;
  title: string;
  text: string;
  /** 확인만 하는 카드: 돈 한 줄의 이름표와 금액 */
  label?: string;
  cash?: number;
  /** 고르는 카드: 선택지 두 개 */
  choices?: [LifeChoice, LifeChoice];
  /** 이 카드가 뜰 수 있는 때. 없으면 언제나. 적은 항목이 모두 맞아야 하고, 항목 안에서는 하나만 맞으면 된다 */
  when?: {
    months?: number[];
    /** 요일 (0 = 일요일 ... 5 = 금요일, 6 = 토요일) */
    weekdays?: number[];
    season?: string[];
    weather?: string[];
    /** 특별한 날 (conditions.ts의 SPECIAL_DAYS 이름표) */
    special?: string[];
    /** 계좌 상태 (conditions.ts의 ACCOUNT_MOOD) */
    mood?: string[];
    /** 진행 중인 시장 이벤트 (events.ts의 이름표) */
    event?: string[];
  };
  /** 자주 나오는 정도. 1이 보통, 0은 직접 재현하는 카드 */
  weight: number;
  /** 조건이 맞는 날에는 (쉬는 기간이 아니면) 반드시 뜬다. 명절·연말처럼 그날만의 카드에 쓴다 */
  always?: boolean;
  /** 한 번 뜬 뒤 다시 뜨기까지 쉬는 거래일 수 */
  cooldown: number;
}

export const COWORKER_DINNER_ID = 'coworker-dinner';
export const COWORKER_DINNER_MINUTE = 18 * 60 + 30;
export const COWORKER_DINNER_SETTLEMENT = ['동기와 저녁을 먹었다', '저녁은 집에서 먹었다'] as const;
export const COWORKER_DINNER_FOLLOW_UP = [
  '동기가 책상 위에 김밥을 놓고 갔다. 지난번 저녁값은 묻지 않았다.',
  '동기가 고기 사진을 보여 줬다. 나는 점심 메뉴를 바꿨다.',
] as const;

const MONITOR_CARD = 'secondhand-monitor';

/** 첫 주의 출근 시각에 만나는 생활 이야기와 선택한 다음 거래일의 한마디. */
export const FIRST_WEEK_STORIES = [
  {
    offset: 1,
    minute: TIME.preOpen,
    card: 'tip',
    followUp: [
      '동료가 그 종목 봤냐고 물었다. 관심 목록에는 아직 있다.',
      '동료가 어제 한 말을 기억하냐고 물었다. 종목 이름부터 다시 들었다.',
    ],
  },
  {
    offset: 3,
    minute: TIME.preOpen,
    card: MONITOR_CARD,
    followUp: [
      '모니터는 두 대가 됐다. 볼 차트는 여전히 많다.',
      '찜해 둔 모니터가 팔렸다. 책상은 여전히 넓다.',
    ],
  },
] as const;

export const LIFE_CARDS: LifeCard[] = [
  {
    id: 'wedding',
    pic: 'envelope',
    title: '대학 동기 민수의 결혼식',
    text: '단톡방에 청첩장이 올라왔다. 토요일 12시. 얼굴 본 지는 3년 됐다. 축의금을 얼마 넣을까?',
    choices: [
      { label: '5만 원', cash: -50000, after: '밥은 먹고 왔다. 민수가 봉투를 열어 보지 않기를.' },
      { label: '10만 원', cash: -100000, after: '민수가 손을 꼭 잡아 줬다. 통장은 못 잡아 줬다.' },
    ],
    weight: 1,
    cooldown: 40,
  },
  {
    id: 'meetup',
    pic: 'mug',
    title: '대학 친구들이 모인다',
    text: '금요일 저녁, 고깃집. 다들 주식 얘기를 할 것이다. 나갈까?',
    choices: [
      { label: '나간다', minutes: 90, cash: -45000, after: '한 명은 벌었고 셋은 물렸다. 번 친구는 계산을 안 했다.' },
      { label: '집에 있는다', cash: 0, after: '단톡방에 고기 사진이 올라왔다. 라면 물을 올렸다.' },
    ],
    when: { weekdays: [5] },
    weight: 1.2,
    cooldown: 15,
  },
  {
    id: 'festival',
    pic: 'gift',
    title: '명절이 코앞이다',
    text: '부모님 용돈 봉투를 준비해야 한다. 작년보다 줄이면 티가 난다.',
    choices: [
      { label: '20만 원', cash: -200000, after: '"요즘 힘드니?" 엄마가 물었다. 주식 얘기는 하지 않았다.' },
      { label: '30만 원', cash: -300000, after: '"우리 애 다 컸네." 아빠가 웃었다. 계좌는 줄었다.' },
    ],
    when: { special: ['beforeFestival'] },
    always: true,
    weight: 5,
    cooldown: 60,
  },
  {
    id: 'tip',
    employedOnly: true,
    pic: 'bubble',
    title: '동료가 종목을 찍어 줬다',
    text: '"{stock}, 이건 진짜야. 나만 알아." 지난번에도 진짜라고 했다. 그건 반 토막이 났다.',
    choices: [
      { label: '관심에 담는다', cash: 0, after: '관심 종목에 담았다. 담기만 했다. 아직은.', effect: 'watchTip' },
      { label: '흘려듣는다', cash: 0, after: '한 귀로 흘렸다. 오르면 평생 듣게 될 것이다.' },
    ],
    weight: 1,
    cooldown: 20,
  },
  {
    id: 'phone',
    pic: 'phone',
    title: '휴대폰 액정이 깨졌다',
    text: '퇴근길 지하철에서 졸다가 떨어뜨렸다. 차트가 금 간 것처럼 보인다. 원래도 그랬지만.',
    label: '수리비',
    cash: -180000,
    weight: 0.6,
    cooldown: 120,
  },
  {
    id: 'kickboard',
    pic: 'cross',
    title: '공유 킥보드에서 넘어졌다',
    text: '차트를 보며 타다가 턱에 걸렸다. 무릎이 하한가다.',
    label: '병원비',
    cash: -60000,
    weight: 0.6,
    cooldown: 90,
  },
  {
    id: 'bonus',
    employedOnly: true,
    pic: 'coins',
    title: '연말 성과급이 들어왔다',
    text: '부장님은 “다 여러분 덕”이라고 했다. 금액을 보니 우리가 한 일이 별로 없었나 보다.',
    label: '성과급',
    cash: 500000,
    when: { special: ['yearEnd'] },
    always: true,
    weight: 5,
    cooldown: 200,
  },
  {
    id: 'tax-refund',
    employedOnly: true,
    pic: 'bill',
    title: '연말정산 환급금이 들어왔다',
    text: '13월의 월급이다. 낸 세금을 돌려받았을 뿐인데 번 것 같다.',
    label: '환급금',
    cash: 320000,
    when: { months: [2] },
    always: true,
    weight: 5,
    cooldown: 200,
  },
  {
    id: 'chicken',
    pic: 'meal',
    title: '치킨을 시켰다',
    text: '이런 날은 먹어야 한다. 잃은 돈에 비하면 치킨은 공짜나 다름없다.',
    label: '야식',
    cash: -23000,
    when: { mood: ['stuck'] },
    weight: 1.5,
    cooldown: 10,
  },
  {
    id: 'beef',
    pic: 'meal',
    title: '소고기를 사 먹었다',
    text: '번 날은 먹어야 한다. 아직 팔지도 않았지만.',
    label: '외식',
    cash: -48000,
    when: { mood: ['jackpot'] },
    weight: 1.5,
    cooldown: 10,
  },
  {
    id: 'gas-bill',
    pic: 'bill',
    title: '가스비 고지서가 왔다',
    text: '보일러를 아껴 틀었는데 이 금액이다. 푸른가스 주식을 살 걸 그랬다.',
    label: '가스비',
    cash: -120000,
    when: { season: ['winter'] },
    weight: 1,
    cooldown: 20,
  },
  {
    id: 'electric-bill',
    pic: 'bill',
    title: '전기 요금이 나왔다',
    text: '에어컨 없이는 잠을 못 잤다. 잠을 자서 번 돈은 없다.',
    label: '전기 요금',
    cash: -90000,
    when: { season: ['summer'] },
    weight: 1,
    cooldown: 20,
  },
  {
    id: 'subscriptions',
    pic: 'bill',
    title: '구독료가 한꺼번에 빠졌다',
    text: 'OTT 셋, 음악 하나, 안 가는 헬스장. 몰아보기OTT 실적은 내가 올려 주고 있다.',
    label: '구독료',
    cash: -52000,
    weight: 0.8,
    cooldown: 40,
  },
  {
    id: 'umbrella',
    pic: 'umbrella',
    title: '우산을 또 샀다',
    text: '집에 우산이 여섯 개 있다. 지금 손에는 없다.',
    label: '편의점 우산',
    cash: -7000,
    when: { weather: ['rain'] },
    weight: 1.2,
    cooldown: 15,
  },
  {
    id: 'lotto',
    pic: 'ticket',
    title: '로또 5등에 당첨됐다',
    text: '5천 원을 넣어 5천 원을 받았다. 이번 달 가장 안전한 투자였다.',
    label: '당첨금',
    cash: 5000,
    weight: 0.5,
    cooldown: 60,
  },
  {
    id: 'boss-birthday',
    employedOnly: true,
    pic: 'gift',
    title: '부장님 생일이다',
    text: '팀에서 선물 값을 모은다. "성의껏"이라는데 다들 옆 사람 봉투를 본다.',
    label: '선물 모금',
    cash: -30000,
    weight: 0.6,
    cooldown: 200,
  },
  {
    id: 'secondhand',
    pic: 'box',
    title: '안 쓰는 모니터를 팔았다',
    text: '중고마당에 올리자마자 연락이 왔다. 너무 싸게 올렸나 보다.',
    label: '중고 판매',
    cash: 70000,
    weight: 0.7,
    cooldown: 60,
  },
  {
    id: 'bus-fare',
    pic: 'bill',
    title: '교통비가 올랐다',
    text: '기름값이 올라 버스 요금도 올랐다. 내 주식 말고는 다 오른다.',
    label: '이번 달 교통비',
    cash: -15000,
    when: { event: ['opec-cut', 'strait-tension'] },
    weight: 3,
    cooldown: 40,
  },
  {
    id: 'dinner-canceled',
    employedOnly: true,
    pic: 'mask',
    title: '회식이 취소됐다',
    text: '독감이 돈다며 모임이 다 없어졌다. 아쉬운 표정을 연습했다.',
    label: '아낀 돈',
    cash: 30000,
    when: { event: ['new-flu'] },
    weight: 3,
    cooldown: 30,
  },
  {
    id: COWORKER_DINNER_ID,
    employedOnly: true,
    pic: 'mug',
    title: '동기가 저녁을 먹자고 했다',
    text: '월급날도 아닌데 고기를 먹자고 한다. 저녁을 같이 먹을까?',
    choices: [
      { label: '같이 먹는다', minutes: 90, cash: -28000, after: '배는 든든하다. 내일 점심은 김밥이다.' },
      { label: '집에 간다', cash: 0, after: '저녁은 집에서 먹었다. 단톡방에 고기 사진이 올라왔다.' },
    ],
    weight: 0,
    cooldown: 0,
  },
  {
    id: MONITOR_CARD,
    pic: 'box',
    title: '중고 모니터가 올라왔다',
    text: '화면 하나면 충분한데, 차트와 일을 동시에 보고 싶어졌다.',
    choices: [
      { label: '구매한다', cash: -25_000, after: '책상에 모니터가 하나 늘었다. 일할 자리도 조금 줄었다.' },
      { label: '지나친다', cash: 0, after: '찜 목록에만 넣었다. 책상은 여전히 넓다.' },
    ],
    weight: 0,
    cooldown: 0,
  },
];
