import type { ScheduledEventStart } from '../engine/events.ts';
import type { EventTemplate } from './events.ts';

export interface LifeMarketSeriesEvents {
  templates: readonly EventTemplate[];
  schedule: readonly ScheduledEventStart[];
  closures: readonly { date: string; name: string }[];
  nextChapterVersion?: string;
  stockMoodHalfLife?: number;
}

const CURRENCY_SWAP: EventTemplate = {
  id: 'currency-swap',
  name: '통화스와프',
  layer: 'macro',
  weight: 0,
  days: 6,
  impact: {},
  start: 'swap',
  stages: {
    swap: {
      headline: true,
      tag: '공식 발표',
      title: '통화스와프 전격 발표',
      body: '외화 조달 통로가 열리면서 금융·항공·유통주가 일제히 반등했다. 수출주는 상대적으로 차분한 움직임을 보였다.',
      impactOverride: {
        market: 0.075,
        sectors: { finance: 0.082, travel: 0.078, consumer: 0.055, semi: -0.035 },
        stocks: { 'hanmaeum-sec': 0.08, 'jebi-air': 0.105, 'myeonse-kingdom': 0.072 },
      },
      shock: 0.85,
      impact: 0.25,
    },
  },
};

const CURRENCY_SWAP_WITH_FOLLOW_UPS: EventTemplate = {
  ...CURRENCY_SWAP,
  stages: {
    swap: { ...CURRENCY_SWAP.stages.swap!, next: [{ to: 'funding', p: 1 }] },
    funding: {
      headline: true,
      tag: '후속 보도',
      title: '은행·증권 외화 조달 숨통',
      body: '은행·증권의 외화 조달이 나아졌다. 항공주는 숨을 고른다.',
      after: [1, 1],
      tradingMinute: 10 * 60 + 40,
      impactOverride: {
        sectors: { finance: 0.023 },
        stocks: {
          'hanmaeum-sec': 0.046, 'eutteum-bank': 0.032, 'dundeun-bank': 0.028,
          'jebi-air': -0.028, 'blue-sky-air': -0.023, 'hannuri-air': -0.018,
        },
      },
      shock: 0.78,
      impact: 0.5,
      next: [{ to: 'exchange-rate', p: 1 }],
    },
    'exchange-rate': {
      headline: true,
      tag: '후속 보도',
      title: '원화 강세에 업종별 희비',
      body: '원화 강세로 항공·수입 유통의 비용은 줄고 수출주는 역풍을 맞았다.',
      after: [2, 2],
      tradingMinute: 11 * 60 + 5,
      impactOverride: {
        stocks: {
          'jebi-air': 0.067, 'blue-sky-air': 0.052, 'hannuri-air': 0.046,
          'myeonse-kingdom': 0.059, 'keun-mart': 0.052,
          'hanbit-semi': -0.041, 'mirae-chips': -0.063, 'himchan-motor': -0.045, 'mulgwang-cosmetic': -0.048,
        },
      },
      shock: 0.82,
      impact: 0.7,
    },
  },
};

const FUNDING_COST: EventTemplate = {
  id: 'funding-cost',
  name: '외화 조달 비용',
  layer: 'industry',
  weight: 0,
  days: 3,
  impact: {},
  start: 'cost',
  stages: {
    cost: {
      headline: true,
      tag: '공식 발표',
      title: '외화 조달 비용 상승, 금융주 동반 하락',
      body: '든든금융과 금고저축은행의 외화 만기가 다가왔다. 저축은행 쪽의 단기 조달 비중이 더 높다.',
      impactOverride: {
        sectors: { finance: -0.019 },
        stocks: { 'dundeun-bank': -0.045, 'geumgo-savings': -0.055 },
      },
      shock: 0.8,
      impact: 0.22,
      next: [{ to: 'rollover', p: 1 }],
    },
    rollover: {
      headline: true,
      tag: '후속 보도',
      title: '든든금융 차환 성공, 금고저축은행 지연',
      body: '든든금융은 만기 자금을 새로 마련했다. 금고저축은행은 자금 조달이 늦어지고 있다.',
      after: [2, 2],
      tradingMinute: 11 * 60 + 5,
      impactOverride: {
        stocks: { 'dundeun-bank': 0.089, 'geumgo-savings': -0.075 },
      },
      shock: 0.8,
      impact: 0.25,
    },
  },
};

