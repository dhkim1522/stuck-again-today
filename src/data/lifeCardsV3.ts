// 새 생활 카드 묶음 (2.1). 나이가 들수록 처음 보는 소식과 그 나이의 생활을 만난다.
// 설계표와 조건의 근거는 docs/game-2.0/revamp/life-cards-v3.md에 있다.
//
// 아직 게임에 연결하지 않았다. 이 파일은 아무 곳에서도 불러오지 않는다.
// 기존 카드(lifeCards.ts)의 글과 조건은 그대로 두고, 새 판에서 쓸 나이 범위만 맨 아래에 제안한다.
//
// 글 규칙은 lifeCards.ts와 같다. 제목 22, 설명과 after 50, 선택지 이름 7 이하(한글 1, 그 밖 0.5).
// 카드는 거래일 낮(11~17시)에 뜬다. 그 시각에 받아도 말이 되게 "문자가 왔다", "전단이 왔다"처럼 쓴다.
// 결혼, 자녀, 형제는 저장에 없으므로 글에서 전제하지 않는다. 67세에는 부모님이 나오지 않는다.

import type { LifeCard } from './lifeCards.ts';

export type LifeAge = 29 | 35 | 45 | 55 | 67;

/** 카드의 색. 한 나이에 여러 색이 섞이게 고른다 */
export type LifeCardTone =
  /** 웃긴 것 */
  | 'funny'
  /** 뜻밖에 돈이 들어오거나 나가는 것 */
  | 'money'
  /** 가족·동료·친구의 따뜻한 것 */
  | 'warm'
  /** 조금 설레거나 민망한 것 */
  | 'awkward';

/** 앞 카드를 직접 고른 판에서만 뜬다. 앞 카드를 보지 못했거나 놓쳐 저절로 정해졌으면 뜨지 않는다 */
export interface LifeCardFollow {
  /** 앞 카드의 id */
  card: string;
  /** 앞 카드에서 고른 선택지 번호. 없으면 어느 쪽을 골랐든 뜬다 */
  choice?: 0 | 1;
  /** chapter: 같은 나이 안에서 며칠 뒤. later: 다음 나이부터 */
  span: 'chapter' | 'later';
  /** span이 chapter일 때, 앞 카드를 고른 날부터 센 거래일. 이 사이에만 뜬다 */
  minDays?: number;
  maxDays?: number;
}

export interface LifeCardV3 extends LifeCard {
  /** 이 카드가 뜰 수 있는 나이 */
  ages: readonly LifeAge[];
  tone: LifeCardTone;
  /** life: 평생 한 번. chapter: 한 나이에 한 번. 없으면 cooldown만 지킨다(85 이상이라 한 해 세 번을 넘지 않는다) */
  once?: 'life' | 'chapter';
  /** 차 갈림길(buy-car). yes: 차를 산 판. no: 사지 않은 판. before: 앞선 나이에 이미 산 판 */
  car?: 'yes' | 'no' | 'before';
  /** 지금 만나는 사람이 있는 판에서만 뜬다 */
  partner?: 'dating';
  /** 이 나이를 시작할 때부터 다닌 직장에서만 뜬다 */
  tenure?: 'sinceChapterStart';
  follows?: LifeCardFollow;
  /** 지금 있는 수채화 가운데 그대로 빌려 쓸 수 있는 장면. 없으면 pic의 도트 그림을 쓴다 */
  art?: { scene: string; alt: string };
  /** 나중에 그릴 그림 한 줄. pic이 가장 가까운 것일 뿐 딱 맞지 않을 때 적는다 */
  draw?: string;
}

/** 한 나이(약 246거래일)에 다시 뜨지 않는 간격 */
const ONCE = 300;
/** 한 해에 많아야 두 번 */
const TWICE = 123;

const MESSAGES = { scene: 'lifeMessages', alt: '책상 위 휴대폰에 열린 대화 화면' };
const PAPERS = { scene: 'lifeFinance', alt: '책상 위에 놓인 서류와 돈' };

// ── 29세(2026)부터 ─────────────────────────────────────────────

