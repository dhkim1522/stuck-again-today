// 이벤트 목록 (임시). 목록에 하나 더하면 이벤트가 늘어난다.
//
// 이벤트는 며칠에 걸친 이야기다: 소문 → 공식 발표 → 전개(악화/완화) → 종결. 단계마다 확률로 갈린다.
//
// ── 영향표 (impact) ──
// 이 이벤트가 "제대로 터지면" 어디가 얼마나 움직이는지. 0.10 ≈ +10%.
// - target: 대상 종목 (개별 기업 이벤트)
// - market: 시장 전체
// - sectors: 업종별
// 종목마다 성격의 뉴스 반응 배수(eventScale)가 곱해진다. 꿈주는 2배, 방어주는 0.4배.
// days: 실제 가치가 며칠에 걸쳐 반영되는지.
//
// ── 단계 (stages) ──
// - tag: 화면 딱지 ('소문', '공식 발표', '후속 보도', '해명', '종결')
// - title, body: {stock} 은 대상 종목 이름, {sector} 는 대상 업종 이름으로 바뀐다
// - after: 앞 단계 뒤 며칠(거래일) 뒤에 일어나나 [최소, 최대]. 첫 단계는 무시
// - hype: 영향표의 몇 배를 "기대감"으로 미리 반영 (선반영). 소문 단계에서 쓴다
// - unwind: 그동안 쌓인 기대감을 걷어 낸다 (발표·해명 때)
// - impact: 영향표의 몇 배가 실제 가치에 반영되나 (서서히). 음수면 반대로
// - shock: 영향표의 몇 배만큼 분위기가 즉시 출렁이나 (과잉 반응. 며칠에 걸쳐 되돌아옴)
// - next: 다음 단계 후보와 확률. 확률 합이 1보다 작으면 나머지는 여기서 끝
//
// ── 등장일 (since) ──
// 게임을 공개한 뒤에 더하는 이벤트에는 since: 'YYYY-MM-DD'(게임 날짜)를 붙인다. 그날부터 일어난다.
// 붙이지 않으면 이미 지난 날짜의 뉴스와 주가까지 바뀐다.
//
// ── 쉬는 기간 (cooldown) ──
// 개별 기업 이벤트가 같은 종목에 다시 일어나기까지 쉬는 거래일 수. 실적은 분기마다, 임상은 몇 달에 한 번.
// group이 같은 이벤트끼리는 함께 쉰다 (예: 실적 발표와 어닝 쇼크).
//
// ── 빈도 ──
// 층별 빈도는 EVENT_RATES. weight는 같은 층 안에서 뽑힐 비율.

import type { CharacterId } from './characters.ts';
import type { SectorId } from './sectors.ts';

export type EventLayer = 'macro' | 'industry' | 'company';
export type StageTag = '소문' | '공식 발표' | '후속 보도' | '해명' | '종결';

export interface EventStage {
  tag: StageTag;
  title: string;
  body: string;
  after?: [number, number];
  hype?: number;
  unwind?: boolean;
  impact?: number;
  shock?: number;
  next?: { to: string; p: number }[];
}

export interface EventTemplate {
  id: string;
  layer: EventLayer;
  weight: number;
  /** 다시 일어나기까지 쉬는 거래일 수. 개별 기업은 같은 종목 기준(기본 20), 업종은 30, 시장 전체는 60. group이 같으면 함께 쉰다 */
  cooldown?: number;
  group?: string;
  since?: string;
  /** 개별 기업 이벤트가 고를 수 있는 종목 (비우면 아무 종목) */
  pick?: { sectors?: SectorId[]; characters?: CharacterId[] };
  impact: { target?: number; market?: number; sectors?: Partial<Record<SectorId, number>> };
  days: number;
  start: string;
  stages: Record<string, EventStage>;
}

/** 모든 이벤트의 세기에 곱하는 값. 이벤트가 전체적으로 너무 세거나 약하면 이것부터 고친다 */
export const EVENT_STRENGTH = 0.7;