const CREDIT_CRUNCH: EventTemplate = {
  id: 'credit-crunch',
  name: '신용 경색',
  layer: 'macro',
  weight: 0,
  days: 8,
  impact: {},
  start: 'arrears',
  stages: {
    arrears: {
      headline: true,
      tag: '공식 발표',
      title: '저축은행 연체율 상승',
      body: '대출 연체가 늘면서 금고저축은행을 비롯한 금융주에 매물이 나왔다. 금융지주 든든금융에도 불안이 번지고 있다.',
      impactOverride: {
        sectors: { finance: -0.022 },
        stocks: { 'geumgo-savings': -0.048, 'dundeun-bank': -0.014, 'moheom-invest': -0.028 },
      },
      shock: 0.7,
      impact: 0.65,
      next: [{ to: 'losses', p: 1 }],
    },
    losses: {
      headline: true,
      tag: '공식 발표',
      title: '금융사 손실 규모 공개',
      body: '연체 대출의 손실이 공개되자 금융사들의 자금 사정에 시선이 쏠렸다. 금고저축은행과 든든금융의 낙폭은 엇갈렸다.',
      after: [2, 2],
      tradingMinute: 11 * 60 + 20,
      impactOverride: {
        market: -0.008,
        sectors: { finance: -0.030 },
        stocks: { 'geumgo-savings': -0.075, 'dundeun-bank': -0.023, 'moheom-invest': -0.050 },
      },
      shock: 0.8,
      impact: 0.8,
      next: [{ to: 'failure', p: 1 }],
    },
    failure: {
      headline: true,
      tag: '공식 발표',
      title: '비상장 금융사 파산',
      body: '연체 대출을 감당하지 못한 비상장 금융사가 파산했다. 시장은 다른 금융사의 손실 가능성도 살피고 있다.',
      after: [2, 2],
      tradingMinute: 13 * 60 + 10,
      impactOverride: {
        market: -0.019,
        sectors: { finance: -0.044, consumer: -0.008 },
        stocks: { 'geumgo-savings': -0.106, 'dundeun-bank': -0.030, 'moheom-invest': -0.066 },
      },
      shock: 0.96,
      impact: 0.8,
      next: [{ to: 'credit', p: 1 }],
    },
    credit: {
      headline: true,
      tag: '후속 보도',
      title: '대출 문턱 높아진다',
      body: '금융사들이 대출을 줄이면서 소비와 시공사의 자금 조달에도 여파가 번졌다. 기업들은 지출과 사업 계획을 다시 살피고 있다.',
      after: [2, 2],
      tradingMinute: 10 * 60 + 20,
      impactOverride: {
        market: -0.012,
        sectors: { finance: -0.019, consumer: -0.037 },
        stocks: { 'geumgo-savings': -0.036, 'dundeun-bank': -0.012, 'miso-card': -0.025, 'keun-mart': -0.041 },
      },
      shock: 0.75,
      impact: 0.9,
    },
  },
};

const HEATWAVE_COLD_DELIVERY: EventTemplate = {
  id: 'heatwave-cold-delivery',
  name: '냉동식품 특수',
  layer: 'industry',
  weight: 0,
  days: 3,
  impact: {},
  start: 'surge',
  stages: {
    surge: {
      headline: true,
      tag: '공식 발표',
      title: '이른 폭염에 냉동식품 주문 급증',
      body: '아이스크림과 냉동식품 주문이 몰리자 새벽배송이 임시 냉동차를 투입했다. 은빈제과의 아이스크림 납품도 늘었다.',
      impactOverride: {
        stocks: { 'saebyeok-delivery': 0.054, 'dalkom-confect': 0.037 },
      },
      shock: 0.8,
      impact: 0.3,
      next: [{ to: 'costs', p: 1 }],
    },
    costs: {
      headline: true,
      tag: '후속 보도',
      title: '폭염 특수, 엇갈린 비용',
      body: '은빈제과는 기존 생산 여력으로 추가 주문을 소화했다. 새벽배송은 임시 냉동차와 추가 인력 비용이 늘었다.',
      after: [2, 2],
      tradingMinute: 13 * 60 + 10,
      impactOverride: {
        stocks: { 'saebyeok-delivery': -0.062, 'dalkom-confect': 0.061 },
      },
      shock: 0.8,
      impact: 0.28,
    },
  },
};

const BATTERY_ORDERS: EventTemplate = {
  id: 'battery-orders',
  name: '배터리 공급',
  layer: 'industry',
  weight: 0,
  days: 9,
  impact: {},
  start: 'trial',
  stages: {
    trial: {
      headline: true,
      tag: '공식 발표',
      title: '새 배터리 시범 평가 시작',
      body: '완성차 업체가 새 배터리의 시범 평가에 들어갔다. 공급사가 정해지기 전 배터리 업종 전반에 기대가 번졌다.',
      impactOverride: {
        sectors: { battery: 0.022 },
        stocks: { 'beongae-battery': 0.012, 'yanggeuk-material': 0.012, 'jeongoche-lab': 0.007 },
      },
      shock: 0.7,
      impact: 0.3,
      next: [{ to: 'approval', p: 1 }],
    },
    approval: {
      headline: true,
      tag: '공식 발표',
      title: '번개배터리 양산 승인',
      body: '시범 평가를 마친 번개배터리가 양산 승인을 받았다. 함께 공급할 양극소재 업체에도 관심이 모인다.',
      after: [2, 2],
      tradingMinute: 11 * 60 + 30,
      impactOverride: {
        sectors: { battery: 0.012 },
        stocks: { 'beongae-battery': 0.081, 'yanggeuk-material': 0.050 },
      },
      shock: 0.82,
      impact: 0.75,
      next: [{ to: 'order', p: 1 }],
    },
    order: {
      headline: true,
      tag: '공식 발표',
      title: '완성차 업체, 공급 발주 확정',
      body: '완성차 업체가 번개배터리와 양극소재 공급사에 발주를 확정했다. 실제 공급 물량이 정해지며 관련 기업의 매출 기대가 커졌다.',
      after: [3, 3],
      tradingMinute: 10 * 60 + 20,
      impactOverride: {
        sectors: { battery: 0.010 },
        stocks: { 'beongae-battery': 0.127, 'yanggeuk-material': 0.104 },
      },
      shock: 0.88,
      impact: 1.45,
    },
  },
};

