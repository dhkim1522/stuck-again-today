// 주인공의 돈 (기획서 6장). 2026-11-14 사용자가 "보통" 살림을 골랐다: 한 달에 약 94만 원이 남는다(37%).
// 주식을 안 하면 1년 뒤 약 1,600만 원. 바꾸면 npx tsx src/tools/player-months.ts로 1년을 굴려 본다.

export const MONEY = {
  /** 시작 자금 (꿈이었다 리셋 때도 이 금액으로) */
  startCash: 5_000_000,
  /** 월급 실수령. 월급날(conditions.ts의 payday: 25일, 쉬는 날이면 앞당김) 아침에 들어온다 */
  salary: 2_500_000,
  /** 월세·관리비. 월세 내는 날(rentday: 1일, 쉬는 날이면 미룸) 아침에 나간다 */
  rent: 650_000,
  /** 식비·교통비. 하루(주말·공휴일 포함)마다 아침에 나간다 */
  livingPerDay: 25_000,
  /** 돈이 빠져나가는 아침 시각 (기상) */
  morningMinute: 7 * 60,
} as const;

/** 생활 카드가 뜨는 빈도: 거래일 하루에 뜰 확률 (주 1~2회 → 0.3). 조건이 맞으면 반드시 뜨는 카드(always)는 따로 */
export const LIFE_CARD_DAILY_CHANCE = 0.3;
/** 생활 카드가 뜨는 시각 범위 (그날 0시부터 센 분) */
export const LIFE_CARD_MINUTES = { from: 7 * 60 + 20, to: 22 * 60 } as const;

/** "오늘의 한 줄": 최근 며칠 동안 쓴 문구는 다시 쓰지 않는다 */
export const DAILY_LINE_MEMORY = 10;
