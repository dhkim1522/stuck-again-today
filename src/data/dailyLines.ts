// "오늘의 한 줄": 20시 결산에 게임이 써 주는 자조적인 한 줄 (기획서 7장).
// 문구를 한 줄 더하면 그 상황의 문구가 늘어나고, 묶음을 하나 더하면 새 상황이 생긴다.
//
// 고르는 법
// 1) 오늘 상황에 when이 모두 맞는 묶음만 남긴다. when에 없는 항목은 따지지 않는다.
// 2) priority가 큰 묶음부터 본다. chance 확률로 그 묶음을 쓰고(날짜 시드), 안 뽑히면 다음 묶음으로 넘어간다.
//    chance가 1인 묶음은 맞으면 반드시 쓴다. 드문 일(상한가, 첫 매수)은 1, 자주 오는 날(금요일)은 낮게 둔다.
// 3) 묶음 안에서는 최근 며칠 동안 쓴 문구를 빼고 하나를 고른다.
// 손익 묶음(pnl-*)은 범위가 서로 이어져 있어 언제나 하나는 맞는다. 그래서 문구가 비는 날은 없다.
//
// 요약 화면의 한 줄 (on)
// - on이 없는 묶음은 20시 결산에만 쓴다(지금까지의 묶음은 모두 이것).
// - on: 'weekend' 는 주말·연휴를 자고 일어난 아침의 "주말" 요약 맨 아래 한 줄, on: 'back' 은 오래 비웠다 돌아온 "돌아옴" 요약의 한 줄.
//   on이 있는 묶음은 결산에 쓰이지 않고, 그 화면의 묶음끼리만 위와 같은 법으로 고른다.
// - 그 화면의 when은 이렇게 본다.
//   pnlMin/pnlMax: 돌아옴은 비운 동안 총자산이 변한 비율(%). 주말은 주말에 나간 돈을 총자산에 견준 비율(%)에 마이너스를 붙인 값(쓴 돈이 없으면 0).
//   lossStreak/winStreak: 마지막 결산까지의 연속 기록. flags: noHoldings, allIn만 본다(나머지는 그날 결산에만 있다).
//   special/weather: 화면을 보는 그날(주말이면 다음 거래일 아침).
// - 손익 묶음처럼 빈틈없이 채울 필요는 없다. 맞는 묶음이 없으면 그 화면에 한 줄이 나오지 않는다.
//
// 글 규칙 (docs/pixel/UI_RULES.md "말투")
// - "~다"로 끝나는 담담한 서술에 자조적인 웃음 한 방울. 훈계하지 않는다. 플레이어를 비웃지 않고 주인공이 자기를 비웃는다.
// - 결산 칸은 한 줄에 한글 열 자쯤 들어간다. 두 줄이 보통이고 길어도 세 줄. 한글 한 자를 1, 그 밖(띄어쓰기, 숫자, 문장부호)을 0.5로 세어 21 이하.
//   content.test.ts가 확인한다.
// - 실제 기업·인물 이름을 쓰지 않는다. 게임 속 이름은 써도 된다.

/** 그날 있었던 일. 플레이어 단계(계좌, 매매)가 채운다 */
export type DailyFlag =
  | 'upperHeld' // 가진 종목이 상한가로 끝났다
  | 'lowerHeld' // 가진 종목이 하한가로 끝났다
  | 'soldThenRose' // 오늘 판 종목이 판 값보다 3% 넘게 올랐다
  | 'boughtThenFell' // 오늘 산 종목이 산 값보다 3% 넘게 내렸다
  | 'firstBuy' // 게임에서 처음으로 주식을 샀다
  | 'noTrade' // 주식을 들고 있지만 오늘 매매하지 않았다
  | 'noHoldings' // 가진 주식이 하나도 없다
  | 'allIn' // 현금이 총자산의 5% 아래로 떨어졌다
  | 'minusCash'; // 현금이 0원 아래 (마이너스 통장. 매수만 막히고 강제 매도는 없다)

/** 결산 말고 한 줄이 나오는 요약 화면 */
export type DailyLineScreen = 'weekend' | 'back';