const TRAVEL_REOPENING: EventTemplate = {
  id: 'travel-reopening',
  name: '이동 제한과 회복',
  layer: 'macro',
  weight: 0,
  days: 6,
  impact: {},
  start: 'cutbacks',
  stages: {
    cutbacks: {
      headline: true,
      tag: '공식 발표',
      title: '항공편·공연 잇따라 축소',
      body: '감염 확산 우려로 항공편과 공연 일정이 줄었다. 여행과 공연 업계는 예약 취소를 살피고 있다.',
      impactOverride: {
        market: -0.006,
        sectors: { travel: -0.044, ent: -0.025 },
        stocks: { 'jebi-air': -0.040, 'hansori-music': -0.042, 'kit-nara': 0.044, 'molabogi-ott': 0.027 },
      },
      shock: 0.76,
      impact: 0.55,
      next: [{ to: 'restrictions', p: 1 }],
    },
    restrictions: {
      headline: true,
      tag: '공식 발표',
      title: '이동 제한 조치 발표',
      body: '이동 제한이 시행되면서 여행·공연 일정이 더 줄었다. 진단과 비대면 플랫폼에는 수요가 몰리고 있다.',
      after: [2, 2],
      tradingMinute: 11 * 60 + 45,
      impactOverride: {
        market: -0.026,
        sectors: { travel: -0.082, ent: -0.060, bio: 0.025, platform: 0.040 },
        stocks: {
          'jebi-air': -0.089, 'hansori-music': -0.074, 'kit-nara': 0.143,
          'molabogi-ott': 0.096, 'baedal-iyo': 0.057,
        },
      },
      shock: 0.94,
      impact: 0.85,
      next: [{ to: 'easing', p: 1 }],
    },
    easing: {
      headline: true,
      tag: '공식 발표',
      title: '이동 제한 일부 해제',
      body: '일부 이동 제한이 풀리면서 여행과 공연 재개를 준비하고 있다. 실제 예약이 얼마나 돌아올지는 아직 지켜봐야 한다.',
      after: [5, 5],
      tradingMinute: 10 * 60 + 20,
      impactOverride: {
        market: 0.011,
        sectors: { travel: 0.045, ent: 0.032, bio: -0.010, platform: -0.013 },
        stocks: { 'jebi-air': 0.040, 'hansori-music': 0.035, 'kit-nara': -0.080, 'molabogi-ott': -0.048 },
      },
      shock: 0.8,
      impact: 0.4,
      next: [{ to: 'bookings', p: 1 }],
    },
    bookings: {
      headline: true,
      tag: '후속 보도',
      title: '여행·공연 예약 다시 늘어',
      body: '제한이 일부 풀린 뒤 항공권과 공연 예약이 늘기 시작했다. 업계는 늘어난 예약에 맞춰 일정을 조정하고 있다.',
      after: [3, 3],
      tradingMinute: 11 * 60 + 20,
      impactOverride: {
        sectors: { travel: 0.056, ent: 0.040 },
        stocks: { 'jebi-air': 0.073, 'hansori-music': 0.063, 'kit-nara': -0.046, 'molabogi-ott': -0.020 },
      },
      shock: 0.9,
      impact: 0.95,
    },
  },
};

const EXPORT_PERMITS: EventTemplate = {
  id: 'export-permits',
  name: '수출 허가 재개',
  layer: 'macro',
  weight: 0,
  days: 7,
  impact: {},
  start: 'permit',
  stages: {
    permit: {
      headline: true,
      tag: '공식 발표',
      title: '수출 허가 전격 재개',
      body: '중단됐던 수출 허가가 다시 나왔다. 출하를 기다리던 반도체와 자동차 주문이 움직이면서 재고와 계약을 확보한 기업이 주목받고 있다.',
      impactOverride: {
        market: 0.025,
        sectors: { semi: 0.072, battery: 0.054 },
        stocks: { 'hanbit-semi': 0.150, 'mirae-chips': 0.100, 'himchan-motor': 0.140, 'gulleoga-parts': 0.049 },
      },
      shock: 0.94,
      impact: 0.65,
    },
  },
};