const FROM_29: LifeCardV3[] = [
  {
    id: 'mom-sidedish',
    pic: 'box',
    title: '엄마의 반찬 택배',
    text: '엄마가 반찬을 부쳤다고 한다. 냉장고에는 지난달에 온 김치가 그대로 있다.',
    choices: [
      { label: '전화한다', cash: 0, minutes: 15, after: '맛있게 먹고 있다고 했다. 엄마는 다음 달 것도 벌써 담갔다고 했다.' },
      { label: '문자한다', cash: 0, after: '잘 먹겠다고 보냈다. 답장이 왔다. "김치통은 씻어서 보내라."' },
    ],
    weight: 1,
    cooldown: ONCE,
    ages: [29, 35],
    tone: 'warm',
    once: 'chapter',
    draw: '현관 앞에 놓인 테이프 감긴 스티로폼 상자와 그 위의 손글씨 쪽지',
  },
  {
    id: 'empty-kimchi-box',
    pic: 'box',
    title: '빈 김치통의 귀향',
    text: '엄마가 빈 김치통을 보내라고 한다. 싱크대 밑에서 다섯 개가 나왔다.',
    label: '택배비',
    cash: -9000,
    weight: 4,
    cooldown: ONCE,
    ages: [29, 35],
    tone: 'funny',
    once: 'chapter',
    follows: { card: 'mom-sidedish', span: 'chapter', minDays: 15, maxDays: 70 },
    draw: '싱크대 아래에 탑처럼 쌓인 빈 김치통 다섯 개',
  },
  {
    id: 'gym-pass',
    pic: 'ticket',
    title: '헬스장 석 달 할인',
    text: '집 앞 헬스장이 석 달에 15만 원이다. 오늘까지라는 말은 지난주에도 들었다.',
    choices: [
      { label: '등록한다', cash: -150000, after: '회원증 사진을 찍었다. 운동은 내일부터 하기로 했다.' },
      { label: '지나간다', cash: 0, after: '전단만 받아 왔다. 냄비 받침으로 쓰기에 딱 좋은 두께다.' },
    ],
    when: { months: [1, 2, 3] },
    weight: 1,
    cooldown: ONCE,
    ages: [29, 35],
    tone: 'money',
    once: 'chapter',
  },
  {
    id: 'gym-text',
    pic: 'phone',
    title: '헬스장에서 온 문자',
    text: '"회원님, 마지막 방문이 두 달 전입니다." 헬스장이 나보다 나를 잘 안다.',
    choices: [
      { label: '다시 간다', cash: 0, minutes: 60, after: '러닝머신에서 20분을 걸었다. 옆 사람은 그동안 내내 뛰었다.' },
      { label: '환불한다', cash: 30000, after: '위약금을 떼고 3만 원이 돌아왔다. 한 번에 12만 원짜리 운동이었다.' },
    ],
    weight: 4,
    cooldown: ONCE,
    ages: [29, 35],
    tone: 'funny',
    once: 'chapter',
    follows: { card: 'gym-pass', choice: 0, span: 'chapter', minDays: 40, maxDays: 90 },
    art: MESSAGES,
  },
  {
    id: 'landlord-boiler',
    pic: 'phone',
    title: '보일러가 멈췄다',
    text: '집주인에게 문자를 보냈다. 답은 한 줄이다. "원래 그 집이 좀 추워요."',
    choices: [
      { label: '또 보낸다', cash: 0, after: '사진까지 찍어 보냈다. 기사님은 사흘 뒤에 온다. 패딩을 꺼냈다.' },
      { label: '내가 부른다', cash: -80000, after: '기사님이 20분 만에 고쳤다. 영수증을 집주인에게 보냈다. 답이 없다.' },
    ],
    when: { season: ['winter'] },
    weight: 1,
    cooldown: ONCE,
    ages: [29, 35],
    tone: 'money',
    once: 'chapter',
    art: MESSAGES,
  },
  {
    id: 'first-checkup',
    employedOnly: true,
    pic: 'cross',
    title: '첫 건강검진 결과',
    text: '회사 건강검진 결과가 왔다. 간 수치 옆에 별표가 하나 붙어 있다.',
    choices: [
      { label: '재검 받는다', cash: -30000, minutes: 60, after: '다시 재니 정상이다. 검진 전날 먹은 치킨이 범인이었다.' },
      { label: '넘긴다', cash: 0, after: '별표는 하나뿐이다. 결과지를 접어 가방 맨 밑에 넣었다.' },
    ],
    when: { months: [4, 5, 6, 7, 8, 9, 10, 11] },
    weight: 1,
    cooldown: ONCE,
    ages: [29],
    tone: 'funny',
    once: 'life',
    draw: '책상 위에 펼친 검진 결과지. 숫자 하나 옆에 빨간 별표',
  },
  {
    id: 'friend-moving',
    pic: 'box',
    title: '친구의 이삿날',
    text: '친구가 토요일 이사를 도와 달라고 한다. 새집은 4층이고 엘리베이터가 없다.',
    choices: [
      { label: '간다', cash: 0, after: '아홉 시까지 가기로 했다. 친구가 덧붙였다. "냉장고는 양문형이다."' },
      { label: '3만 원 보낸다', cash: -30000, after: '짜장면값이라고 3만 원을 보냈다. 친구가 답했다. "몸이 와야지."' },
    ],
    weight: 1,
    cooldown: ONCE,
    ages: [29],
    tone: 'warm',
    once: 'life',
    draw: '좁은 계단참에 놓인 이삿짐 상자들과 벽에 기대 세운 양문형 냉장고',
  },
  {
    id: 'laundromat-sock',
    pic: 'umbrella',
    title: '비 오는 날의 빨래방',
    text: '빨래가 사흘째 안 마른다. 빨래방 건조기에 돌렸더니 양말이 한 짝만 나왔다.',
    label: '건조기',
    cash: -6000,
    when: { weather: ['rain'], season: ['spring', 'summer', 'autumn'] },
    weight: 1,
    cooldown: TWICE,
    ages: [29, 35],
    tone: 'funny',
    draw: '비 오는 창가의 빨래방 건조기와 그 앞 바구니 위의 양말 한 짝',
  },
  {
    id: 'snow-slip-young',
    pic: 'mask',
    title: '눈길에서 미끄러졌다',
    text: '골목에서 크게 미끄러졌다. 벌떡 일어나 주위부터 봤다. 본 사람은 없다.',
    label: '세탁비',
    cash: -8000,
    when: { weather: ['snow'] },
    weight: 1,
    cooldown: TWICE,
    ages: [29, 35, 45],
    tone: 'awkward',
    draw: '눈 쌓인 골목에 길게 난 미끄러진 자국과 떨어진 가방',
  },
  {
    id: 'cafe-regular',
    pic: 'mug',
    title: '늘 드시던 걸로요?',
    text: '단골 카페 직원이 먼저 묻는다. "늘 드시던 걸로요?" 다른 걸 시키려던 참이었다.',
    choices: [
      { label: '늘 먹던 걸로', cash: -4500, after: '늘 먹던 것을 받았다. 새 메뉴는 다음에 먹기로 했다. 다음은 없다.' },
      { label: '새 메뉴로', cash: -6500, after: '직원이 조금 놀랐다. 새 메뉴는 달았다. 내일은 늘 먹던 걸로 간다.' },
    ],
    weight: 1,
    cooldown: ONCE,
    ages: [29, 35],
    tone: 'awkward',
    once: 'chapter',
  },
  {
    id: 'basil-pot',
    pic: 'gift',
    title: '계산대 옆 바질 화분',
    text: '마트 계산대 옆에 바질 화분이 3천 원이다. 집에 살아 있는 것은 아직 나뿐이다.',
    choices: [
      { label: '데려온다', cash: -3000, after: '창가에 놓았다. 물은 월요일마다 주기로 했다. 문제는 월요일이다.' },
      { label: '두고 온다', cash: 0, after: '화분은 두고 왔다. 집에 살아 있는 것은 오늘도 나 하나다.' },
    ],
    when: { season: ['spring', 'summer'] },
    weight: 1,
    cooldown: ONCE,
    ages: [29, 35],
    tone: 'warm',
    once: 'chapter',
    draw: '창턱에 놓인 작은 바질 화분과 물이 반쯤 든 컵',
  },
  {
    id: 'basil-after',
    pic: 'gift',
    title: '바질의 근황',
    text: '바질이 한 뼘 자랐다. 물은 세 번 줬다. 사실상 혼자 큰 셈이다.',
    choices: [
      { label: '잎을 딴다', cash: 0, after: '라면에 바질 두 장을 올렸다. 맛은 그대로다. 기분만 레스토랑이다.' },
      { label: '그냥 둔다', cash: 0, after: '따지 않고 두었다. 집에 오면 초록색이 하나 있다.' },
    ],
    weight: 4,
    cooldown: ONCE,
    ages: [29, 35],
    tone: 'warm',
    once: 'chapter',
    follows: { card: 'basil-pot', choice: 0, span: 'chapter', minDays: 20, maxDays: 70 },
    draw: '창턱에서 한 뼘 자란 바질 화분',
  },
  {
    id: 'laptop-coffee',
    pic: 'mug',
    title: '노트북과 커피',
    text: '노트북 자판에 커피를 쏟았다. 수리점에서는 안쪽까지 젖었다고 한다.',
    choices: [
      { label: '고친다', cash: -350000, after: '고쳐 왔다. 자판에서 아직도 헤이즐넛 냄새가 난다.' },
      { label: '버틴다', cash: 0, after: 'ㅂ과 ㅈ이 눌리지 않는다. 당분간 "반갑습니다"는 못 쓴다.' },
    ],
    weight: 0.8,
    cooldown: ONCE,
    ages: [29, 35],
    tone: 'money',
    once: 'life',
    draw: '자판 위로 커피가 번진 노트북과 옆으로 쓰러진 종이컵',
  },
  {
    id: 'overtime-pay',
    employedOnly: true,
    pic: 'coins',
    title: '야근 수당이 들어왔다',
    text: '세 번 한 줄 알았는데 명세서에는 일곱 번이다. 기억보다 열심히 살았다.',
    label: '야근 수당',
    cash: 140000,
    weight: 1,
    cooldown: ONCE,
    ages: [29, 35],
    tone: 'money',
    once: 'chapter',
    art: PAPERS,
  },
  {
    id: 'wrong-chat',
    employedOnly: true,
    pic: 'bubble',
    title: '잘못 보낸 문자',
    text: '엄마에게 보낼 "밥 먹었어요"를 팀 단체방에 보냈다. 부장님이 답했다. "먹었다."',
    choices: [
      { label: '사과한다', cash: 0, after: '죄송하다고 올렸다. 부장님이 한 줄 더 보냈다. "너도 챙겨 먹어라."' },
      { label: '가만히 있는다', cash: 0, after: '가만히 있었다. 그 뒤로 팀원 셋이 차례로 밥 먹었다고 보고했다.' },
    ],
    weight: 1,
    cooldown: ONCE,
    ages: [29, 35],
    tone: 'awkward',
    once: 'life',
    art: MESSAGES,
  },
];

