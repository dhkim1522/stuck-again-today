// 주가 모델 수치. 검증 도구로 그래프를 보며 조정한다.
// 값은 대부분 "로그 가격" 단위: 0.01 ≈ 1%, 0.1 ≈ 10%.
// 반감기(halfLife)는 거래일 단위: 충격이 절반으로 줄어드는 데 걸리는 날 수.

export const MARKET = {
  /** 하루 상·하한가 (정규장 종가 기준 ±30%) */
  priceLimit: 0.3,

  /** 1겹. 기업 가치: 하루 흔들림 (회사 크기별) */
  value: {
    dailySd: { large: 0.006, mid: 0.009, small: 0.014 },
  },

  /** 2겹. 시장 심리 (공포와 탐욕). 모든 종목에 함께 걸린다 */
  marketMood: { halfLife: 15, sd: 0.03 },
  /** 2겹. 업종 분위기 */
  sectorMood: { halfLife: 8, sd: 0.025 },
  /** 2겹. 종목 하나만의 분위기 (회사 크기별 흔들림) */
  stockMood: {
    halfLife: 4,
    sd: { large: 0.02, mid: 0.03, small: 0.045 },
  },

  /** 하루 안의 잔물결 (몇십 분 단위로 오르내리는 출렁임) */
  ripple: { halfLifeMinutes: 25, sd: { large: 0.003, mid: 0.005, small: 0.008 } },

  /** 밤사이(장 마감~다음 날 개장) 쌓이는 흔들림이 하루치의 몇 할인가. 주말·공휴일은 쉰 날마다 더 커진다 */
  overnight: { share: 0.22, perExtraDay: 0.25 },

  /** 장 구분별 거래 활발함 (흔들림 크기). 정규장 = 1 */
  activity: {
    pre: 0.35,
    regular: 1.0,
    regularOpenBoost: 2.5, // 09:00~09:30
    regularCloseBoost: 1.6, // 15:00~15:30
    after: 0.22,
  },

  /** 4겹. 세력: 소형주(pumpable)를 조용히 모았다가 띄우고 던진다 */
  pump: {
    /** 하루에 세력이 붙을 확률 (평균 몇 거래일에 한 번인지의 역수). 회사가 클수록 드물다 */
    dailyChance: { large: 0, mid: 1 / 120, small: 1 / 70 },
    accumulate: { days: [3, 7], rise: [0.03, 0.08] },
    /** 띄우는 크기 (0.35 ≈ +42%, 1.0 ≈ +170%). 회사가 클수록 작다 */
    pump: { days: [1, 3], rise: { large: [0, 0], mid: [0.18, 0.45], small: [0.35, 1.0] } },
    dump: { days: [1, 3], to: [-0.12, 0.0] },
    fade: { halfLife: 4 },
    /** 띄울 때·던질 때 흔들림 배수 */
    volBoost: 2.2,
  },

  /** 3겹. 선반영: 소문이 가격에 스며드는 속도 (반감기, 거래일) */
  anticipation: { rumorHalfLife: 1.2, unwindHalfLife: 0.15 },
} as const;