const OIL_SUPPLY_SHOCK: EventTemplate = {
  id: 'oil-supply-shock',
  name: '원유 공급 차질',
  layer: 'industry',
  weight: 0,
  days: 5,
  impact: {},
  start: 'inventory',
  stages: {
    inventory: {
      headline: true,
      tag: '공식 발표',
      title: '원유 재고 감소 소식',
      body: '원유 재고가 줄었다는 소식에 유가가 들썩였다. 재고를 확보한 정유사와 연료비를 걱정하는 항공사의 표정이 엇갈린다.',
      impactOverride: {
        sectors: { oil: 0.037, travel: -0.030 },
        stocks: { 'keunbada-oil': 0.045, 'black-gold': 0.026, 'blue-sky-air': -0.034 },
      },
      shock: 0.72,
      impact: 0.4,
      next: [{ to: 'terminal', p: 1 }],
    },
    terminal: {
      headline: true,
      tag: '공식 발표',
      title: '기상 악화로 원유 터미널 중단',
      body: '거친 날씨로 원유 터미널 운영이 멈췄다. 공급 우려가 커지며 정유와 항공 업종이 반대 방향으로 움직였다.',
      after: [2, 2],
      tradingMinute: 11 * 60 + 25,
      impactOverride: {
        sectors: { oil: 0.078, travel: -0.066 },
        stocks: { 'keunbada-oil': 0.106, 'black-gold': 0.066, 'blue-sky-air': -0.095, 'jebi-air': -0.050 },
      },
      shock: 0.92,
      impact: 0.55,
      next: [{ to: 'release', p: 1 }],
    },
    release: {
      headline: true,
      tag: '공식 발표',
      title: '비축유 방출 발표',
      body: '공급 불안을 덜기 위한 비축유 방출이 발표됐다. 유가 상승 기대가 누그러지며 정유와 항공주의 방향도 바뀌었다.',
      after: [3, 3],
      tradingMinute: 13 * 60,
      impactOverride: {
        sectors: { oil: -0.057, travel: 0.049 },
        stocks: { 'keunbada-oil': -0.085, 'black-gold': -0.056, 'blue-sky-air': 0.083, 'jebi-air': 0.048 },
      },
      shock: 0.88,
      impact: 0.4,
    },
  },
};

const INDEX_INCLUSION: EventTemplate = {
  id: 'index-inclusion',
  name: '지수 편입',
  layer: 'macro',
  weight: 0,
  days: 1,
  impact: {},
  start: 'announcement',
  stages: {
    announcement: {
      headline: true,
      tag: '공식 발표',
      title: '지수 편입 대상 공개',
      body: '새 지수에 들어갈 기업 명단이 공개됐다. 업종이 다른 기업들에 지수를 추종하는 자금이 들어올 것으로 예상된다.',
      impactOverride: {
        stocks: { 'woozu-elec': 0.050, 'gureum-storage': 0.048, 'pyeonuijeom-24': 0.040 },
      },
      hype: 0.85,
      shock: 0.62,
      next: [{ to: 'first', p: 1 }],
    },
    first: {
      headline: true,
      tag: '공식 발표',
      title: '지수 첫 편입 진행',
      body: '공개된 명단의 첫 편입이 진행되며 대상 기업에 매수 주문이 들어왔다. 이번 움직임은 기업 실적보다 지수 편입에 따른 수급의 영향이다.',
      after: [2, 2],
      tradingMinute: 14 * 60 + 10,
      impactOverride: {
        stocks: { 'woozu-elec': 0.119, 'gureum-storage': 0.107, 'pyeonuijeom-24': 0.088 },
      },
      shock: 0.88,
      next: [{ to: 'final', p: 1 }],
    },
    final: {
      headline: true,
      tag: '공식 발표',
      title: '지수 최종 편입 진행',
      body: '남은 편입이 진행되며 대상 기업에 두 번째 매수 자금이 들어왔다. 정해진 편입 절차는 이번으로 마무리된다.',
      after: [3, 3],
      tradingMinute: 14 * 60 + 10,
      impactOverride: {
        stocks: { 'woozu-elec': 0.092, 'gureum-storage': 0.080, 'pyeonuijeom-24': 0.110 },
      },
      shock: 0.9,
      next: [{ to: 'settled', p: 1 }],
    },
    settled: {
      headline: true,
      tag: '종결',
      title: '편입 수급 마무리',
      body: '지수 편입에 따른 매수가 끝나자 추가 수급에 대한 기대가 가라앉았다. 시장의 시선은 다시 각 기업의 실적으로 향한다.',
      after: [1, 1],
      tradingMinute: 10 * 60 + 20,
      impactOverride: {
        stocks: { 'woozu-elec': -0.047, 'gureum-storage': -0.043, 'pyeonuijeom-24': -0.041 },
      },
      unwind: true,
      shock: 0.78,
    },
  },
};

