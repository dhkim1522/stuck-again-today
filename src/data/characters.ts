// 종목 성격. 종목의 움직임은 랜덤으로 정하지 않고, 종목마다 고른 성격을 따른다.
// 성격이 흔들림 크기, 시장·업종을 따라가는 정도, 세력이 붙는지, 뉴스에 얼마나 크게 반응하는지를 정한다.
//
// 값은 "로그 가격" 단위: 0.01 ≈ 1%.
// - valueSd: 기업 가치의 하루 흔들림
// - moodSd: 종목 분위기가 평소 벗어나는 폭 (클수록 출렁임)
// - rippleSd: 하루 안 잔물결 크기
// - marketBeta / sectorBeta: 시장 전체 / 업종 분위기를 따라가는 정도 (1 = 보통)
// - growth: 1년 동안 기업 가치가 평균적으로 커지는 정도 (0.08 = 8%)
// - pumpChance: 하루에 세력이 붙을 확률 (0 = 안 붙음). 1/90 = 평균 90거래일에 한 번
// - pumpRise: 세력이 띄우는 크기 (0.35 ≈ +42%, 1.0 ≈ +170%)
// - eventScale: 뉴스(이벤트)에 반응하는 크기 배수 (1 = 보통)

export interface Character {
  name: string;
  /** 플레이어에게 보여 줄 한 줄 설명 */
  blurb: string;
  valueSd: number;
  moodSd: number;
  rippleSd: number;
  marketBeta: number;
  sectorBeta: number;
  growth: number;
  pumpChance: number;
  pumpRise: readonly [number, number];
  eventScale: number;
}

export const CHARACTERS = {
  bluechip: {
    name: '우량 대형주',
    blurb: '업종 대표 회사. 시장과 함께 무난하게 움직인다.',
    valueSd: 0.006,
    moodSd: 0.017,
    rippleSd: 0.003,
    marketBeta: 1.0,
    sectorBeta: 0.9,
    growth: 0.07,
    pumpChance: 0,
    pumpRise: [0, 0],
    eventScale: 0.5,
  },
  defensive: {
    name: '방어주',
    blurb: '배당 주고 꾸준히 버는 회사. 불황에도 덜 빠진다. 대신 잘 안 오른다.',
    valueSd: 0.004,
    moodSd: 0.012,
    rippleSd: 0.002,
    marketBeta: 0.55,
    sectorBeta: 0.7,
    growth: 0.03,
    pumpChance: 0,
    pumpRise: [0, 0],
    eventScale: 0.35,
  },
  cyclical: {
    name: '경기민감주',
    blurb: '경기와 업황을 크게 탄다. 좋을 때 많이 오르고 나쁠 때 많이 빠진다.',
    valueSd: 0.008,
    moodSd: 0.025,
    rippleSd: 0.004,
    marketBeta: 1.2,
    sectorBeta: 1.4,
    growth: 0.03,
    pumpChance: 0,
    pumpRise: [0, 0],
    eventScale: 0.8,
  },
  growth: {
    name: '성장주',
    blurb: '미래 기대로 비싸게 거래된다. 기대가 꺾이면 크게 빠진다.',
    valueSd: 0.011,
    moodSd: 0.03,
    rippleSd: 0.005,
    marketBeta: 1.3,
    sectorBeta: 1.2,
    growth: 0.12,
    pumpChance: 0,
    pumpRise: [0, 0],
    eventScale: 0.9,
  },
  theme: {
    name: '테마주',
    blurb: '작은 회사. 관련 뉴스가 뜨면 업종보다 훨씬 크게 몰려다닌다.',
    valueSd: 0.012,
    moodSd: 0.045,
    rippleSd: 0.008,
    marketBeta: 1.2,
    sectorBeta: 2.0,
    growth: 0.0,
    pumpChance: 1 / 160,
    pumpRise: [0.18, 0.5],
    eventScale: 1.2,
  },
  dream: {
    name: '꿈주',
    blurb: '신약·신기술 하나에 운명을 건 회사. 매출은 적고 기대와 실망이 극단적이다.',
    valueSd: 0.015,
    moodSd: 0.055,
    rippleSd: 0.009,
    marketBeta: 1.2,
    sectorBeta: 1.5,
    growth: -0.02,
    pumpChance: 1 / 110,
    pumpRise: [0.3, 0.85],
    eventScale: 1.5,
  },
  penny: {
    name: '동전주',
    blurb: '천 원대 작은 회사. 뉴스보다 세력이 주가를 만든다. 물리면 오래 간다.',
    valueSd: 0.018,
    moodSd: 0.06,
    rippleSd: 0.012,
    marketBeta: 1.0,
    sectorBeta: 1.0,
    growth: -0.06,
    pumpChance: 1 / 60,
    pumpRise: [0.4, 1.1],
    eventScale: 1.0,
  },
} as const satisfies Record<string, Character>;

export type CharacterId = keyof typeof CHARACTERS;
