// 새 판(life-v3)의 "오늘의 한 줄" 묶음과 고르는 차례. 기존 판(life-v1·v2)은 dailyLines.ts의 DAILY_LINES·RETIRED_DAILY_LINES를 지금처럼 쓴다.
//
// 근거
// - 일터 없는 날의 묶음(공통 층·67세 층): docs/game-2.0/revamp/stories/10-retired-lines.md 2절(묶음 표)·4절(문장)·5절(지금 문장의 새 자리)
// - 큰일 뒤 조용한 날(마)·빚 갚은 날(나)·빚이 그대로거나 는 날(다)·직장 없는 날(라)과 지금 문장의 조건(가): 9-copy-fixes.md 나8
// - 메인의 결정(2026-12-26): 10-retired-lines.md 12절
//
// 고르는 차례 (settlement.ts dailyLineRulesV3)
// 1) 그날의 일이 따로 있는 묶음(DAILY_LINE_V3_EVENTS): 상·하한가, 손익 ±5%, 반대매매, 월급날·월세 날 등. 우선순위 차례
// 2) 마 → 나 → 다 → 라 (DAILY_LINE_V3_BEFORE의 차례 그대로)
// 3) 그 판의 나머지 묶음. 우선순위 차례. 맞는 것이 없으면 맨 끝(우선순위가 가장 낮은 것)을 쓴다
// 각 묶음은 지금처럼 확률(날짜 시드)로 쓸지 정한다. 문장은 아직 안 쓴 것부터, 다 썼으면 가장 오래전에 쓴 것(기억 DAILY_LINE_MEMORY_V3).
//
// needs·unless는 계좌가 아는 그날의 사실(LineFact)이다. needs는 모두 참이어야, unless는 하나라도 참이면 뺀다.
// 묶음에 붙으면 묶음을, DAILY_LINE_V3_LINE_RULES에 붙으면 그 문장만 가린다. 문장을 다 빼면 그 묶음은 후보가 아니다.
//
// 마지막 결산(retired-final-day, 10-retired-lines 3절)은 넣지 않았다. 장의 마지막 거래일 20:00에 장이 닫혀
// 결산 창 없이 장의 끝으로 넘어가서 그 한 줄이 화면에 나오지 않는다(src/ui/popups.ts scheduledPopupOrder의 paused, App.tsx deadline).
import type { DailyLineRule } from './dailyLines.ts';

/** 한 줄을 가리는 그날의 사실. 결산(settlement.ts lineFactsV3)과 주말 요약(src/ui/back.ts)이 채운다 */
export type LineFact =
  | 'retired67' // 67세 은퇴 판 (account.retired)
  | 'employed' // 오늘 출근했다 (재직 중이거나 위로금을 받은 날)
  | 'quiet' // 큰 사건 뒤 조용한 날 (src/engine/quietDays.ts)
  | 'repaying' // 재기 단계가 갚는 중이고 채무가 남았다
  | 'debtDown' // 지난 결산보다 채무가 줄었다
  | 'debtUp' // 지난 결산보다 채무가 늘었다
  | 'jobless' // 직장이 없고 67세 은퇴 판이 아니며 재기 중(유예·갚는 중)이 아니다
  | 'recovery' // 재기 중 (유예·갚는 중)
  | 'buyBlocked' // 매수가 막혔다 (현금이 0원 아래이거나 갚는 중)
  | 'noCash' // 현금이 0원 이하
  | 'onCredit' // 신용으로 빌린 돈이 있다
  | 'holding' // 주식을 들고 있다
  | 'traded' // 오늘 매수·매도를 했다
  | 'pnlZero' // 오늘 손익이 정확히 0원
  | 'cashMoved' // 오늘 월세·카드 지출·월급으로 현금이 바뀌었다
  | 'cardToday' // 오늘 생활 카드·갈림길이 떴다 (이야기 카드는 화면 쪽 기록이라 계좌가 모른다)
  | 'salaryToday' // 지난 결산 뒤 월급이 들어왔다
  | 'incomeToday' // 지난 결산 뒤 들어온 돈(월급·수당·판매 대금 등)이 있다
  | 'appliedToday' // 오늘 일자리에 지원했다
  | 'shopShift' // 지난 결산 뒤 가게 알바를 했다 (67세 재기 저녁)
  | 'race'; // 이번 주말에 경마장을 골랐다 (주말 요약)

export interface DailyLineRuleV3 extends DailyLineRule {
  /** 모두 참이어야 쓰는 사실 */
  needs?: LineFact[];
  /** 하나라도 참이면 쓰지 않는 사실 */
  unless?: LineFact[];
}

/** 새 판의 기억: 최근 이만큼 쓴 문장은 다시 고르지 않는다. 예전 저장의 10줄은 짧은 채로 읽는다 */
export const DAILY_LINE_MEMORY_V3 = 60;