const FUND_LIQUIDATION: EventTemplate = {
  id: 'fund-liquidation',
  name: '긴급 자산 매각',
  layer: 'macro',
  weight: 0,
  days: 4,
  impact: {},
  start: 'disclosure',
  stages: {
    disclosure: {
      headline: true,
      tag: '공식 발표',
      title: '대형 투자자 긴급 매도 공시',
      body: '환매 압박을 받은 대형 펀드의 긴급 매도 계획이 공시됐다. 반도체와 금융을 포함한 여러 업종에 매물이 쏟아지며 주가가 함께 내렸다.',
      impactOverride: {
        market: -0.107,
        sectors: { semi: -0.051, finance: -0.043, battery: -0.026, platform: -0.019 },
        stocks: { 'hanbit-semi': -0.096, 'eutteum-bank': -0.101, 'himchan-motor': -0.070, 'onnuri-portal': -0.065 },
      },
      shock: 0.96,
      next: [{ to: 'complete', p: 1 }],
    },
    complete: {
      headline: true,
      tag: '후속 보도',
      title: '긴급 매도 종료 확인',
      body: '대형 펀드의 매각이 끝난 것으로 확인됐다. 매도 압력이 줄자 일부 종목이 반등했고, 시장은 기업별 실적을 다시 살피고 있다.',
      after: [2, 2],
      tradingMinute: 10 * 60 + 30,
      impactOverride: {
        market: 0.012,
        sectors: { semi: 0.013, finance: 0.010 },
        stocks: { 'hanbit-semi': 0.081, 'eutteum-bank': 0.077, 'himchan-motor': 0.032 },
      },
      shock: 0.87,
    },
  },
};

const EMERGENCY_MARKET_REOPEN: EventTemplate = {
  id: 'emergency-market-reopen',
  name: '침수와 거래 재개',
  layer: 'macro',
  weight: 0,
  days: 6,
  impact: {},
  start: 'closure',
  stages: {
    closure: {
      headline: true,
      tag: '공식 발표',
      title: '광역 침수로 내일 임시 휴장',
      body: '광역 침수로 거래와 통신 설비 점검이 필요해졌다. 거래소는 내일 하루 임시 휴장하고 복구 상황을 알리기로 했다.',
      impactOverride: {
        market: -0.030,
        sectors: { travel: -0.022, consumer: -0.018 },
        stocks: { 'jebi-air': -0.025, 'keun-mart': -0.020 },
      },
      shock: 0.75,
      next: [{ to: 'recovery', p: 1 }],
    },
    recovery: {
      headline: true,
      tag: '후속 보도',
      title: '휴장 중 복구 작업 이어져',
      body: '침수 지역의 배수와 설비 점검이 진행되고 있다. 거래소는 복구 상황을 확인한 뒤 거래 재개 일정을 안내할 예정이다.',
      closedDay: { date: '2064-07-08', minute: 12 * 60 },
      impactOverride: {},
      next: [{ to: 'reopen', p: 1 }],
    },
    reopen: {
      headline: true,
      tag: '공식 발표',
      title: '오늘 거래 재개',
      body: '거래 설비 점검이 끝나 오늘 장이 다시 열린다. 시장은 여행·유통과 복구 관련 기업의 서로 다른 영향을 살피고 있다.',
      after: [1, 1],
      tradingMinute: 8 * 60,
      impactOverride: {
        sectors: { travel: -0.057, consumer: -0.038 },
        stocks: { 'jebi-air': -0.070, 'keun-mart': -0.055, 'pureun-gas': 0.099, 'gureum-storage': 0.089 },
      },
      shock: 0.86,
      impact: 0.55,
    },
  },
};

const LATE_BATTERY_ORDERS: EventTemplate = {
  ...BATTERY_ORDERS,
  stages: {
    ...BATTERY_ORDERS.stages,
    approval: {
      ...BATTERY_ORDERS.stages.approval!,
      impactOverride: {
        ...BATTERY_ORDERS.stages.approval!.impactOverride,
        stocks: { 'beongae-battery': 0.081, 'yanggeuk-material': 0.087 },
      },
      impact: 4.2,
    },
    order: {
      ...BATTERY_ORDERS.stages.order!,
      impactOverride: {
        ...BATTERY_ORDERS.stages.order!.impactOverride,
        stocks: { 'beongae-battery': 0.127, 'yanggeuk-material': 0.132 },
      },
    },
  },
};