/** 층별 하루 평균 새 이야기 수. 장이 쉬는 날은 offDay 배 */
export const EVENT_RATES: Record<EventLayer, { perDay: number; offDay: number }> = {
  macro: { perDay: 1 / 15, offDay: 1 }, // 2~4주에 한 번
  industry: { perDay: 0.3, offDay: 0.6 }, // 주 1~2회
  company: { perDay: 4, offDay: 0.15 }, // 하루 3~5건
};

export const EVENTS: EventTemplate[] = [
  // ───────────── 거시 ─────────────
  {
    id: 'strait-tension',
    layer: 'macro',
    weight: 1,
    impact: { market: -0.025, sectors: { oil: 0.06, defense: 0.08, travel: -0.07, consumer: -0.02 } },
    days: 20,
    start: 'rumor',
    stages: {
      rumor: {
        tag: '소문', title: '먼바다 해협에 군함이 모인다는 이야기', body: '해외 커뮤니티에 위성 사진이 돈다. 정유·방산주에 매수 주문이 몰리기 시작했다.',
        hype: 0.4, shock: 0.2, next: [{ to: 'clash', p: 0.6 }, { to: 'calm', p: 0.4 }],
      },
      clash: {
        tag: '공식 발표', title: '해협에서 무력 충돌 발생', body: '유가가 하루 만에 치솟았다. 항공권 값이 오를 거라는 전망이 나온다.',
        after: [1, 4], unwind: true, impact: 1, shock: 1, next: [{ to: 'worse', p: 0.45 }, { to: 'truce', p: 0.55 }],
      },
      calm: {
        tag: '해명', title: '"훈련일 뿐" 각국 정부 진화', body: '해협 긴장은 정기 훈련이었다고 한다. 미리 올랐던 정유·방산주가 힘이 빠진다.',
        after: [1, 3], unwind: true, shock: -0.3,
      },
      worse: {
        tag: '후속 보도', title: '충돌 장기화, 유조선 운항 중단', body: '휴전 협상이 결렬됐다. 기름값 걱정이 생활비 걱정으로 번진다.',
        after: [3, 8], impact: 0.6, shock: 0.6, next: [{ to: 'end', p: 1 }],
      },
      truce: {
        tag: '후속 보도', title: '극적인 휴전 합의', body: '양측이 휴전에 합의했다. 시장은 한숨 돌렸다.',
        after: [3, 8], impact: -0.6, shock: -0.5, next: [{ to: 'end', p: 1 }],
      },
      end: { tag: '종결', title: '해협 뱃길 다시 열려', body: '유조선이 다시 다니기 시작했다. 뉴스에서도 점점 사라진다.', after: [5, 12], impact: -0.2 },
    },
  },
  {
    id: 'rate-cut',
    layer: 'macro',
    weight: 1,
    impact: { market: 0.02, sectors: { finance: -0.03, platform: 0.03, battery: 0.03, bio: 0.03 } },
    days: 15,
    start: 'rumor',
    stages: {
      rumor: {
        tag: '소문', title: '"다음 달 금리 내린다" 관측 확산', body: '중앙은행 총재의 한마디에 시장이 들떴다. 성장주가 먼저 움직인다.',
        hype: 0.6, next: [{ to: 'cut', p: 0.6 }, { to: 'hold', p: 0.4 }],
      },
      cut: {
        tag: '공식 발표', title: '기준금리 0.25%p 인하', body: '예상대로 금리를 내렸다. 대출 이자가 조금 줄어든다. "이미 다 아는 얘기"라는 반응도.',
        after: [3, 8], unwind: true, impact: 1, shock: 0.3,
      },
      hold: {
        tag: '공식 발표', title: '금리 동결, "아직 이르다"', body: '기대했던 인하는 없었다. 미리 올랐던 성장주가 실망 매물에 밀린다.',
        after: [3, 8], unwind: true, shock: -0.6,
      },
    },
  },
  {
    id: 'new-flu',
    layer: 'macro',
    weight: 0.6,
    impact: { market: -0.04, sectors: { bio: 0.05, travel: -0.1, ent: -0.05, consumer: 0.02, platform: 0.03 } },
    days: 25,
    start: 'sign',
    stages: {
      sign: {
        tag: '소문', title: '해외에서 원인 모를 폐렴 번져', body: '외신 단신으로 시작했다. 진단키트·백신주가 꿈틀댄다.',
        hype: 0.3, shock: 0.15, next: [{ to: 'arrive', p: 0.5 }, { to: 'fizzle', p: 0.5 }],
      },
      arrive: {
        tag: '공식 발표', title: '국내 첫 확진자 발생', body: '마스크가 다시 팔린다. 여행 예약 취소가 이어지고, 공연도 줄줄이 미뤄진다.',
        after: [2, 6], unwind: true, impact: 1, shock: 1.2, next: [{ to: 'spread', p: 0.45 }, { to: 'contain', p: 0.55 }],
      },
      fizzle: { tag: '해명', title: '"계절 독감 수준" 보건당국 발표', body: '걱정할 수준은 아니라고 한다. 반짝 올랐던 바이오 테마주가 식는다.', after: [2, 6], unwind: true, shock: -0.2 },
      spread: { tag: '후속 보도', title: '확진자 급증, 모임 자제 권고', body: '회식이 줄줄이 취소됐다. 지갑은 조금 덜 얇아진다.', after: [4, 10], impact: 0.8, shock: 0.8, next: [{ to: 'end', p: 1 }] },
      contain: { tag: '후속 보도', title: '확산세 꺾여', body: '방역이 효과를 봤다. 여행주가 조심스럽게 반등한다.', after: [4, 10], impact: -0.5, shock: -0.6, next: [{ to: 'end', p: 1 }] },
      end: { tag: '종결', title: '거리 두기 해제', body: '일상이 돌아왔다. 공항이 다시 붐빈다.', after: [10, 20], impact: -0.4, shock: -0.3 },
    },
  },
  {
    id: 'tariff',
    layer: 'macro',
    weight: 0.8,
    impact: { market: -0.03, sectors: { semi: -0.06, battery: -0.05, consumer: -0.02 } },
    days: 15,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '큰나라, 수입품에 관세 25% 예고', body: '새벽에 올라온 대통령의 글 하나에 반도체·자동차주가 일제히 파랗게 질렸다.',
        impact: 1, shock: 1.2, next: [{ to: 'deal', p: 0.55 }, { to: 'escalate', p: 0.45 }],
      },
      deal: { tag: '후속 보도', title: '관세 협상 극적 타결', body: '관세율을 절반으로 낮추기로 했다. 시장이 안도한다.', after: [4, 12], impact: -0.6, shock: -0.8 },
      escalate: { tag: '후속 보도', title: '관세 전쟁 확전', body: '맞불 관세가 오갔다. 수출 기업들의 실적 전망이 내려간다.', after: [4, 12], impact: 0.6, shock: 0.6 },
    },
  },
  {
    id: 'fx-surge',
    layer: 'macro',
    weight: 0.8,
    impact: { market: -0.015, sectors: { semi: 0.03, battery: 0.03, defense: 0.02, travel: -0.06, consumer: -0.02 } },
    days: 15,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '환율 1,500원 돌파', body: '해외여행 가려던 사람들이 계산기를 두드린다. 수출 회사들은 표정 관리 중.',
        impact: 1, shock: 0.8, next: [{ to: 'calm', p: 0.6 }, { to: 'worse', p: 0.3 }],
      },
      calm: { tag: '후속 보도', title: '외환 당국 개입, 환율 진정', body: '"지나친 쏠림은 막겠다." 한마디에 환율이 한풀 꺾였다.', after: [3, 10], impact: -0.6, shock: -0.5 },
      worse: { tag: '후속 보도', title: '환율 1,600원도 뚫려', body: '해외 직구 장바구니를 비우는 사람들이 늘었다. 항공권 값도 덩달아 오른다.', after: [3, 10], impact: 0.5, shock: 0.7 },
    },
  },
  {
    id: 'value-up',
    layer: 'macro',
    weight: 0.7,
    impact: { market: 0.03, sectors: { finance: 0.04 } },
    days: 15,
    start: 'rumor',
    stages: {
      rumor: {
        tag: '소문', title: '정부, 증시 부양책 준비 중', body: '"주식시장을 살리겠다"는 말이 나왔다. 은행·증권주가 먼저 들썩인다.',
        hype: 0.6, next: [{ to: 'announce', p: 0.6 }, { to: 'empty', p: 0.4 }],
      },
      announce: { tag: '공식 발표', title: '증시 부양책 발표, "배당 늘리면 세금 깎아 준다"', body: '배당을 많이 주는 회사에 혜택을 준다고 한다. 시장이 반긴다.', after: [3, 10], unwind: true, impact: 1, shock: 0.5 },
      empty: { tag: '공식 발표', title: '부양책 나왔지만 "알맹이 없다"', body: '기대했던 세금 혜택이 빠졌다. 미리 올랐던 금융주가 힘이 빠진다.', after: [3, 10], unwind: true, shock: -0.5 },
    },
  },
  {
    id: 'global-crash',
    layer: 'macro',
    weight: 0.4,
    impact: { market: -0.05, sectors: { semi: -0.03, platform: -0.03 } },
    days: 10,
    start: 'crash',
    stages: {
      crash: {
        tag: '공식 발표', title: '큰나라 증시 하룻밤 새 7% 폭락', body: '자고 일어났더니 세상이 파랗다. 출근길 지하철 안이 유난히 조용하다.',
        impact: 0.6, shock: 1.5, next: [{ to: 'rebound', p: 0.6 }, { to: 'panic', p: 0.4 }],
      },
      panic: {
        tag: '후속 보도', title: '공포 확산, 이틀째 급락', body: '"바닥이 어디냐"는 질문에 아무도 답하지 못한다.',
        after: [1, 2], impact: 0.3, shock: 0.8, next: [{ to: 'rebound', p: 0.8 }],
      },
      rebound: { tag: '후속 보도', title: '저가 매수세 몰리며 반등', body: '"이때 안 사면 언제 사냐"는 사람들이 돌아왔다. 판 사람만 억울하다.', after: [2, 6], impact: -0.3, shock: -0.8 },
    },
  },

  // ───────────── 산업 ─────────────
  {
    id: 'ai-model',
    layer: 'industry',
    weight: 1,
    impact: { sectors: { semi: 0.05, platform: 0.02 } },
    days: 10,
    start: 'launch',
    stages: {
      launch: {
        tag: '공식 발표', title: '말 잘하는 새 AI 공개, 칩 수요 폭발 전망', body: '전 세계가 새 AI에 말을 걸고 있다. 서버용 칩이 모자란다고 한다.',
        impact: 1, shock: 1, next: [{ to: 'bubble', p: 0.4 }],
      },
      bubble: { tag: '후속 보도', title: '"AI 거품" 경고 보고서', body: '증권가에 거품 논란이 번진다. 단기간에 오른 종목부터 흔들린다.', after: [3, 8], shock: -0.8 },
    },
  },
  {
    id: 'ott-hit',
    layer: 'industry',
    weight: 1,
    impact: { sectors: { ent: 0.05, platform: 0.02 } },
    days: 8,
    start: 'hit',
    stages: {
      hit: { tag: '공식 발표', title: '국산 드라마, 전 세계 시청 1위', body: '주연 배우 이름이 해외 검색어 1위에 올랐다. 엔터주가 들썩인다.', impact: 1, shock: 1.2 },
    },
  },
  {
    id: 'drug-fasttrack',
    layer: 'industry',
    weight: 0.8,
    impact: { sectors: { bio: 0.05 } },
    days: 10,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '신약 허가 기간 절반으로 줄인다는 말', body: '정부가 바이오 규제를 푼다는 이야기가 돈다.', hype: 0.6, next: [{ to: 'pass', p: 0.55 }, { to: 'drop', p: 0.45 }] },
      pass: { tag: '공식 발표', title: '신약 빠른 허가 제도 확정', body: '임상 중인 회사들에 희소식. 다만 이미 오른 종목은 숨 고르기.', after: [2, 6], unwind: true, impact: 1, shock: 0.4 },
      drop: { tag: '해명', title: '"검토한 적 없다" 정부 해명', body: '소문은 소문이었다. 바이오 테마주가 하루 만에 원위치.', after: [1, 4], unwind: true, shock: -0.4 },
    },
  },
  {
    id: 'opec-cut',
    layer: 'industry',
    weight: 1,
    impact: { sectors: { oil: 0.04, travel: -0.04 } },
    days: 10,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '산유국 감산 합의, 기름값 오른다', body: '주유소 가격판 숫자가 올라간다. 항공사들은 유류할증료를 만지작거린다.', impact: 1, shock: 1 },
    },
  },
  {
    id: 'ev-subsidy',
    layer: 'industry',
    weight: 1,
    impact: { sectors: { battery: 0.05 } },
    days: 10,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '전기차 보조금 개편설', body: '보조금이 늘어난다는 말과 줄어든다는 말이 동시에 돈다. 일단 기대가 앞선다.', hype: 0.5, next: [{ to: 'up', p: 0.5 }, { to: 'down', p: 0.5 }] },
      up: { tag: '공식 발표', title: '전기차 보조금 확대', body: '내년부터 보조금이 늘어난다. 충전기·배터리주가 반긴다.', after: [2, 6], unwind: true, impact: 1, shock: 0.5 },
      down: { tag: '공식 발표', title: '전기차 보조금 축소', body: '기대와 정반대였다. 2차전지주가 크게 밀린다.', after: [2, 6], unwind: true, impact: -0.8, shock: -1 },
    },
  },
  {
    id: 'tourist-boom',
    layer: 'industry',
    weight: 0.8,
    impact: { sectors: { travel: 0.04, ent: 0.02, consumer: 0.02 } },
    days: 10,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '외국인 관광객 역대 최다', body: '명동이 다시 북적인다. 면세점과 화장품 가게가 바쁘다.', impact: 1, shock: 0.8 },
    },
  },

  {
    id: 'chip-glut',
    layer: 'industry',
    weight: 1,
    impact: { sectors: { semi: -0.05 } },
    days: 10,
    start: 'report',
    stages: {
      report: { tag: '소문', title: '"반도체 창고가 꽉 찼다" 보고서', body: '재고가 쌓이고 있다는 증권가 보고서가 돈다.', hype: 0.5, next: [{ to: 'confirm', p: 0.6 }, { to: 'deny', p: 0.4 }] },
      confirm: { tag: '공식 발표', title: '반도체 가격 석 달째 하락', body: '메모리 값이 계속 내려간다. 업황 바닥이 어디냐는 말이 나온다.', after: [2, 6], unwind: true, impact: 1, shock: 0.6 },
      deny: { tag: '해명', title: '"재고 걱정은 과장" 업계 반박', body: '주문이 다시 늘고 있다고 한다.', after: [2, 6], unwind: true, shock: 0.3 },
    },
  },
  {
    id: 'game-regulation',
    layer: 'industry',
    weight: 0.8,
    impact: { sectors: { platform: -0.05, ent: -0.02 } },
    days: 8,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '정부, 확률형 아이템·플랫폼 수수료 규제', body: '앱 회사들이 줄줄이 파랗게 질렸다.', impact: 1, shock: 1, next: [{ to: 'soften', p: 0.5 }] },
      soften: { tag: '후속 보도', title: '규제안 한발 물러서', body: '업계 반발에 시행을 늦추기로 했다.', after: [3, 8], impact: -0.5, shock: -0.6 },
    },
  },
  {
    id: 'air-incident',
    layer: 'industry',
    weight: 0.6,
    impact: { sectors: { travel: -0.05 } },
    days: 8,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '공항 관제 시스템 마비, 항공편 무더기 결항', body: '여행객들이 공항에서 밤을 새웠다. 보상 문제로 항공사가 골치다.', impact: 1, shock: 1.2 },
    },
  },
  {
    id: 'windfall-tax',
    layer: 'industry',
    weight: 0.8,
    impact: { sectors: { finance: -0.05, oil: -0.02 } },
    days: 10,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '은행·정유사 "횡재세" 검토설', body: '많이 번 회사에 세금을 더 걷는다는 이야기가 국회에서 나왔다.', shock: 0.5, next: [{ to: 'pass', p: 0.4 }, { to: 'drop', p: 0.6 }] },
      pass: { tag: '공식 발표', title: '횡재세 법안 통과', body: '배당이 줄어들까 걱정이다.', after: [3, 10], impact: 1, shock: 0.6 },
      drop: { tag: '해명', title: '횡재세 논의 없던 일로', body: '여야 합의가 무산됐다. 금융주가 한숨 돌린다.', after: [3, 10], shock: -0.5 },
    },
  },
  {
    id: 'cost-spike',
    layer: 'industry',
    weight: 0.8,
    impact: { sectors: { consumer: -0.04 } },
    days: 8,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '밀가루·설탕값 급등', body: '과자와 라면 값이 오를 거라는 전망. 회사들은 원가 부담에 울상이다.', impact: 1, shock: 0.8 },
    },
  },
  {
    id: 'rate-hike',
    layer: 'macro',
    weight: 0.8,
    impact: { market: -0.025, sectors: { finance: 0.03, platform: -0.03, battery: -0.03, bio: -0.03 } },
    days: 15,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '"물가 잡으려면 금리 올려야" 매파 발언', body: '중앙은행 위원 한 명의 발언에 성장주가 움찔했다.', hype: 0.5, next: [{ to: 'hike', p: 0.55 }, { to: 'hold', p: 0.45 }] },
      hike: { tag: '공식 발표', title: '기준금리 0.25%p 인상', body: '대출 이자가 또 오른다. 월급날이 더 기다려진다.', after: [3, 8], unwind: true, impact: 1, shock: 0.5 },
      hold: { tag: '공식 발표', title: '금리 동결, 한숨 돌린 시장', body: '걱정했던 인상은 없었다.', after: [3, 8], unwind: true, shock: -0.4 },
    },
  },
  {
    id: 'defense-export',
    layer: 'industry',
    weight: 0.8,
    impact: { sectors: { defense: 0.06 } },
    days: 10,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '먼나라, 전차 수백 대 구매 검토', body: '국산 전차가 최종 후보에 올랐다는 외신 보도가 나왔다.', hype: 0.6, next: [{ to: 'signed', p: 0.6 }, { to: 'lost', p: 0.4 }] },
      signed: { tag: '공식 발표', title: '역대 최대 방산 수출 계약', body: '계약서에 도장을 찍었다. 공장은 몇 년 치 일감을 받았다.', after: [3, 10], unwind: true, impact: 1, shock: 0.6 },
      lost: { tag: '공식 발표', title: '방산 수출, 경쟁국에 밀려 불발', body: '막판에 값을 더 깎아 준 나라가 가져갔다고 한다.', after: [3, 10], unwind: true, shock: -0.6 },
    },
  },
  {
    id: 'kfood-boom',
    layer: 'industry',
    weight: 0.8,
    impact: { sectors: { consumer: 0.05 } },
    days: 8,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '해외에서 국산 라면·김밥 품절 행렬', body: '외국 마트 진열대가 비었다. 식품 회사들이 공장을 밤새 돌린다.', impact: 1, shock: 1 },
    },
  },
  {
    id: 'trading-frenzy',
    layer: 'industry',
    weight: 0.7,
    impact: { sectors: { finance: 0.04 } },
    days: 8,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '하루 거래 대금 역대 최고', body: '점심시간 식당에서 들리는 말의 절반이 종목 이름이다. 증권사만 웃는다.',
        impact: 1, shock: 0.8, next: [{ to: 'overheat', p: 0.4 }],
      },
      overheat: { tag: '후속 보도', title: '"택시 기사님도 종목 추천" 과열 경고', body: '이럴 때가 꼭지라는 말이 돈다. 지금 사도 되는 걸까.', after: [2, 6], shock: -0.8 },
    },
  },
  {
    id: 'lithium-crash',
    layer: 'industry',
    weight: 0.8,
    impact: { sectors: { battery: -0.05 } },
    days: 10,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '리튬값 1년 새 반 토막', body: '배터리 재료가 너무 많이 캐졌다. 광산 회사부터 휘청인다.',
        impact: 1, shock: 1, next: [{ to: 'bottom', p: 0.35 }],
      },
      bottom: { tag: '후속 보도', title: '"리튬값 바닥 찍었다" 보고서', body: '광산들이 문을 닫기 시작했다. 반등을 노리는 사람들이 슬금슬금 담는다.', after: [5, 12], impact: -0.4, shock: -0.6 },
    },
  },

  // ───────────── 개별 기업 ─────────────
  {
    id: 'earnings',
    layer: 'company',
    cooldown: 55,
    group: 'earnings',
    weight: 3,
    impact: { target: 0.05 },
    days: 3,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 실적 잘 나왔다는 말이 돈다', body: '증권가 단톡방에 "이번 분기 깜짝 실적"이라는 글이 올라왔다.', hype: 0.6, next: [{ to: 'beat', p: 0.55 }, { to: 'miss', p: 0.45 }] },
      beat: { tag: '공식 발표', title: '{stock}, 분기 실적 예상 웃돌아', body: '숫자는 좋았다. 그런데 이미 오른 주가는 "알던 얘기"라며 숨을 고른다.', after: [1, 5], unwind: true, impact: 1, shock: 0.3 },
      miss: { tag: '공식 발표', title: '{stock}, 실적 기대에 못 미쳐', body: '소문과 달랐다. 기대감에 샀던 사람들이 한꺼번에 판다.', after: [1, 5], unwind: true, impact: -0.8, shock: -1 },
    },
  },
  {
    id: 'earnings-shock',
    layer: 'company',
    cooldown: 55,
    group: 'earnings',
    weight: 1.5,
    impact: { target: -0.07 },
    days: 3,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 어닝 쇼크', body: '영업이익이 반 토막 났다. 장 시작과 함께 파란불.', impact: 1, shock: 1 },
    },
  },
  {
    id: 'big-order',
    layer: 'company',
    cooldown: 40,
    weight: 2,
    pick: { characters: ['bluechip', 'cyclical', 'growth', 'theme'] },
    impact: { target: 0.08 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 대형 계약 임박설', body: '"조만간 큰 계약 발표가 있다"는 이야기가 돈다.', hype: 0.7, next: [{ to: 'signed', p: 0.6 }, { to: 'denied', p: 0.4 }] },
      signed: { tag: '공식 발표', title: '{stock}, 대형 계약 체결 공시', body: '소문이 사실이었다. 하지만 주가는 이미 계약을 알고 있었던 것 같다.', after: [1, 6], unwind: true, impact: 1, shock: 0.2 },
      denied: { tag: '해명', title: '{stock}, "계약 협상 사실무근"', body: '회사가 직접 부인했다. 헛소문에 산 사람들이 물렸다.', after: [1, 4], unwind: true, shock: -0.5 },
    },
  },
  {
    id: 'clinical',
    layer: 'company',
    cooldown: 70,
    group: 'clinical',
    weight: 1.5,
    pick: { sectors: ['bio'], characters: ['dream', 'theme', 'growth', 'penny'] },
    impact: { target: 0.15 },
    days: 3,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 임상 결과 좋다는 소문', body: '학회 발표를 앞두고 "결과가 좋다"는 말이 새어 나왔다.', hype: 0.8, next: [{ to: 'success', p: 0.35 }, { to: 'fail', p: 0.45 }, { to: 'delay', p: 0.2 }] },
      success: { tag: '공식 발표', title: '{stock}, 임상 성공', body: '주요 지표를 달성했다. 기술 수출 기대까지 붙는다.', after: [2, 6], unwind: true, impact: 1.5, shock: 0.6 },
      fail: { tag: '공식 발표', title: '{stock}, 임상 실패', body: '효과를 입증하지 못했다. 하한가 직행.', after: [2, 6], unwind: true, impact: -1.6, shock: -1.2 },
      delay: { tag: '후속 보도', title: '{stock}, 임상 결과 발표 연기', body: '"추가 분석이 필요하다"고 한다. 불안한 기다림.', after: [2, 6], unwind: true, shock: -0.4, next: [{ to: 'success', p: 0.4 }, { to: 'fail', p: 0.6 }] },
    },
  },
  {
    id: 'idol-dating',
    layer: 'company',
    cooldown: 30,
    weight: 1,
    pick: { sectors: ['ent'] },
    impact: { target: -0.04 },
    days: 2,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock} 소속 아이돌 열애설', body: '창가에서 찍힌 사진 한 장이 퍼지고 있다. 팬덤이 술렁인다.', shock: 0.6, next: [{ to: 'admit', p: 0.5 }, { to: 'deny', p: 0.5 }] },
      admit: { tag: '공식 발표', title: '{stock}, "좋은 감정으로 만나는 중"', body: '소속사가 인정했다. 앨범 선주문이 줄어들까 걱정이다.', after: [0, 2], impact: 1, shock: 0.6 },
      deny: { tag: '해명', title: '{stock}, "친한 동료일 뿐"', body: '소속사가 부인했다. 주가는 금방 제자리.', after: [0, 2], shock: -0.4 },
    },
  },
  {
    id: 'embezzle',
    layer: 'company',
    cooldown: 120,
    weight: 0.6,
    pick: { characters: ['theme', 'dream', 'penny', 'cyclical'] },
    impact: { target: -0.2 },
    days: 5,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 경영진 횡령 혐의', body: '회삿돈 수백억 원이 사라졌다. 개미들의 비명이 들린다.', impact: 1, shock: 1, next: [{ to: 'more', p: 0.4 }, { to: 'clear', p: 0.3 }] },
      more: { tag: '후속 보도', title: '{stock}, 추가 횡령 정황', body: '파면 팔수록 나온다.', after: [2, 6], impact: 0.5, shock: 0.6 },
      clear: { tag: '해명', title: '{stock}, "일부 오해" 해명', body: '회사가 해명 자료를 냈다. 믿는 사람은 반쯤.', after: [2, 6], impact: -0.3, shock: -0.3 },
    },
  },
  {
    id: 'hit-product',
    layer: 'company',
    cooldown: 40,
    weight: 1.2,
    pick: { sectors: ['consumer', 'platform', 'battery', 'semi'] },
    impact: { target: 0.07 },
    days: 5,
    start: 'buzz',
    stages: {
      buzz: { tag: '소문', title: '{stock} 신제품, 온라인에서 입소문', body: '"써 봤는데 미쳤다"는 후기가 쏟아진다.', hype: 0.5, next: [{ to: 'soldout', p: 0.6 }, { to: 'meh', p: 0.4 }] },
      soldout: { tag: '공식 발표', title: '{stock} 신제품 품절 대란', body: '공장을 더 돌린다고 한다.', after: [1, 5], unwind: true, impact: 1, shock: 0.6 },
      meh: { tag: '후속 보도', title: '{stock} 신제품 반응 "생각보다 별로"', body: '입소문은 일부 마니아의 이야기였다.', after: [1, 5], unwind: true, shock: -0.4 },
    },
  },
  {
    id: 'tech-export',
    layer: 'company',
    cooldown: 60,
    weight: 1,
    pick: { sectors: ['bio', 'semi', 'battery'], characters: ['dream', 'growth', 'theme'] },
    impact: { target: 0.12 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 해외 기술 수출 협상설', body: '글로벌 대기업과 협상 중이라는 외신 보도가 나왔다.', hype: 0.7, next: [{ to: 'deal', p: 0.45 }, { to: 'off', p: 0.55 }] },
      deal: { tag: '공식 발표', title: '{stock}, 조 단위 기술 수출 계약', body: '계약금만 수백억. 다만 대부분은 "성공하면 받는 돈"이다.', after: [2, 8], unwind: true, impact: 1, shock: 0.5 },
      off: { tag: '해명', title: '{stock}, 기술 수출 협상 결렬', body: '조건이 맞지 않았다고 한다.', after: [2, 8], unwind: true, impact: -0.3, shock: -0.8 },
    },
  },
];