export interface DailyLineRule {
  id: string;
  /** 어떤 상황인지 (화면에 나오지 않는다) */
  note: string;
  /** 클수록 먼저 본다 */
  priority: number;
  /** 맞았을 때 이 묶음을 쓸 확률 (0~1) */
  chance: number;
  /** 이 묶음을 쓰는 화면. 없으면 20시 결산, 'weekend'는 주말 요약, 'back'은 돌아왔을 때 요약 (맨 위 설명) */
  on?: DailyLineScreen;
  when: {
    /** 오늘 손익률(%)이 이 값 이상 */
    pnlMin?: number;
    /** 오늘 손익률(%)이 이 값 미만 */
    pnlMax?: number;
    /** 오늘까지 연속으로 잃은 날 수가 이 값 이상 */
    lossStreak?: number;
    /** 오늘까지 연속으로 번 날 수가 이 값 이상 */
    winStreak?: number;
    /** 그날 있었던 일. 적은 것이 모두 있어야 한다 */
    flags?: DailyFlag[];
    /** 특별한 날 (conditions.ts의 SPECIAL_DAYS 이름표). 하나라도 맞으면 된다 */
    special?: string[];
    /** 날씨 (conditions.ts). 하나라도 맞으면 된다 */
    weather?: string[];
  };
  lines: string[];
}