const CREDIT_CRUNCH_START = { template: CREDIT_CRUNCH.id, date: '2032-03-08', minute: 10 * 60 + 10 };
const LATE_BATTERY_ORDERS_START = { template: LATE_BATTERY_ORDERS.id, date: '2032-08-23', minute: 10 * 60 + 30 };
const TRAVEL_REOPENING_START = { template: TRAVEL_REOPENING.id, date: '2042-03-04', minute: 10 * 60 + 20 };
const OIL_SUPPLY_SHOCK_START = { template: OIL_SUPPLY_SHOCK.id, date: '2052-03-05', minute: 10 * 60 + 40 };
const FUND_LIQUIDATION_START = { template: FUND_LIQUIDATION.id, date: '2064-03-06', minute: 11 * 60 + 15 };
const LATE_EMERGENCY_CLOSURE = { date: '2064-08-28', name: '거래소 임시 휴장' };
const LATE_EMERGENCY_MARKET_REOPEN: EventTemplate = {
  ...EMERGENCY_MARKET_REOPEN,
  stages: {
    ...EMERGENCY_MARKET_REOPEN.stages,
    recovery: {
      ...EMERGENCY_MARKET_REOPEN.stages.recovery!,
      closedDay: { date: LATE_EMERGENCY_CLOSURE.date, minute: 12 * 60 },
    },
    reopen: {
      ...EMERGENCY_MARKET_REOPEN.stages.reopen!,
      impactOverride: {
        sectors: { travel: -0.139, consumer: -0.055 },
        stocks: { 'jebi-air': -0.120, 'keun-mart': -0.087, 'pureun-gas': 0.099, 'gureum-storage': 0.089 },
      },
    },
  },
};

/** 29세부터 67세까지 장마다 추가되는 사건, 일정, 거래소 임시 휴장 자료. */
export const PREVIOUS_LIFE_MARKET_SERIES_EVENTS: readonly [
  LifeMarketSeriesEvents, LifeMarketSeriesEvents, LifeMarketSeriesEvents, LifeMarketSeriesEvents, LifeMarketSeriesEvents,
] = [
  {
    templates: [CURRENCY_SWAP],
    schedule: [{ template: CURRENCY_SWAP.id, date: '2026-04-07', minute: 11 * 60 + 20 }],
    closures: [],
  },
  {
    templates: [CREDIT_CRUNCH, BATTERY_ORDERS],
    schedule: [
      CREDIT_CRUNCH_START,
      { template: BATTERY_ORDERS.id, date: '2032-07-06', minute: 10 * 60 + 30 },
    ],
    closures: [],
  },
  {
    templates: [TRAVEL_REOPENING, EXPORT_PERMITS],
    schedule: [
      TRAVEL_REOPENING_START,
      { template: EXPORT_PERMITS.id, date: '2042-07-08', minute: 11 * 60 + 10 },
    ],
    closures: [],
  },
  {
    templates: [OIL_SUPPLY_SHOCK, INDEX_INCLUSION],
    schedule: [
      OIL_SUPPLY_SHOCK_START,
      { template: INDEX_INCLUSION.id, date: '2052-07-09', minute: 10 * 60 + 15 },
    ],
    closures: [],
  },
  {
    templates: [FUND_LIQUIDATION, EMERGENCY_MARKET_REOPEN],
    schedule: [
      FUND_LIQUIDATION_START,
      { template: EMERGENCY_MARKET_REOPEN.id, date: '2064-07-07', minute: 14 * 60 + 20 },
    ],
    closures: [{ date: '2064-07-08', name: '거래소 임시 휴장' }],
  },
];

const [, creditMarket, travelMarket, oilMarket] = PREVIOUS_LIFE_MARKET_SERIES_EVENTS;

export const PACED_LIFE_MARKET_SERIES_EVENTS: typeof PREVIOUS_LIFE_MARKET_SERIES_EVENTS = [
  {
    templates: [CURRENCY_SWAP_WITH_FOLLOW_UPS],
    schedule: [{ template: CURRENCY_SWAP_WITH_FOLLOW_UPS.id, date: '2026-07-13', minute: 11 * 60 + 20 }],
    closures: [],
  },
  {
    ...creditMarket,
    templates: [CREDIT_CRUNCH, LATE_BATTERY_ORDERS],
    schedule: [CREDIT_CRUNCH_START, LATE_BATTERY_ORDERS_START],
  },
  {
    ...travelMarket,
    schedule: [TRAVEL_REOPENING_START, { template: EXPORT_PERMITS.id, date: '2042-09-02', minute: 11 * 60 + 10 }],
  },
  {
    ...oilMarket,
    schedule: [OIL_SUPPLY_SHOCK_START, { template: INDEX_INCLUSION.id, date: '2052-08-26', minute: 10 * 60 + 15 }],
  },
  {
    templates: [FUND_LIQUIDATION, LATE_EMERGENCY_MARKET_REOPEN],
    schedule: [
      FUND_LIQUIDATION_START,
      { template: LATE_EMERGENCY_MARKET_REOPEN.id, date: '2064-08-27', minute: 14 * 60 + 20 },
    ],
    closures: [LATE_EMERGENCY_CLOSURE],
  },
];