/** 그날의 일이 따로 있는 묶음. 마·나·다·라보다 먼저 본다(나8 「묶음과 조건」) */
export const DAILY_LINE_V3_EVENTS: readonly string[] = [
  // 재직 판 (DAILY_LINES)
  'margin-call', 'margin-short', 'lower-held', 'upper-held', 'pnl-big-down', 'pnl-big-up',
  'retire-offer-severance', 'retire-offer-bonus', 'first-buy', 'game-first-day', 'payday', 'rentday',
  // 일터 없는 판 (RETIRED_DAILY_LINES_V3)
  'retired-lower-held', 'retired-upper-held', 'retired-big-down', 'retired-big-up',
  'retired-first-day', 'retired-first-buy', 'retired-payday', 'retired-rentday',
];

/** 나8의 네 묶음. 이 차례로 본다 */
export const DAILY_LINE_V3_BEFORE: DailyLineRuleV3[] = [
  {
    id: 'quiet-day',
    note: '마. 큰 사건 뒤 조용한 날 (반대매매, 파산, 퇴사, 이별, 희망퇴직 신청, 마지막 출근과 그 뒤 3거래일)',
    priority: 0,
    chance: 1,
    when: {},
    needs: ['quiet'],
    lines: [
      '컵 하나를 씻어 엎어 두었다.',
      '저녁을 먹었다. 그것도 일이다.',
      '불을 일찍 껐다.',
      '빨래를 걷어 개켜 두었다.',
      '신발을 현관에 가지런히 놓았다.',
      '충전기를 꽂고 화면을 엎어 놨다.',
      '시세는 봤다. 본 것으로 끝냈다.',
      '휴대폰이 조용한 하루였다.',
      '알람은 평소대로 울렸다.',
    ],
  },
  {
    id: 'repay-down',
    note: '나. 빚 갚은 날 (갚는 중이고 지난 결산보다 채무가 줄었다)',
    priority: 0,
    chance: 1,
    when: {},
    needs: ['repaying', 'debtDown'],
    lines: [
      '오늘도 빚이 조금 줄었다. 조금.',
      '장부에 줄 하나를 그었다.',
      '갚았다. 남은 것은 내일의 일이다.',
      '빚이 줄었다. 통장도 같이 줄었다.',
      '월급이 들렀다가 빚으로 갔다.',
      '오늘 번 돈은 주인이 따로 있었다.',
    ],
  },
  {
    id: 'repay-still',
    note: '다. 빚이 그대로거나 는 날 (갚는 중이고 채무가 줄지 않았다)',
    priority: 0,
    chance: 1,
    when: {},
    needs: ['repaying'],
    unless: ['debtDown'],
    lines: [
      '빚은 그대로다. 날짜만 바뀌었다.',
      '장부를 펼쳤다가 그대로 덮었다.',
      '갚을 돈이 없는 날은 조용히 간다.',
      '빚은 쉬는 날이 없다.',
      '빚이 늘었다. 생활비는 성실하다.',
      '오늘 쓴 밥값이 장부에 올라갔다.',
    ],
  },
  {
    id: 'jobless-day',
    note: '라. 직장 없는 날 (67세 은퇴 판 제외, 거래 없음, 재기 중 아님). 뽑히지 않으면 공통 층에서 고른다',
    priority: 0,
    chance: 0.3,
    when: { traded: false },
    needs: ['jobless'],
    lines: [
      '출근을 안 했다. 퇴근도 못 했다.',
      '빨래를 갰다. 평일 낮이었다.',
      '알람 없이 일어났다. 장은 제때 열렸다.',
      '평일 낮의 놀이터 그네가 비어 있었다.',
      '오늘도 지출만 성실했다.',
      '이력서 파일을 열었다가 닫았다.',
      '점심을 혼자 먹었다. 내기는 없었다.',
    ],
  },
];

/** 갚는 중인 날의 결산 창이 고정 문장 대신 그날의 한 줄을 쓰는 묶음(마·나·다) (src/ui/RecoverySettlement.tsx) */
export const REPAYING_LINE_RULES: ReadonlySet<string> = new Set(['quiet-day', 'repay-down', 'repay-still']);

/** 주말 요약의 조용한 문장(나8 「마」). 주말 묶음 가운데 가장 먼저 본다 */
export const QUIET_WEEKEND_LINES: DailyLineRuleV3 = {
  id: 'quiet-weekend',
  note: '마. 큰 사건 뒤 조용한 주말 (장소·한 일·요일·날수를 말하지 않는다)',
  priority: 100,
  chance: 1,
  on: 'weekend',
  when: {},
  needs: ['quiet'],
  lines: [
    '쉬는 날이 지나갔다. 장은 다시 열린다.',
    '주말에는 장이 안 열렸다. 다행이다.',
    '쉬는 날에는 문자가 덜 왔다.',
    '쉬는 동안 달력이 넘어갔다.',
  ],
};

/**
 * 문장마다 붙는 조건. 그 문장이 거짓이 되는 날에는 빼고 고른다(나8 「거짓이 되는 때」, 10-retired-lines 12절).
 * 지금 문장(DAILY_LINES)은 글을 바꾸지 않고 새 판에서만 여기 조건을 더한다.
 */