// ── 35세(2032)부터 ─────────────────────────────────────────────

const FROM_35: LifeCardV3[] = [
  {
    id: 'checkup-clean',
    pic: 'cross',
    title: '이번에는 별표가 없다',
    text: '건강검진 결과가 왔다. 별표는 없다. 대신 "운동 부족" 네 글자가 굵다.',
    choices: [
      { label: '걷기로 한다', cash: 0, minutes: 20, after: '저녁에 동네를 두 바퀴 돌았다. 사흘 갔다. 사흘이면 선방이다.' },
      { label: '엄마에게 자랑', cash: 0, after: '결과지를 찍어 엄마에게 보냈다. 답이 왔다. "운동은 해라."' },
    ],
    weight: 4,
    cooldown: ONCE,
    ages: [35],
    tone: 'funny',
    once: 'life',
    follows: { card: 'first-checkup', choice: 0, span: 'later' },
    draw: '책상 위 검진 결과지. 별표는 없고 굵은 글씨 한 줄에 형광펜',
  },
  {
    id: 'checkup-two-stars',
    pic: 'cross',
    title: '별표가 둘이 됐다',
    text: '건강검진 결과가 왔다. 6년 전에 넘긴 별표가 친구를 하나 데려왔다.',
    choices: [
      { label: '정밀 검사', cash: -120000, minutes: 90, after: '약 먹을 정도는 아니라고 한다. 석 달 뒤에 또 오라고 한다.' },
      { label: '야식을 끊는다', cash: 0, after: '야식을 끊기로 했다. 마침 문 앞에 치킨 전단이 붙어 있다.' },
    ],
    weight: 4,
    cooldown: ONCE,
    ages: [35],
    tone: 'money',
    once: 'life',
    follows: { card: 'first-checkup', choice: 1, span: 'later' },
    draw: '책상 위 검진 결과지. 빨간 별표가 두 개',
  },
  {
    id: 'housewarming-carried',
    pic: 'gift',
    title: '친구네 집들이',
    text: '6년 전 이사를 도운 친구가 또 이사했다. 이번에는 엘리베이터가 있다고 한다.',
    choices: [
      { label: '휴지를 산다', cash: -20000, after: '친구가 나를 이렇게 소개했다. "그때 양문형 냉장고 들어 준 사람."' },
      { label: '빈손으로 간다', cash: 0, after: '"얘는 냉장고를 들었으니 평생 빈손으로 와도 된다." 친구가 말했다.' },
    ],
    weight: 4,
    cooldown: ONCE,
    ages: [35],
    tone: 'warm',
    once: 'life',
    follows: { card: 'friend-moving', choice: 0, span: 'later' },
    draw: '새집 현관에 놓인 두루마리 휴지 묶음과 여러 켤레의 신발',
  },
  {
    id: 'housewarming-sent',
    pic: 'gift',
    title: '친구의 집들이 초대',
    text: '친구가 또 이사했다. 초대 문자 끝에 한 줄이 더 있다. "이번엔 몸이 와라."',
    choices: [
      { label: '간다', cash: -20000, after: '휴지를 들고 갔다. 짐은 다 풀려 있었다. 6년 만에 든 것은 젓가락이다.' },
      { label: '또 보낸다', cash: -30000, after: '3만 원을 또 보냈다. 친구가 답했다. "너는 계좌로만 존재하냐."' },
    ],
    weight: 4,
    cooldown: ONCE,
    ages: [35],
    tone: 'funny',
    once: 'life',
    follows: { card: 'friend-moving', choice: 1, span: 'later' },
    art: MESSAGES,
  },
  {
    id: 'gray-hair',
    pic: 'mask',
    title: '흰머리 한 가닥',
    text: '거울 앞에서 흰머리 한 가닥을 찾았다. 조명 탓이라 생각하고 다시 봤다.',
    choices: [
      { label: '뽑는다', cash: 0, after: '뽑았다. 하나 뽑으면 둘이 난다는 말이 그제야 떠올랐다.' },
      { label: '둔다', cash: 0, after: '그대로 두었다. 가르마를 반대로 타니 감쪽같다. 당분간은.' },
    ],
    weight: 1,
    cooldown: ONCE,
    ages: [35],
    tone: 'awkward',
    once: 'life',
    draw: '세면대 거울 앞에서 머리카락 한 가닥을 집은 손(얼굴은 보이지 않는다)',
  },
  {
    id: 'first-birthday-party',
    pic: 'envelope',
    title: '친구네 돌잔치',
    text: '대학 친구의 딸이 돌을 맞았다. 돌잡이에서 아이는 마이크를 잡았다.',
    choices: [
      { label: '5만 원', cash: -50000, after: '뷔페를 두 접시 먹었다. 아이는 끝까지 마이크를 놓지 않았다.' },
      { label: '10만 원', cash: -100000, after: '친구가 떡을 두 상자 싸 줬다. 아이는 마이크를 물고 잠들었다.' },
    ],
    weight: 1,
    cooldown: ONCE,
    ages: [35],
    tone: 'warm',
    once: 'life',
    draw: '돌상 위의 실, 연필, 장난감 마이크. 작은 손이 마이크를 쥐고 있다',
  },
  {
    id: 'father-new-phone',
    pic: 'phone',
    title: '아빠의 새 전화기',
    text: '아빠가 전화기를 바꿨다. 첫 전화가 왔다. "화면이 왜 자꾸 돌아가냐."',
    choices: [
      { label: '전화로 푼다', cash: 0, minutes: 30, after: '30분 걸려 화면을 잠갔다. 아빠는 끊기 전에 한 번 더 돌려 봤다.' },
      { label: '주말에 간다', cash: 0, after: '토요일에 가기로 했다. 아빠는 그때까지 전화기를 세워 두겠다고 했다.' },
    ],
    weight: 1,
    cooldown: ONCE,
    ages: [35],
    tone: 'warm',
    once: 'life',
    art: MESSAGES,
  },
  {
    id: 'father-emoji',
    pic: 'bubble',
    title: '아빠의 첫 이모티콘',
    text: '아빠에게서 문자가 왔다. 글자는 없고 곰 한 마리가 절을 하고 있다.',
    choices: [
      { label: '곰으로 답한다', cash: 0, after: '나도 곰을 보냈다. 곰 두 마리가 맞절을 했다. 대화는 그게 전부다.' },
      { label: '전화한다', cash: 0, minutes: 10, after: '잘못 눌렀다고 한다. 끊고 5분 뒤에 곰이 한 번 더 왔다.' },
    ],
    weight: 4,
    cooldown: ONCE,
    ages: [35],
    tone: 'warm',
    once: 'life',
    follows: { card: 'father-new-phone', span: 'chapter', minDays: 10, maxDays: 60 },
    art: MESSAGES,
  },
  {
    id: 'robot-delivery',
    pic: 'meal',
    title: '배달 로봇의 한계',
    text: '배달 로봇이 1층에 도착했다. 엘리베이터 버튼을 못 눌러 20분째 서 있다.',
    choices: [
      { label: '내려간다', cash: 0, after: '내려가서 받아 왔다. 로봇이 "맛있게 드세요"라고 했다. 식었다.' },
      { label: '기다린다', cash: 0, after: '지나가던 사람이 버튼을 눌러 줬다. 로봇은 그 사람에게 인사했다.' },
    ],
    weight: 1,
    cooldown: ONCE,
    ages: [35],
    tone: 'funny',
    once: 'chapter',
    draw: '엘리베이터 앞에 멈춰 선 작은 배달 로봇. 버튼은 로봇 키보다 높다',
  },
  {
    id: 'new-hire-mistake',
    employedOnly: true,
    pic: 'envelope',
    title: '신입의 전체 메일',
    text: '신입이 전 직원에게 메일을 잘못 보냈다. 첨부 파일이 자기 고양이 사진이다.',
    choices: [
      { label: '모른 척한다', cash: 0, after: '아무 말도 하지 않았다. 신입은 종일 모니터 뒤에 숨어 있었다.' },
      { label: '한마디 한다', cash: 0, after: '"나는 첫해에 부장님을 엄마라고 불렀다." 신입이 처음으로 웃었다.' },
    ],
    weight: 1,
    cooldown: ONCE,
    ages: [35, 45],
    tone: 'warm',
    once: 'life',
    draw: '사무실 모니터에 크게 뜬 고양이 사진과 그 뒤로 숨은 뒤통수',
  },
  {
    id: 'new-hire-thanks',
    employedOnly: true,
    pic: 'gift',
    title: '책상 위의 음료수',
    text: '책상에 비타민 음료가 놓여 있다. 쪽지에는 "감사합니다 엄마"라고 적혀 있다.',
    choices: [
      { label: '답장을 쓴다', cash: 0, after: '쪽지 뒤에 "밥은 먹고 다녀라"라고 적어 신입 책상에 올려 뒀다.' },
      { label: '마신다', cash: 0, after: '마셨다. 쪽지는 모니터 옆에 붙였다. 부장님이 한참 읽고 갔다.' },
    ],
    weight: 4,
    cooldown: ONCE,
    ages: [35, 45],
    tone: 'warm',
    once: 'life',
    follows: { card: 'new-hire-mistake', choice: 1, span: 'chapter', minDays: 3, maxDays: 30 },
    draw: '사무실 책상 위의 작은 비타민 음료 한 병과 접힌 쪽지',
  },
  {
    id: 'new-hire-cat',
    employedOnly: true,
    pic: 'bubble',
    title: '이달의 인기 글',
    text: '신입의 고양이 사진이 사내 게시판 인기 글이 됐다. 신입만 아직 모른다.',
    choices: [
      { label: '알려 준다', cash: 0, after: '알려 줬다. 신입이 물었다. "그럼 둘째 사진도 올릴까요."' },
      { label: '추천을 누른다', cash: 0, after: '추천을 눌렀다. 127번째다. 고양이 이름이 "부장"이라는 것도 알았다.' },
    ],
    weight: 4,
    cooldown: ONCE,
    ages: [35, 45],
    tone: 'funny',
    once: 'life',
    follows: { card: 'new-hire-mistake', choice: 0, span: 'chapter', minDays: 3, maxDays: 30 },
    draw: '사내 게시판 화면 맨 위에 오른 고양이 사진과 추천 수',
  },
  {
    id: 'travel-fund',
    pic: 'coins',
    title: '친구들의 여행 계',
    text: '대학 친구 넷이 10년 뒤 해외여행을 가자며 계를 만든다. 가입비가 50만 원이다.',
    choices: [
      { label: '낸다', cash: -500000, after: '50만 원을 보냈다. 총무는 제일 꼼꼼한 친구가 맡았다. 일단은.' },
      { label: '빠진다', cash: 0, after: '이번에는 빠진다고 했다. 단체방 이름이 "넷이서 간다"로 바뀌었다.' },
    ],
    weight: 1,
    cooldown: ONCE,
    ages: [35],
    tone: 'money',
    once: 'life',
    art: MESSAGES,
  },
  {
    id: 'insurance-refund',
    pic: 'coins',
    title: '더 낸 보험료',
    text: '보험료 환급 안내가 왔다. 3년 동안 조금씩 더 냈다고 한다. 몰랐다.',
    label: '환급금',
    cash: 270000,
    weight: 0.8,
    cooldown: ONCE,
    ages: [35, 45, 55],
    tone: 'money',
    once: 'life',
    art: PAPERS,
  },
  {
    id: 'envelope-round',
    employedOnly: true,
    pic: 'envelope',
    title: '이번 달 세 번째 봉투',
    text: '사내 게시판에 경조사 알림이 떴다. 이번 달만 세 번째다. 얼굴은 한 명만 안다.',
    label: '경조사비',
    cash: -50000,
    weight: 0.8,
    cooldown: TWICE,
    ages: [35, 45, 55],
    tone: 'money',
    art: { scene: 'lifeWedding', alt: '작은 방 책상 위에 놓인 청첩장과 축의금 봉투' },
  },
  {
    id: 'annual-leave-pay',
    employedOnly: true,
    pic: 'coins',
    title: '못 쓴 연차 수당',
    text: '못 쓴 연차가 돈으로 들어왔다. 지난해에 못 쉰 날이 엿새였다는 뜻이다.',
    label: '연차 수당',
    cash: 180000,
    when: { months: [1, 2] },
    weight: 2,
    cooldown: ONCE,
    ages: [35, 45, 55],
    tone: 'money',
    once: 'chapter',
    tenure: 'sinceChapterStart',
    art: PAPERS,
  },
];

export const LIFE_CARDS_V3: LifeCardV3[] = [
  ...FROM_29,
  ...FROM_35,
];