const [pacedFirstChapter, ...laterChapters] = PACED_LIFE_MARKET_SERIES_EVENTS;

export const FUNDING_LIFE_MARKET_SERIES_EVENTS: typeof PACED_LIFE_MARKET_SERIES_EVENTS = [
  {
    ...pacedFirstChapter,
    templates: [FUNDING_COST, ...pacedFirstChapter.templates],
    schedule: [
      { template: FUNDING_COST.id, date: '2026-04-15', minute: 10 * 60 + 35 },
      ...pacedFirstChapter.schedule,
    ],
  },
  ...laterChapters,
];

const [fundingMarket, pacedCreditMarket, ...sharedMarkets] = FUNDING_LIFE_MARKET_SERIES_EVENTS;

export const HEATWAVE_LIFE_MARKET_SERIES_EVENTS: typeof FUNDING_LIFE_MARKET_SERIES_EVENTS = [
  fundingMarket,
  {
    ...pacedCreditMarket,
    templates: [CREDIT_CRUNCH, HEATWAVE_COLD_DELIVERY, LATE_BATTERY_ORDERS],
    schedule: [
      CREDIT_CRUNCH_START,
      { template: HEATWAVE_COLD_DELIVERY.id, date: '2032-06-02', minute: 10 * 60 + 30 },
      LATE_BATTERY_ORDERS_START,
    ],
  },
  ...sharedMarkets,
];

const AD_BUDGET_SHIFT: EventTemplate = {
  id: 'ad-budget-shift',
  name: '광고비 이동',
  layer: 'industry',
  weight: 0,
  days: 3,
  impact: {},
  start: 'tracking',
  stages: {
    tracking: {
      headline: true,
      tag: '공식 발표',
      title: '앱 간 광고 추적 제한…검색 광고는 유지',
      body: '앱을 넘나드는 광고 추적이 제한된다. 영상 주제에 맞춘 광고와 검색어 광고는 계속할 수 있다.',
      impactOverride: {
        stocks: { 'jjal-sns': -0.055, 'onnuri-portal': 0.032 },
      },
      shock: 0.8,
      impact: 0.3,
      next: [{ to: 'shift', p: 1 }],
    },
    shift: {
      headline: true,
      tag: '후속 보도',
      title: '광고비 검색으로 이동…짤방 계약 일부 유지',
      body: '광고주들이 예산 일부를 검색 광고로 옮긴다. 짤방SNS는 영상 주제 광고 계약 일부를 유지했다.',
      after: [2, 2],
      tradingMinute: 14 * 60 + 10,
      impactOverride: {
        stocks: { 'jjal-sns': 0.035, 'onnuri-portal': 0.042 },
      },
      shock: 0.8,
      impact: 0.3,
    },
  },
};

const CLINICAL_SAFETY_REVIEW: EventTemplate = {
  id: 'clinical-safety-review',
  name: '안전성 심사',
  layer: 'company',
  weight: 0,
  days: 3,
  impact: {},
  start: 'efficacy',
  stages: {
    efficacy: {
      headline: true,
      tag: '공식 발표',
      title: '새싹바이오, 항암 후보 효능 공개',
      body: '새싹바이오가 항암 후보의 효능을 공개했다. 안전성 자료 검토는 아직 남아 있다.',
      impactOverride: { target: 0.054 },
      shock: 0.8,
      impact: 0.3,
      next: [{ to: 'safety', p: 1 }],
    },
    safety: {
      headline: true,
      tag: '후속 보도',
      title: '새싹바이오, 안전성 자료 추가 요청',
      body: '심사 기관이 추가 안전성 자료를 요청했다. 자료 확인에 시간이 더 걸려 심사 일정이 연장된다.',
      after: [3, 3],
      tradingMinute: 12 * 60 + 50,
      impactOverride: { target: -0.073 },
      shock: 0.8,
      impact: 0.3,
    },
  },
};

const GROCERY_COUPON_PILOT: EventTemplate = {
  id: 'grocery-coupon-pilot',
  name: '장보기 쿠폰',
  layer: 'industry',
  weight: 0,
  days: 3,
  impact: {},
  start: 'pilot',
  stages: {
    pilot: {
      headline: true,
      tag: '공식 발표',
      title: '장보기 쿠폰 시범안 발표…가맹 기준 예고',
      body: '장보기 쿠폰 시범안이 발표됐다. 참여 가맹점 선정 기준과 명단은 추후 공개된다.',
      impactOverride: {
        stocks: { 'keun-mart': 0.053, 'pyeonuijeom-24': 0.032 },
      },
      shock: 0.8,
      impact: 1.7,
      next: [{ to: 'merchants', p: 1 }],
    },
    merchants: {
      headline: true,
      tag: '후속 보도',
      title: '장보기 쿠폰 사용처 공개…큰마트 제외',
      body: '편의점24 가맹점 일부가 명단에 올랐다. 대형 직영점 중심인 큰마트는 제외됐다.',
      after: [2, 2],
      tradingMinute: 13 * 60 + 40,
      impactOverride: {
        stocks: { 'keun-mart': -0.069, 'pyeonuijeom-24': 0.057 },
      },
      shock: 0.8,
      impact: 0.3,
    },
  },
};