export const DAILY_LINE_V3_LINE_RULES: Record<string, Pick<DailyLineRuleV3, 'needs' | 'unless'>> = {
  // 마
  '시세는 봤다. 본 것으로 끝냈다.': { unless: ['traded'] },
  '휴대폰이 조용한 하루였다.': { unless: ['cardToday'] },
  '알람은 평소대로 울렸다.': { needs: ['employed'] },
  // 나
  '빚이 줄었다. 통장도 같이 줄었다.': { unless: ['incomeToday'] },
  '월급이 들렀다가 빚으로 갔다.': { needs: ['salaryToday'] },
  '오늘 번 돈은 주인이 따로 있었다.': { needs: ['incomeToday'] },
  // 다
  '빚이 늘었다. 생활비는 성실하다.': { needs: ['debtUp'] },
  '오늘 쓴 밥값이 장부에 올라갔다.': { needs: ['debtUp'] },
  // 라
  '이력서 파일을 열었다가 닫았다.': { unless: ['appliedToday'] },
  // 가. no-holdings
  '현금이 최고다. 재미는 없다.': { unless: ['noCash', 'onCredit'] },
  '안 샀으니 안 잃었다. 안 벌기도 했다.': { unless: ['buyBlocked'] },
  '쉬는 것도 투자라고 했다. 누가 그랬다.': { unless: ['buyBlocked'] },
  '살까 말까 하다 장이 끝났다.': { unless: ['buyBlocked', 'noCash'] },
  '현금은 그대로다. 물가만 올랐다.': { unless: ['cashMoved'] },
  // 가. pnl-flat (「오늘도 무사히」는 retired-flat에도 있다. 같은 까닭으로 같이 뺀다)
  '본전이다. 본전이 이렇게 반가울 줄이야.': { needs: ['holding'] },
  '오르지도 내리지도 않았다. 나처럼 성실하다.': { needs: ['holding'] },
  '오늘도 무사히. 무사한 게 어디냐.': { unless: ['quiet', 'recovery', 'onCredit'] },
  '아무 일도 없었다. 차트에도, 나에게도.': { unless: ['cardToday'] },
  '하루 종일 들여다봤는데 그대로다.': { needs: ['holding'] },
  '오늘의 손익은 소수점 아래에 있다.': { unless: ['pnlZero'] },
  // 가. weekend (주말 요약)
  '푹 쉬었다. 계좌도 푹 쉬었다.': { unless: ['race'] },
  '쉬는 날이 제일 마음 편한 날이다.': { unless: ['quiet'] },
  '장이 쉬는 날엔 계좌가 착하다.': { needs: ['holding'] },
  // 일터 없는 판: 가게 알바를 한 날 (12절)
  '쉬는 건 나고 손가락은 현역이다.': { unless: ['shopShift'] },
};

/**
 * 일터가 없는 판의 묶음(10-retired-lines 2절·4절). needs: ['retired67']가 붙은 것이 67세 층, 나머지가 공통 층이다.
 * retired-day·monday·friday는 가게 알바를 한 날 쓰지 않는다(12절).
 */