export const DAILY_LINES: DailyLineRule[] = [
  // ── 드물고 큰 일: 맞으면 반드시 ──
  {
    id: 'lower-held',
    note: '가진 종목이 하한가',
    priority: 95,
    chance: 1,
    when: { flags: ['lowerHeld'] },
    lines: [
      '팔고 싶어도 못 판다. 이게 물린 거구나.',
      '하한가다. 팔 수도 없어 구경만 했다.',
      '매도 버튼이 꺼져 있었다. 내 눈빛처럼.',
      '줄을 섰는데 내 차례는 오지 않았다.',
    ],
  },
  {
    id: 'upper-held',
    note: '가진 종목이 상한가',
    priority: 94,
    chance: 1,
    when: { flags: ['upperHeld'] },
    lines: [
      '상한가다. 더 살 걸 그랬다는 생각뿐이다.',
      '상한가는 처음이다. 캡처를 다섯 장 찍었다.',
      '부장님 잔소리가 음악처럼 들렸다.',
      '오늘 저녁은 소고기다. 한우는 아니고.',
    ],
  },
  {
    id: 'first-buy',
    note: '처음으로 주식을 샀다',
    priority: 90,
    chance: 1,
    when: { flags: ['firstBuy'] },
    lines: ['첫 주식을 샀다. 이제 나도 주주다.', '주주가 됐다. 주주총회에는 안 부르겠지.'],
  },
  {
    id: 'game-first-day',
    note: '게임 첫날 (아무것도 안 샀을 때)',
    priority: 88,
    chance: 1,
    when: { special: ['gameFirstDay'] },
    lines: ['첫날이다. 시작은 미약하다. 끝은 모른다.', '구경만 했다. 구경은 무료다.'],
  },
  {
    id: 'sold-then-rose',
    note: '팔자마자 올랐다',
    priority: 85,
    chance: 1,
    when: { flags: ['soldThenRose'] },
    lines: [
      '내가 팔면 오른다. 과학이다.',
      '팔자마자 올랐다. 누가 내 계좌를 보고 있다.',
      '익절은 항상 옳다. 옳아야 한다.',
    ],
  },
  {
    id: 'bought-then-fell',
    note: '사자마자 내렸다',
    priority: 84,
    chance: 1,
    when: { flags: ['boughtThenFell'] },
    lines: [
      '내가 사면 내린다. 이것도 과학이다.',
      '사자마자 내렸다. 꼭대기에 깃발을 꽂았다.',
      '고점에서 만나요. 저는 먼저 와 있습니다.',
    ],
  },

  // ── 이어지는 날 ──
  {
    id: 'loss-streak-5',
    note: '닷새 넘게 연속 손실',
    priority: 80,
    chance: 1,
    when: { lossStreak: 5 },
    lines: [
      '일주일 내내 파랗다. 주말이 유일한 호재다.',
      '버티는 것도 실력이라던데. 실력이 는다.',
      '이제 무뎌졌다. 그게 더 무섭다.',
    ],
  },
  {
    id: 'loss-streak-3',
    note: '사흘 넘게 연속 손실',
    priority: 75,
    chance: 0.8,
    when: { lossStreak: 3 },
    lines: [
      '사흘째 파랗다. 이쯤 되면 내 색깔이다.',
      '연패 중이다. 야구였으면 감독이 바뀌었다.',
      '바닥인 줄 알았는데 지하가 있었다.',
    ],
  },
  {
    id: 'win-streak-3',
    note: '사흘 넘게 연속 수익',
    priority: 74,
    chance: 0.8,
    when: { winStreak: 3 },
    lines: [
      '사흘 연속 올랐다. 슬슬 불안하다.',
      '요즘 잘 풀린다. 이럴 때가 제일 위험하다.',
      '혹시 나 천재인가. 아니다. 장이 좋은 거다.',
    ],
  },

  // ── 달력 ──
  {
    id: 'last-trading-day',
    note: '폐장일',
    priority: 70,
    chance: 1,
    when: { special: ['lastTradingDay'] },
    lines: ['폐장이다. 올해의 나, 수고했다.', '올해 수익률은 묻지 않기로 했다.'],
  },
  {
    id: 'first-trading-day',
    note: '개장일',
    priority: 70,
    chance: 1,
    when: { special: ['firstTradingDay'] },
    lines: ['올해는 다르다. 작년에도 그렇게 말했다.', '새해 목표: 본전.'],
  },
  {
    id: 'before-festival',
    note: '명절 전날',
    priority: 66,
    chance: 0.7,
    when: { special: ['beforeFestival'] },
    lines: ['명절이다. 주식 얘기만은 피해야 한다.', '연휴에 무슨 일이 터질까. 들고 간다.'],
  },
  {
    id: 'payday',
    note: '월급날',
    priority: 64,
    chance: 0.7,
    when: { special: ['payday'] },
    lines: [
      '월급이 스쳐 갔다. 주식 계좌 쪽으로.',
      '월급날이다. 총알이 장전됐다.',
      '월급이 들어왔다. 물탈 돈이 생겼다.',
    ],
  },
  {
    id: 'rentday',
    note: '월세 내는 날',
    priority: 62,
    chance: 0.6,
    when: { special: ['rentday'] },
    lines: ['월세가 나갔다. 집주인은 오늘 상한가다.', '월세는 한 번도 내린 적이 없다. 우량주다.'],
  },

  // ── 크게 움직인 날 ──
  {
    id: 'pnl-big-down',
    note: '크게 잃었다 (-8% 아래)',
    priority: 60,
    chance: 1,
    when: { pnlMax: -8 },
    lines: [
      '숫자가 잘못된 줄 알았다. 맞는 숫자였다.',
      '한 달 치 월세가 하루에 나갔다.',
      '계좌를 안 보면 안 잃은 거다. 봐 버렸다.',
      '라면이 주식이 됐다. 먹는 쪽 주식.',
      '오늘은 일찍 자자. 꿈에서라도 벌게.',
    ],
  },
  {
    id: 'pnl-big-up',
    note: '크게 벌었다 (+8% 이상)',
    priority: 60,
    chance: 1,
    when: { pnlMin: 8 },
    lines: [
      '계좌를 세 번 새로 고쳤다. 진짜였다.',
      '일당보다 많이 벌었다. 출근은 왜 했지.',
      '꿈이면 깨지 않게 해 주세요.',
      '캡처를 찍었다. 내일이면 유물이 된다.',
    ],
  },

  // ── 양념: 가끔만 ──
  {
    id: 'rain-down',
    note: '비 오는 날 잃었다',
    priority: 50,
    chance: 0.5,
    when: { weather: ['rain'], pnlMax: -1 },
    lines: ['우산 살 돈으로 물을 탔다.', '비도 오고 계좌도 젖었다.'],
  },
  {
    id: 'minus-cash',
    note: '현금이 0원 아래로 내려갔다 (마이너스 통장)',
    priority: 62,
    chance: 0.7,
    when: { flags: ['minusCash'] },
    lines: [
      '통장에 빨간불이 켜졌다. 신호등이길.',
      '마이너스 통장이 생겼다. 플러스는 없나.',
      '빚도 자산이라던데. 누가 그랬더라.',
      '현금이 영하로 내려갔다. 겨울이 왔다.',
    ],
  },
  {
    id: 'all-in',
    note: '현금이 거의 없다',
    priority: 46,
    chance: 0.4,
    when: { flags: ['allIn'] },
    lines: ['현금이 바닥났다. 남은 건 기도뿐이다.', '몰빵했다. 내일의 나에게 맡긴다.'],
  },
  {
    id: 'no-holdings',
    note: '가진 주식이 없다',
    priority: 45,
    chance: 1,
    when: { flags: ['noHoldings'] },
    lines: [
      '주식이 없으니 잃을 것도, 벌 것도 없다.',
      '현금이 최고다. 재미는 없다.',
      '구경만 했다. 구경은 무료다.',
    ],
  },
  {
    id: 'monday-down',
    note: '월요일에 잃었다',
    priority: 36,
    chance: 0.4,
    when: { special: ['monday'], pnlMax: -1 },
    lines: ['월요일인데 계좌까지 월요일이다.'],
  },
  {
    id: 'friday',
    note: '금요일',
    priority: 35,
    chance: 0.3,
    when: { special: ['friday'] },
    lines: ['금요일이다. 주말에는 적어도 안 잃는다.', '이틀 동안 장이 쉰다. 나도 좀 쉬자.'],
  },
  {
    id: 'no-trade',
    note: '들고만 있고 매매하지 않았다 (크게 움직이지 않은 날)',
    priority: 30,
    chance: 0.3,
    when: { flags: ['noTrade'], pnlMin: -3, pnlMax: 3 },
    lines: ['아무것도 안 했더니 아무 일도 없었다.', '손이 근질거렸지만 참았다. 그게 어디냐.'],
  },

  // ── 손익 묶음: 범위가 이어져 있어 언제나 하나는 맞는다 ──
  {
    id: 'pnl-down',
    note: '꽤 잃었다 (-8% ~ -3%)',
    priority: 20,
    chance: 1,
    when: { pnlMin: -8, pnlMax: -3 },
    lines: [
      '월급이 들어왔다가 그대로 나갔다.',
      '앱을 지웠다가 다시 깔았다.',
      '장기 투자자가 되기로 했다. 방금.',
      '팔지 않으면 잃은 게 아니다. 아마도.',
      '오늘의 교훈: 어제 팔았어야 했다.',
    ],
  },
  {
    id: 'pnl-small-down',
    note: '조금 잃었다 (-3% ~ -1%)',
    priority: 20,
    chance: 1,
    when: { pnlMin: -3, pnlMax: -1 },
    lines: [
      '점심을 굶었으면 본전이었다.',
      '조금 빠졌다. 조금은 괜찮다. 조금은.',
      '파란불이다. 건너가라는 뜻은 아니겠지.',
      '수업료를 냈다. 학기가 좀 길다.',
      '커피 두 잔이 사라졌다. 마시지도 않았는데.',
    ],
  },
  {
    id: 'pnl-flat',
    note: '거의 그대로 (-1% ~ +1%)',
    priority: 20,
    chance: 1,
    when: { pnlMin: -1, pnlMax: 1 },
    lines: [
      '벌긴 벌었다. 치킨 한 마리만큼.',
      '본전이다. 본전이 이렇게 반가울 줄이야.',
      '오르지도 내리지도 않았다. 나처럼 성실하다.',
      '제자리걸음도 걸음이다.',
      '오늘도 무사히. 무사한 게 어디냐.',
    ],
  },
  {
    id: 'pnl-small-up',
    note: '조금 벌었다 (+1% ~ +3%)',
    priority: 20,
    chance: 1,
    when: { pnlMin: 1, pnlMax: 3 },
    lines: [
      '커피값은 벌었다. 내일 마실 것까지.',
      '오늘 번 돈으로 점심 메뉴가 바뀐다.',
      '조금 올랐다. 팔까, 더 살까. 둘 다 못 했다.',
      '빨간불이다. 신호등은 싫은데 이건 좋다.',
    ],
  },
  {
    id: 'pnl-up',
    note: '꽤 벌었다 (+3% ~ +8%)',
    priority: 20,
    chance: 1,
    when: { pnlMin: 3, pnlMax: 8 },
    lines: [
      '오늘은 내가 투자의 신이다. 내일은 모른다.',
      '퇴근길 발걸음이 가볍다. 지갑은 그대로지만.',
      '이 맛에 한다. 이 맛 때문에 못 끊는다.',
      '사표를 썼다. 메모장에만.',
    ],
  },
  // ── 요약 화면의 한 줄 (on) ──
  {
    id: 'weekend-spent',
    note: '주말 요약: 돈이 꽤 나갔다',
    priority: 20,
    chance: 1,
    on: 'weekend',
    when: { pnlMax: -1 },
    lines: ['장은 쉬었는데 지갑은 안 쉬었다.', '주말에는 안 잃는 줄 알았다.'],
  },
  {
    id: 'weekend',
    note: '주말 요약: 평범한 주말',
    priority: 10,
    chance: 1,
    on: 'weekend',
    when: {},
    lines: ['이틀 동안 장이 쉬었다. 뉴스는 안 쉬었다.', '주말이 끝났다. 월요일은 안 끝난다.', '쉬는 동안에도 세상은 일을 벌였다.'],
  },
  {
    id: 'back-down',
    note: '돌아옴 요약: 비운 사이 자산이 줄었다',
    priority: 20,
    chance: 1,
    on: 'back',
    when: { pnlMax: -1 },
    lines: ['계좌는 나 없이도 잘 내려갔다.', '안 본다고 안 떨어지는 건 아니었다.'],
  },
  {
    id: 'back-up',
    note: '돌아옴 요약: 비운 사이 자산이 늘었다',
    priority: 20,
    chance: 1,
    on: 'back',
    when: { pnlMin: 1 },
    lines: ['안 봤더니 올랐다. 계속 안 볼까.', '내가 없어야 잘되는 계좌다.'],
  },
  {
    id: 'back',
    note: '돌아옴 요약: 별일 없었다',
    priority: 10,
    chance: 1,
    on: 'back',
    when: {},
    lines: ['오랜만이다. 세상은 그대로 시끄럽다.', '비운 사이 별일 없었다. 그게 별일이다.'],
  },
];