const [heatwaveFirstMarket, heatwaveSecondMarket, exportMarket, indexMarket, reopenMarket] = HEATWAVE_LIFE_MARKET_SERIES_EVENTS;

export const LIFE_MARKET_SERIES_EVENTS: typeof HEATWAVE_LIFE_MARKET_SERIES_EVENTS = [
  heatwaveFirstMarket,
  heatwaveSecondMarket,
  {
    ...exportMarket,
    templates: [...exportMarket.templates, AD_BUDGET_SHIFT],
    schedule: [...exportMarket.schedule, { template: AD_BUDGET_SHIFT.id, date: '2042-06-09', minute: 11 * 60 + 20 }],
  },
  {
    ...indexMarket,
    templates: [...indexMarket.templates, CLINICAL_SAFETY_REVIEW],
    schedule: [...indexMarket.schedule, {
      template: CLINICAL_SAFETY_REVIEW.id, stock: 'saessak-bio', date: '2052-06-03', minute: 10 * 60 + 40,
    }],
  },
  {
    ...reopenMarket,
    templates: [...reopenMarket.templates, GROCERY_COUPON_PILOT],
    schedule: [...reopenMarket.schedule, { template: GROCERY_COUPON_PILOT.id, date: '2064-06-05', minute: 10 * 60 + 10 }],
  },
];

const [recoveryFirst, recoverySecond, recoveryThird, recoveryFourth, recoveryFifth] = LIFE_MARKET_SERIES_EVENTS;

/** 새 판의 후반 발표 일정. 날짜를 옮겨도 앞 단계의 ID와 분봉 공개 규칙은 같다. */
export const RECOVERY_LIFE_MARKET_SERIES_EVENTS: typeof LIFE_MARKET_SERIES_EVENTS = [
  {
    ...recoveryFirst,
    templates: [FUNDING_COST, {
      ...CURRENCY_SWAP_WITH_FOLLOW_UPS,
      stages: {
        ...CURRENCY_SWAP_WITH_FOLLOW_UPS.stages,
        funding: {
          ...CURRENCY_SWAP_WITH_FOLLOW_UPS.stages.funding!,
          body: CURRENCY_SWAP_WITH_FOLLOW_UPS.stages.funding!.body +
            ' 환율 변화가 업종별 비용과 수출에 미칠 영향은 10월 말에 살펴볼 예정이다.',
        },
        'exchange-rate': {
          ...CURRENCY_SWAP_WITH_FOLLOW_UPS.stages['exchange-rate']!,
          after: [71, 71], // 7월 14일 조달 후속 → 2026-10-28
        },
      },
    }],
  },
  {
    ...recoverySecond,
    templates: [CREDIT_CRUNCH, HEATWAVE_COLD_DELIVERY, {
      ...LATE_BATTERY_ORDERS,
      stages: {
        ...LATE_BATTERY_ORDERS.stages,
        approval: {
          ...LATE_BATTERY_ORDERS.stages.approval!,
          body: LATE_BATTERY_ORDERS.stages.approval!.body +
            ' 완성차 업체는 공급 물량을 검토한 뒤 11월 초 발주 결과를 발표할 예정이다.',
        },
        order: { ...LATE_BATTERY_ORDERS.stages.order!, after: [49, 49] }, // 8월 25일 양산 승인 → 2032-11-02
      },
    }],
  },
  {
    ...recoveryThird,
    schedule: recoveryThird.schedule.map(start => start.template === EXPORT_PERMITS.id
      ? { ...start, date: '2042-10-27' }
      : start),
  },
  {
    ...recoveryFourth,
    templates: [...indexMarket.templates, {
      ...CLINICAL_SAFETY_REVIEW,
      stages: {
        ...CLINICAL_SAFETY_REVIEW.stages,
        safety: { ...CLINICAL_SAFETY_REVIEW.stages.safety!, after: [106, 106] }, // 6월 3일 효능 발표 → 2052-10-29
      },
    }],
  },
  {
    ...recoveryFifth,
    templates: [...reopenMarket.templates, {
      ...GROCERY_COUPON_PILOT,
      stages: {
        ...GROCERY_COUPON_PILOT.stages,
        merchants: { ...GROCERY_COUPON_PILOT.stages.merchants!, after: [104, 104] }, // 6월 5일 시범안 → 2064-10-30
      },
    }],
  },
];