export const RETIRED_DAILY_LINES_V3: DailyLineRuleV3[] = [
  {
    id: 'retired-lower-held',
    note: '가진 종목이 하한가',
    priority: 95,
    chance: 1,
    when: { flags: ['lowerHeld'], pnlMax: 5 },
    lines: [
      '하한가다. 숨을 사무실도 없다.',
      '하한가에 물렸다. 밥은 넘어갔다.',
      '파란 막대 하나가 하루를 다 썼다.',
      '하한가다. 방 안이 한 칸 더 조용해졌다.',
    ],
  },
  {
    id: 'retired-upper-held',
    note: '가진 종목이 상한가',
    priority: 94,
    chance: 1,
    when: { flags: ['upperHeld'], pnlMin: -5 },
    lines: [
      '상한가다. 집 안을 두 바퀴 돌았다.',
      '상한가다. 저녁상에 계란을 하나 더 깼다.',
      '상한가를 조용히 봤다. 속으로만 시끄럽다.',
      '천장에 닿은 건 주가다. 나는 방바닥이다.',
    ],
  },
  {
    id: 'retired-big-down',
    note: '크게 잃은 날',
    priority: 92,
    chance: 1,
    when: { pnlMax: -5 },
    lines: [
      '크게 잃었다. 오늘은 저녁 생각이 안 난다.',
      '크게 빠졌다. 내 결재로 산 주식이다.',
      '잃은 돈을 생활비 날수로 셌다. 길다.',
      '크게 잃은 날에도 여덟 시는 온다.',
      '계좌가 푹 꺼졌다. 소파도 푹 꺼졌다.',
      '크게 잃었다. 한참 창밖만 봤다.',
    ],
  },
  {
    id: 'retired-big-up',
    note: '크게 번 날',
    priority: 92,
    chance: 1,
    when: { pnlMin: 5 },
    lines: [
      '월급 없이 번 돈이다. 낯설게 반갑다.',
      '크게 벌었다. 사표 쓸 회사가 없다.',
      '큰 수익이다. 심장이 먼저 알았다.',
      '크게 올랐다. 방 안에서 주먹을 쥐었다.',
      '많이 벌었다. 내일이 조금 무섭다.',
      '크게 벌었다. 저녁을 서서 먹을 뻔했다.',
    ],
  },
  {
    id: 'retired-minus-cash',
    note: '현금이 0원 아래',
    priority: 90,
    chance: 1,
    when: { flags: ['minusCash'] },
    lines: [
      '현금이 바닥 아래로 갔다. 지하가 있었다.',
      '쓴 돈이 가진 돈을 넘었다. 산수는 정직하다.',
      '잔액이 마이너스다. 숫자는 예의가 없다.',
      '메울 돈을 궁리한다. 궁리는 공짜다.',
      '통장이 바닥을 뚫었다. 공사 소리는 없었다.',
    ],
  },
  {
    id: 'retired-first-day',
    note: '67세의 첫 결산',
    priority: 88,
    chance: 1,
    when: { special: ['gameFirstDay'] },
    needs: ['retired67'],
    lines: [
      '예순일곱의 첫 결산이다. 조용하다.',
      '예순일곱에도 호가창은 그대로다.',
      '예순일곱 살의 첫 줄이 이렇게 적혔다.',
    ],
  },
  {
    id: 'retired-first-buy',
    note: '67세 장의 첫 매수',
    priority: 86,
    chance: 1,
    when: { flags: ['firstBuy'] },
    needs: ['retired67'],
    lines: [
      '다시 주주가 됐다. 걱정이 제자리를 찾았다.',
      '기어이 샀다. 영수증 없는 장보기다.',
      '빈 칸에 종목이 생겼다. 손님이 든 것 같다.',
    ],
  },
  {
    id: 'retired-sold-then-rose',
    note: '팔고 나니 오른 날',
    priority: 85,
    chance: 0.35,
    when: { flags: ['soldThenRose'], pnlMax: 1 },
    lines: [
      '팔고 나니 오른다. 순서가 늘 이렇다.',
      '판 주식이 올랐다. 인사도 없이 갔다.',
      '팔았더니 올랐다. 덕을 쌓은 셈 친다.',
      '놓친 수익을 셈했다. 저녁이 식었다.',
    ],
  },
  {
    id: 'retired-bought-then-fell',
    note: '사자마자 내린 날',
    priority: 84,
    chance: 0.35,
    when: { flags: ['boughtThenFell'], pnlMax: 0 },
    lines: [
      '사자마자 내렸다. 단골이라고 안 봐준다.',
      '샀더니 내린다. 시장은 나를 기억한다.',
      '산 값이 금세 옛날 값이 됐다.',
      '오늘 산 주식과 벌써 서먹하다.',
    ],
  },
  {
    id: 'retired-loss-streak',
    note: '사흘 이상 내리 잃는 중',
    priority: 75,
    chance: 0.5,
    when: { lossStreak: 3 },
    lines: [
      '며칠째 내린다. 내리막도 길이라고 친다.',
      '또 내렸다. 어제도 본 장면이다.',
      '파란 날이 줄을 섰다. 번호표는 안 뽑았다.',
      '계좌가 연일 살이 빠진다. 나는 안 빠진다.',
      '연일 내린다. 한숨이 운동이 됐다.',
      '잃는 날이 길다. 긴 건 자신 있다.',
      '내리는 데도 순서가 있다. 오늘도 내 차례다.',
      '며칠째 잃는다. 바닥은 소문만 무성하다.',
    ],
  },
  {
    id: 'retired-win-streak',
    note: '사흘 이상 내리 버는 중',
    priority: 74,
    chance: 0.45,
    when: { winStreak: 3 },
    lines: [
      '연일 오른다. 들뜨면 꼭 끝나더라.',
      '며칠째 빨갛다. 혈색이 도는 건 계좌다.',
      '연일 벌었다. 씀씀이는 그대로 뒀다.',
      '며칠을 올랐다. 운을 아껴 쓰고 싶다.',
      '잘 오른다. 자랑은 꾹 참는 중이다.',
      '연일 빨갛다. 이럴 때 꼭 뭘 사고 싶다.',
      '빨간 날이 이어진다. 달력 얘기가 아니다.',
      '연일 올랐다. 겸손해지려고 애쓴다.',
    ],
  },
  {
    id: 'retired-last-trading-day',
    note: '폐장일',
    priority: 70,
    chance: 1,
    when: { special: ['lastTradingDay'] },
    needs: ['retired67'],
    lines: [
      '올해 장이 닫혔다. 나는 아직 열려 있다.',
      '폐장이다. 올해도 개미로 마쳤다.',
      '스물아홉에 시작해 서른아홉 번째 폐장.',
    ],
  },
  {
    id: 'retired-first-trading-day',
    note: '새해 개장일',
    priority: 70,
    chance: 1,
    when: { special: ['firstTradingDay'] },
    needs: ['retired67'],
    lines: [
      '새해 목표를 안 적었다. 그게 목표다.',
      '새해다. 다짐 대신 물을 한 잔 마셨다.',
      '새해 첫 장이 열렸다. 나도 눈을 떴다.',
      '해가 바뀌었다. 나는 덜 바뀌었다.',
    ],
  },
  {
    id: 'retired-year-end',
    note: '연말(12-20~12-31)',
    priority: 68,
    chance: 1,
    when: { special: ['yearEnd'] },
    needs: ['retired67'],
    lines: [
      '달력이 한 장 남았다. 그 한 장이 버틴다.',
      '연말 정산할 월급이 없다. 편하다.',
      '올해도 부자는 못 됐다. 올해도 살았다.',
      '한 해가 간다. 붙잡을 종목이 아니다.',
      '버릴 것을 골랐다. 고르다가 도로 넣었다.',
      '올해 한 일을 세어 봤다. 금방 끝났다.',
      '거리는 반짝인다는데 내 창은 그대로다.',
      '한 해가 저문다. 정산은 마음으로 먼저 했다.',
    ],
  },
  {
    id: 'retired-new-year',
    note: '새해 첫 주(01-01~01-07)',
    priority: 67,
    chance: 1,
    when: { special: ['newYear'] },
    needs: ['retired67'],
    lines: [
      '새해 며칠이 벌써 헌 날이 됐다.',
      '새 달력은 아직 빳빳하다.',
      '덕담을 들을 나이에서 할 나이가 됐다.',
      '새해 운세를 봤다. 재물운은 건너뛰었다.',
      '올해는 덜 조급하기로 했다. 벌써 급하다.',
    ],
  },
  {
    id: 'retired-payday',
    note: '월급 없는 월급날',
    priority: 64,
    chance: 0.6,
    when: { special: ['payday'] },
    lines: [
      '월급날이다. 통장은 그 날짜를 잊었다.',
      '월급날이었다. 남들의 월급날이었다.',
      '월급날에 설레던 버릇이 아직 남았다.',
      '월급날이 달력에서 보통 날이 됐다.',
    ],
  },
  {
    id: 'retired-rentday',
    note: '월세 내는 날',
    priority: 62,
    chance: 0.6,
    when: { special: ['rentday'] },
    lines: [
      '월세가 나갔다. 들어올 날짜는 없다.',
      '달이 바뀌었다. 집이 먼저 제 몫을 챙겼다.',
      '월세는 달을 거르지 않는다. 배울 점이다.',
      '월세가 빠졌다. 통장이 한 칸 내려앉았다.',
      '월세가 나갔다. 올해도 개근이다.',
    ],
  },
  {
    id: 'retired-ginkgo',
    note: '은행잎(10-20~11-10)',
    priority: 60,
    chance: 0.5,
    when: { special: ['ginkgo'] },
    lines: [
      '은행잎이 노랗다. 계좌에 없는 색이다.',
      '은행 냄새가 신발에 묻어 들어왔다.',
      '떨어지는 걸 줍는 버릇이 잎에도 나온다.',
      '나무가 잎을 판다. 손절은 아닌 듯하다.',
      '가로수가 가벼워졌다. 한 해도 그렇다.',
      '은행잎이 진다. 치우는 사람이 따로 있다.',
    ],
  },
  {
    id: 'retired-traded',
    note: '거래한 날',
    priority: 58,
    chance: 0.35,
    when: { traded: true },
    lines: [
      '주문을 넣었다. 손끝이 아직 기억한다.',
      '체결됐다. 오늘 제일 빠른 답장이었다.',
      '오늘은 구경꾼이 아니었다. 선수였다.',
      '확인 버튼 앞에서 숨을 한 번 골랐다.',
      '주문 하나에도 하루에 제목이 붙는다.',
      '쉬는 건 나고 손가락은 현역이다.',
      '거래 내역이 늘었다. 일기 같다.',
      '눌렀다. 생각은 그다음에 했다. 늘 그렇다.',
      '주문 넣고 나서 괜히 자세를 고쳐 앉았다.',
      '오늘 장에 내 발자국이 하나 찍혔다.',
      '주문은 잠깐이고 돌아본 건 종일이다.',
      '오늘치 긴장은 장중에 다 썼다.',
    ],
  },
  {
    id: 'retired-monday',
    note: '월요일',
    priority: 50,
    chance: 0.2,
    when: { special: ['monday'] },
    needs: ['retired67'],
    unless: ['shopShift'],
    lines: [
      '월요일이다. 일요일 밤이 길지 않았다.',
      '월요병이 나았다. 약은 은퇴였다.',
      '월요일 아침이 남의 일이 됐다.',
      '월요일이다. 장이 열려서 알았다.',
      '월요일을 미워하던 시절이 가끔 그립다.',
      '월요일 아침 지하철은 나 없이도 만원이다.',
    ],
  },
  {
    id: 'retired-friday',
    note: '금요일',
    priority: 50,
    chance: 0.2,
    when: { special: ['friday'] },
    needs: ['retired67'],
    unless: ['shopShift'],
    lines: [
      '금요일이다. 내게는 그냥 닷새째다.',
      '불금이라는데 나는 매일이 금요일이다.',
      '금요일 저녁이 예전만큼 설레지 않는다.',
      '주말이 온다. 장만 쉰다. 나는 원래 쉰다.',
      '퇴근길이 부럽다. 퇴근 말고 퇴근길이.',
      '금요일이다. 주말 계획은 평일과 같다.',
    ],
  },
  {
    id: 'retired-snow',
    note: '눈 오는 날',
    priority: 46,
    chance: 0.7,
    when: { weather: ['snow'] },
    lines: [
      '눈이 온다. 서둘러 나설 아침이 없다.',
      '눈이 쌓였다. 첫 발자국은 양보했다.',
      '눈 오는 날은 세상이 음소거다.',
      '눈이 쌓인다. 쌓이는 건 구경만 해도 좋다.',
      '창밖이 하얗다. 보리차가 더 뜨겁다.',
    ],
  },
  {
    id: 'retired-rain',
    note: '비 오는 날',
    priority: 44,
    chance: 0.45,
    when: { weather: ['rain'] },
    lines: [
      '비가 온다. 출근길 우산은 남의 일이다.',
      '비 오는 날은 창이 텔레비전이다.',
      '비가 와도 장은 우산 없이 열린다.',
      '창틀에 빗물이 고였다. 닦을 시간은 많다.',
      '비가 와서 하루가 반 뼘 짧았다.',
      '비 냄새가 난다. 흙이 어디 남아 있었나.',
      '빗소리가 낮잠을 자꾸 부른다.',
      '빗줄기를 셌다. 세다 말았다.',
      '비가 그치길 기다렸다. 기다리는 건 잘한다.',
      '빗방울이 유리에서 달리기를 한다. 응원했다.',
    ],
  },
  {
    id: 'retired-cloudy',
    note: '흐린 날',
    priority: 42,
    chance: 0.22,
    when: { weather: ['cloudy'] },
    lines: [
      '하늘이 흐리다. 보합 같은 날씨다.',
      '구름이 낮다. 천장이 하나 더 생겼다.',
      '흐린 날은 시계를 자주 본다.',
      '해가 안 나왔다. 빨래가 나를 원망한다.',
      '흐리기만 하고 비는 안 왔다. 관망세다.',
      '종일 저녁 같았다. 저녁은 금방 왔다.',
      '흐리다. 그림자가 하루 쉬었다.',
    ],
  },
  {
    id: 'retired-clear',
    note: '맑은 날',
    priority: 42,
    chance: 0.15,
    when: { weather: ['clear'] },
    lines: [
      '날이 좋다. 날씨는 수익률을 모른다.',
      '볕이 창가까지 들어왔다. 공짜다.',
      '맑았다. 이불을 널기 좋은 날이었다.',
      '하늘이 파랗다. 이 파랑은 괜찮다.',
      '해가 길게 들었다. 먼지가 다 보인다.',
      '맑았다. 호재도 악재도 아닌 맑음.',
      '구름 한 점 없다. 하늘이 휴장한 것 같다.',
      '날이 맑아서 걱정이 좀 머쓱하다.',
    ],
  },
  {
    id: 'retired-spring',
    note: '봄',
    priority: 40,
    chance: 0.3,
    when: { season: ['spring'] },
    lines: [
      '봄이다. 꽃은 물타기 없이도 핀다.',
      '창을 여니 봄이 먼저 들어왔다.',
      '두꺼운 이불을 넣을 때가 됐다.',
      '봄이라 졸리다. 졸음이 상한가다.',
      '해마다 봄인데 해마다 처음 같다.',
      '봄바람이 분다. 계획에 없던 기분이 든다.',
    ],
  },
  {
    id: 'retired-summer',
    note: '여름',
    priority: 40,
    chance: 0.3,
    when: { season: ['summer'] },
    lines: [
      '선풍기가 고개를 젓는다. 나도 젓는다.',
      '여름 해는 길다. 장 끝나고도 한참 낮이다.',
      '얼음이 금방 녹는다. 여름은 성질이 급하다.',
      '아이스크림 값이 내 기억과 다르다.',
      '여름밤은 늦게 온다. 결산은 제때 온다.',
      '매미가 운다. 저쪽도 사정이 있겠지.',
    ],
  },
  {
    id: 'retired-autumn',
    note: '가을',
    priority: 40,
    chance: 0.3,
    when: { season: ['autumn'] },
    lines: [
      '바람이 식었다. 긴소매를 꺼냈다.',
      '가을이다. 익을 것은 다 익는다. 나만 빼고.',
      '해가 짧아졌다. 저녁이 한 발 빨리 온다.',
      '달력이 얇아졌다. 벽이 조금 넓어졌다.',
      '여름옷을 넣었다. 한 계절을 정리했다.',
      '하늘이 높아졌다. 올려다볼 시간은 있다.',
    ],
  },
  {
    id: 'retired-winter',
    note: '겨울',
    priority: 40,
    chance: 0.3,
    when: { season: ['winter'] },
    lines: [
      '보일러가 돈다. 이 집에서 제일 바쁘다.',
      '양말을 두 켤레 신었다. 겨울의 복층이다.',
      '귤껍질이 쌓였다. 오늘의 실적이다.',
      '이불 밖은 춥고 장은 이불 밖에 있다.',
      '입김이 나왔다. 집 안에서였다.',
      '겨울밤이 길다. 생각이 야근을 한다.',
    ],
  },
  {
    id: 'retired-day',
    note: '예순일곱의 하루',
    priority: 36,
    chance: 0.5,
    when: {},
    needs: ['retired67'],
    unless: ['shopShift'],
    lines: [
      '퇴근이 없으니 하루의 끝이 흐리다.',
      '저녁 여덟 시. 하루를 한 줄로 줄인다.',
      '명함이 없다. 이름만으로 충분한 하루였다.',
      '서두를 일이 없는데 밥은 아직 빨리 먹는다.',
      '하루는 긴데 한 해는 짧다. 셈이 안 맞는다.',
      '아직도 평일과 주말을 가려 산다. 버릇이다.',
      '시간이 많다. 돈으로 바꿔 주는 데는 없다.',
      '글씨가 해마다 작아진다. 글씨 탓이다.',
      '결재받을 일이 없다. 점심도 내가 정한다.',
      '예순일곱에도 본전이라는 말에 귀가 선다.',
      '스물아홉의 나는 이 나이를 셈에 안 넣었다.',
      '젊어서는 시간이 없었고 지금은 핑계가 없다.',
      '바쁘지 않은데 하루가 모자란 날이 있다.',
      '누가 물으면 잘 지낸다고 할 하루였다.',
      '오늘도 세상은 나 없이 잘 돌아갔다.',
      '혼잣말이 늘었다. 대답도 내가 한다.',
      '뉴스에 내 얘기는 오늘도 없었다.',
      '늙는 것도 장기 투자다. 손절이 없다.',
      '서른여덟 해를 봤는데 내일 장은 모른다.',
      '나이는 복리로 붙는다. 이자는 주름이다.',
      '경력이 길다. 수익률은 경력을 안 따진다.',
      '점심과 저녁 사이가 생각보다 길다.',
      '옛날의 나에게 종목 하나만 일러 주고 싶다.',
      '갈 곳이 정해진 아침이 가끔 생각난다.',
      '하루를 다 쓰고도 거스름돈이 남는다.',
      '저녁이 되니 하루가 있었던 것 같다.',
      '쉬는 게 일인데 아직 수습이다.',
      '오늘 할 일을 다 했다. 원래 몇 개 없었다.',
      '느려진 건 걸음이고 급한 건 여전히 성미다.',
      '어른이 되면 알 줄 알았다. 아직 모른다.',
      '이 나이에도 내일 장이 궁금하다. 다행이다.',
      '나이는 안 세고 잔고는 센다.',
      '한 줄 쓰려고 하루를 살았나 싶다.',
      '쓸 데는 줄었는데 쓸 돈도 줄었다.',
    ],
  },
  {
    id: 'retired-no-holdings',
    note: '주식이 없고 거래도 없는 날',
    priority: 30,
    chance: 1,
    when: { flags: ['noHoldings'], traded: false },
    lines: [
      '주식이 없다. 걱정이 갈 데를 잃었다.',
      '오늘 수익률 0.00%. 소수점까지 깨끗하다.',
      '장은 열렸고 닫혔다. 나와는 무관하게.',
      '안 사는 것도 포지션이라고 배웠다.',
      '주식 칸이 비었다. 조용한 게 흠이다.',
      '보유 종목 0개. 응원할 팀이 사라졌다.',
      '오늘 나간 돈에 주식 탓은 없다.',
      '매수 버튼이 오늘은 그냥 그림이었다.',
      '개미인데 짐이 없다. 그냥 걷는 개미다.',
      '올라도 배 안 아픈 날이다. 귀하다.',
      '어느 회사 사정도 오늘은 남의 사정이다.',
      '평단이 없다. 본전 생각도 쉴 수 있다.',
      '물릴 것이 없으니 풀릴 것도 없다.',
      '현금은 오르내리지 않는다. 줄 뿐이다.',
      '주식을 안 들고 잔다. 꿈이 가볍다.',
      '시장이 기침해도 오늘은 안 옮는다.',
      '오늘 호가창은 남의 집 창문이었다.',
      '살까 말까를 내일로 넘겼다. 내일도 있다.',
      '수익도 손실도 없는 날은 기록이 얇다.',
      '주식 없이 하루가 갔다. 생각보다 멀쩡하다.',
      '빨간색도 파란색도 내 색이 아닌 날이다.',
      '오늘 내 계좌에서 제일 바쁜 건 날짜였다.',
      '오늘은 맞혀도 틀려도 상금이 없다.',
      '쥔 게 없으니 손이 심심하다.',
    ],
  },
  {
    id: 'retired-no-trade',
    note: '들고만 있고 거래하지 않은 날',
    priority: 30,
    chance: 0.35,
    when: { flags: ['noTrade'], pnlMin: -3, pnlMax: 3 },
    lines: [
      '나는 가만있고 주가만 출근했다.',
      '묵혀 둔다. 장아찌도 그렇게 됐다.',
      '오늘 주문 0건. 증권사만 심심했다.',
      '보유는 자면서도 할 수 있는 일이다.',
      '사지도 팔지도 않았다. 시세만 다녀갔다.',
      '종목과 나, 서로 말이 없는 하루였다.',
      '주식은 그 자리에 있다. 나도 그 자리다.',
      '기다린다. 뭘 기다리는지는 가끔 잊는다.',
      '오늘 한 매매는 마음속으로 두 번이다.',
      '가만히 있었다. 그것도 한 수라고 친다.',
      '장 앞에서 뒷짐만 졌다.',
      '들고 있는 주식에 안부만 물었다.',
    ],
  },
  {
    id: 'retired-down',
    note: '꽤 잃은 날',
    priority: 20,
    chance: 1,
    when: { pnlMin: -5, pnlMax: -2 },
    lines: [
      '꽤 빠졌다. 숟가락이 평소보다 무겁다.',
      '잃었다. 며칠 치 장바구니로 환산해 봤다.',
      '파란 숫자 앞에서 헛기침을 했다.',
      '잃은 날은 시계 초침이 크게 들린다.',
      '많이 내렸다. 밥솥만 평소대로 김을 낸다.',
      '잃었다. 내 탓 할 시간이 넉넉하다.',
      '꽤 잃었다. 일찍 누워도 잠은 늦다.',
      '차트가 미끄럼틀이었다. 나만 안 신났다.',
    ],
  },
  {
    id: 'retired-small-down',
    note: '조금 잃은 날',
    priority: 20,
    chance: 1,
    when: { pnlMin: -2, pnlMax: 0 },
    lines: [
      '조금 잃었다. 콩나물값이라고 해 둔다.',
      '살짝 내렸다. 한숨은 반만 쉬었다.',
      '약간 잃었다. 얼굴에는 안 썼다.',
      '조금 내렸다. 내일 볼 이유가 생겼다.',
      '잔돈만큼 잃었다. 잔돈은 원래 잘 잃는다.',
      '소폭 하락. 내 기분도 소폭이다.',
      '조금 내린 날은 저녁이 조금 짜다.',
      '오늘은 졌다. 근소한 차이였다.',
      '수업료를 냈다. 학기가 좀 길다.',
      '계좌가 아프다. 나도 조금 아프다.',
    ],
  },
  {
    id: 'retired-small-up',
    note: '조금 번 날',
    priority: 20,
    chance: 1,
    when: { pnlMin: Number.EPSILON, pnlMax: 2 },
    lines: [
      '조금 벌었다. 두부 몇 모 값이다.',
      '약간 올랐다. 밥이 달았다.',
      '벌었다. 월급에 댈 건 아니지만 내 돈이다.',
      '번 돈이 생활비 옆에 조용히 앉았다.',
      '약간 벌었다. 웃음은 아껴서 한 번만.',
      '오른 만큼만 기분이 좋다. 정직하다.',
      '조금 벌었다. 영수증을 덜 무섭게 본다.',
      '빨갛게 끝났다. 뉴스가 덜 시끄럽다.',
      '올랐다. 누구한테 고맙다고 할지 모르겠다.',
      '오늘 저녁 반찬이 하나 늘었다.',
    ],
  },
  {
    id: 'retired-up',
    note: '꽤 번 날',
    priority: 20,
    chance: 1,
    when: { pnlMin: 2, pnlMax: 5 },
    lines: [
      '꽤 벌었다. 거울 속 얼굴이 좀 펴졌다.',
      '올랐다. 계단을 한 칸씩 건너뛰고 싶다.',
      '꽤 올랐다. 설거지를 하며 웃었다.',
      '벌었다. 오늘은 계좌가 나를 부양한다.',
      '오른 날은 밤이 길어도 괜찮다.',
      '꽤 벌었다. 숫자를 소리 내어 읽었다.',
      '수익률을 소수점까지 외웠다.',
      '계좌를 자꾸 열어 본다. 또 봐도 빨갛다.',
    ],
  },
  {
    id: 'retired-flat',
    note: '그 밖의 날',
    priority: 0,
    chance: 1,
    when: {},
    lines: [
      '계좌가 숨만 쉬었다.',
      '제자리걸음도 걸음이다.',
      '오늘도 무사히. 무사한 게 어디냐.',
    ],
  },
];
