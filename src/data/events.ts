// 이벤트 목록. 목록에 하나 더하면 이벤트가 늘어난다.
// 이벤트를 쓰거나 고치기 전에 CONTENT_RULES.md(어떤 이야기를 어떤 말투로, 숨은 이름)를 읽는다. 여기 주석은 칸 설명만 둔다.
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
// - title, body: {stock}은 대상 종목 이름, {person}은 숨은 이름(people.ts) 중 한 명으로 바뀐다
// - after: 앞 단계 뒤 며칠(거래일) 뒤에 일어나나 [최소, 최대]. 첫 단계는 무시
// - hype: 영향표의 몇 배를 "기대감"으로 미리 반영 (선반영). 소문 단계에서 쓴다
// - unwind: 그동안 쌓인 기대감을 걷어 낸다 (발표·해명 때)
// - impact: 영향표의 몇 배가 실제 가치에 반영되나 (서서히). 음수면 반대로
// - shock: 영향표의 몇 배만큼 분위기가 즉시 출렁이나 (과잉 반응. 며칠에 걸쳐 되돌아옴)
// - next: 다음 단계 후보와 확률. 확률 합이 1보다 작으면 나머지는 여기서 끝
//   since: 'YYYY-MM-DD'를 붙인 후보는 그날부터만 열린다. 그 전에는 그 후보의 확률을 나머지 후보가 나눠 가진다
// - versions: 같은 단계의 다른 글 [{ title, body }]. 이야기마다 번호 하나를 정해 (title, body)와 versions 중에서 고른다.
//   단계마다 글 수가 같으면 같은 번호끼리 이어진다(소문의 둘째 글 → 해명의 둘째 글). 수가 다르면 번호를 글 수로 나눈 나머지
//
// ── 등장일 (since) ──
// 게임을 공개한 뒤에 더하는 이벤트에는 since: 'YYYY-MM-DD'(게임 날짜)를 붙인다. 그날부터 일어난다.
// 붙이지 않으면 이미 지난 날짜의 뉴스와 주가까지 바뀐다.
//
// ── 쉬는 기간 (cooldown) ──
// 개별 기업 이벤트가 같은 종목에 다시 일어나기까지 쉬는 거래일 수. 실적은 분기마다, 임상은 몇 달에 한 번.
// group이 같은 이벤트끼리는 함께 쉰다 (예: 실적 발표와 어닝 쇼크).
// solo: true면 같은 group(없으면 같은 이벤트)의 이야기가 어느 종목에서든 진행 중일 때 새로 시작하지 않는다.
//
// ── 대상 종목 (pick) ──
// 개별 기업 이벤트가 고를 수 있는 종목. 적힌 조건을 모두 맞는 종목 중에서 고른다.
// - sectors: 업종 / characters: 성격
// - tags: 종목의 주력 사업 꼬리표(stocks.ts의 tags) 중 하나라도 있으면. 꼬리표를 쓰면 sectors도 함께 적는다
//
// ── 도감 이름 (name) ──
// 사건 도감 칸에 보이는 짧은 이름(예: '췌장암 신약'). 비우면 첫 단계 제목이 보인다.
//
// ── 빈도 ──
// 층별 빈도는 EVENT_RATES. weight는 같은 층 안에서 뽑힐 비율. weight 0은 저절로 생기지 않는다(엔진이 직접 붙이는 소식).
//
// ── 세력 소식 (PUMP_EVENT) ──
// 세력이 띄우는 첫날(그날 8% 넘게 올랐고 오를 소식이 없을 때) 엔진이 이 이벤트의 소식을 붙인다.
// 단계 이름은 정해져 있다: pump(이유 없이 오른다), against(나쁜 소식이 난 날인데 오른다), dump(세력이 던지는 첫날).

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
  next?: { to: string; p: number; since?: string }[];
  /** 같은 단계의 다른 글. 이야기마다 하나를 고른다 (맨 위 설명) */
  versions?: { title: string; body: string }[];
}

export interface EventTemplate {
  id: string;
  /** 사건 도감에 보이는 짧은 이름. 없으면 첫 단계 제목 */
  name?: string;
  layer: EventLayer;
  weight: number;
  /** 다시 일어나기까지 쉬는 거래일 수. 개별 기업은 같은 종목 기준(기본 20), 업종은 30, 시장 전체는 60. group이 같으면 함께 쉰다 */
  cooldown?: number;
  group?: string;
  /** 같은 group의 이야기가 진행 중이면 새로 시작하지 않는다 */
  solo?: boolean;
  since?: string;
  /** 개별 기업 이벤트가 고를 수 있는 종목 (비우면 아무 종목) */
  pick?: { sectors?: SectorId[]; characters?: CharacterId[]; tags?: string[] };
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

/** 세력 소식 이벤트의 id와 붙이는 기준 (맨 위 설명) */
export const PUMP_EVENT = {
  id: 'force-pump',
  /** 그날 고가가 기준가보다 이만큼 넘게 올라야 붙인다 */
  minRise: 0.08,
  /** 던지는 날 저가가 기준가보다 이만큼 넘게 내려야 붙인다 */
  minDrop: 0.05,
};

export const EVENTS: EventTemplate[] = [
  // ───────────── 거시 ─────────────
  {
    id: 'strait-tension',

    name: '해협 긴장',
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
        tag: '후속 보도', title: '극적인 휴전 합의', body: '양측이 악수하는 사진 한 장에 유가가 주저앉았다. 방산주에 늦게 올라탄 사람만 남았다.',
        after: [3, 8], impact: -0.6, shock: -0.5, next: [{ to: 'end', p: 1 }],
      },
      end: { tag: '종결', title: '해협 뱃길 다시 열려', body: '유조선이 다시 다니기 시작했다. 뉴스에서도 점점 사라진다.', after: [5, 12], impact: -0.2 },
    },
  },
  {
    id: 'rate-cut',

    name: '금리 인하설',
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

    name: '정체불명 폐렴',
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
      contain: { tag: '후속 보도', title: '확산세 꺾여', body: '확진자 수가 사흘째 줄었다. 미뤄 뒀던 여행 앱 알림이 다시 울린다.', after: [4, 10], impact: -0.5, shock: -0.6, next: [{ to: 'end', p: 1 }] },
      end: { tag: '종결', title: '거리 두기 해제', body: '일상이 돌아왔다. 공항이 다시 붐빈다.', after: [10, 20], impact: -0.4, shock: -0.3 },
    },
  },
  {
    id: 'tariff',

    name: '관세 폭탄',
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
      deal: { tag: '후속 보도', title: '관세 협상 극적 타결', body: '관세율을 절반으로 낮추기로 했다. 그날 새벽에 던진 사람만 두 번 물렸다.', after: [4, 12], impact: -0.6, shock: -0.8 },
      escalate: { tag: '후속 보도', title: '관세 전쟁 확전', body: '맞불 관세가 오갔다. 수출 회사 실적 전망표에 빨간 줄이 늘어난다.', after: [4, 12], impact: 0.6, shock: 0.6 },
    },
  },
  {
    id: 'fx-surge',

    name: '환율 1,500원',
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

    name: '증시 부양책',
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
      announce: { tag: '공식 발표', title: '증시 부양책 발표, "배당 늘리면 세금 깎아 준다"', body: '배당 많이 주는 회사는 세금을 깎아 준다. 미리 오른 금융주는 "알던 얘기"라며 숨을 고른다.', after: [3, 10], unwind: true, impact: 1, shock: 0.5 },
      empty: { tag: '공식 발표', title: '부양책 나왔지만 "알맹이 없다"', body: '기대했던 세금 혜택이 빠졌다. 미리 올랐던 금융주가 힘이 빠진다.', after: [3, 10], unwind: true, shock: -0.5 },
    },
  },
  {
    id: 'global-crash',

    name: '큰나라 폭락',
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

    name: '말 잘하는 AI',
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

    name: '드라마 세계 1위',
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

    name: '신약 허가 단축',
    layer: 'industry',
    weight: 0.8,
    impact: { sectors: { bio: 0.05 } },
    days: 10,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '신약 허가 기간 절반으로 줄인다는 말', body: '보건 당국 간담회에 바이오 회사 대표들이 줄줄이 불려 갔다고 한다. 규제를 푼다는 이야기가 돈다.', hype: 0.6, next: [{ to: 'pass', p: 0.55 }, { to: 'drop', p: 0.45 }] },
      pass: { tag: '공식 발표', title: '신약 빠른 허가 제도 확정', body: '임상 중인 회사들에 희소식. 다만 이미 오른 종목은 숨 고르기.', after: [2, 6], unwind: true, impact: 1, shock: 0.4 },
      drop: { tag: '해명', title: '"검토한 적 없다" 정부 해명', body: '소문은 소문이었다. 바이오 테마주가 하루 만에 원위치.', after: [1, 4], unwind: true, shock: -0.4 },
    },
  },
  {
    id: 'opec-cut',

    name: '산유국 감산',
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

    name: '전기차 보조금',
    layer: 'industry',
    weight: 1,
    impact: { sectors: { battery: 0.05 } },
    days: 10,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '전기차 보조금 개편설', body: '예산안 초안이 새 나왔는데, 전기차 줄이 늘었다는 사람과 줄었다는 사람이 다 있다. 일단 기대가 앞선다.', hype: 0.5, next: [{ to: 'up', p: 0.5 }, { to: 'down', p: 0.5 }] },
      up: { tag: '공식 발표', title: '전기차 보조금 확대', body: '내년부터 보조금이 늘어난다. 소문 때 올라탄 사람들은 오늘 조용히 내린다.', after: [2, 6], unwind: true, impact: 1, shock: 0.5 },
      down: { tag: '공식 발표', title: '전기차 보조금 축소', body: '기대와 정반대였다. 2차전지주가 크게 밀린다.', after: [2, 6], unwind: true, impact: -0.8, shock: -1 },
    },
  },
  {
    id: 'tourist-boom',

    name: '관광객 역대 최다',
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

    name: '반도체 창고 가득',
    layer: 'industry',
    weight: 1,
    impact: { sectors: { semi: -0.05 } },
    days: 10,
    start: 'report',
    stages: {
      report: { tag: '소문', title: '"반도체 창고가 꽉 찼다" 보고서', body: '창고 사진까지 붙은 증권가 보고서가 돈다. 상자가 천장까지 쌓여 있다.', hype: 0.5, next: [{ to: 'confirm', p: 0.6 }, { to: 'deny', p: 0.4 }] },
      confirm: { tag: '공식 발표', title: '반도체 가격 석 달째 하락', body: '메모리 값이 계속 내려간다. 업황 바닥이 어디냐는 말이 나온다.', after: [2, 6], unwind: true, impact: 1, shock: 0.6 },
      deny: { tag: '해명', title: '"재고 걱정은 과장" 업계 반박', body: '창고 사진은 작년 것이었다고 한다. 주문이 다시 늘고 있다는 말도 함께 나왔다.', after: [2, 6], unwind: true, shock: 0.3 },
    },
  },
  {
    id: 'game-regulation',

    name: '게임 규제',
    layer: 'industry',
    weight: 0.8,
    impact: { sectors: { platform: -0.05, ent: -0.02 } },
    days: 8,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '정부, 확률형 아이템·플랫폼 수수료 규제', body: '뽑기 확률 공개와 수수료 인하가 한꺼번에 왔다. 앱 회사 주가가 뽑기보다 먼저 떨어졌다.', impact: 1, shock: 1, next: [{ to: 'soften', p: 0.5 }] },
      soften: { tag: '후속 보도', title: '규제안 한발 물러서', body: '업계 반발에 시행을 1년 늦추기로 했다. 1년 뒤에 또 미뤄질 거라는 말이 벌써 돈다.', after: [3, 8], impact: -0.5, shock: -0.6 },
    },
  },
  {
    id: 'air-incident',

    name: '관제 마비',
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

    name: '횡재세',
    layer: 'industry',
    weight: 0.8,
    impact: { sectors: { finance: -0.05, oil: -0.02 } },
    days: 10,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '은행·정유사 "횡재세" 검토설', body: '많이 번 회사에 세금을 더 걷는다는 이야기가 국회에서 나왔다.', shock: 0.5, next: [{ to: 'pass', p: 0.4 }, { to: 'drop', p: 0.6 }] },
      pass: { tag: '공식 발표', title: '횡재세 법안 통과', body: '은행이 번 돈의 일부를 나라가 가져간다. 배당 보고 산 은퇴 큰손들이 입을 다문다.', after: [3, 10], impact: 1, shock: 0.6 },
      drop: { tag: '해명', title: '횡재세 논의 없던 일로', body: '여야 합의가 무산됐다. 금융주가 한숨 돌린다.', after: [3, 10], shock: -0.5 },
    },
  },
  {
    id: 'cost-spike',

    name: '밀가루값 급등',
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

    name: '금리 인상설',
    layer: 'macro',
    weight: 0.8,
    impact: { market: -0.025, sectors: { finance: 0.03, platform: -0.03, battery: -0.03, bio: -0.03 } },
    days: 15,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '"물가 잡으려면 금리 올려야" 매파 발언', body: '중앙은행 위원 한 명의 발언에 성장주가 움찔했다.', hype: 0.5, next: [{ to: 'hike', p: 0.55 }, { to: 'hold', p: 0.45 }] },
      hike: { tag: '공식 발표', title: '기준금리 0.25%p 인상', body: '대출 이자가 또 오른다. 월급날이 더 기다려진다.', after: [3, 8], unwind: true, impact: 1, shock: 0.5 },
      hold: { tag: '공식 발표', title: '금리 동결, 한숨 돌린 시장', body: '걱정했던 인상은 없었다. 어제 던진 성장주가 오늘 오른다.', after: [3, 8], unwind: true, shock: -0.4 },
    },
  },
  {
    id: 'defense-export',

    name: '전차 수출',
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

    name: '라면·김밥 품절',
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

    name: '거래 대금 폭발',
    layer: 'industry',
    weight: 0.7,
    impact: { sectors: { finance: 0.04 } },
    days: 8,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '하루 거래 대금 역대 최고', body: '점심시간 식당에서 들리는 말의 절반이 종목 이름이다. 옆자리 {person} 대리는 국밥을 먹다 상한가를 맞았다.',
        impact: 1, shock: 0.8, next: [{ to: 'overheat', p: 0.4 }],
      },
      overheat: { tag: '후속 보도', title: '"택시 기사님도 종목 추천" 과열 경고', body: '이럴 때가 꼭지라는 말이 돈다. 택시 기사님은 "지금이라도 타라"고 했다.', after: [2, 6], shock: -0.8 },
    },
  },
  {
    id: 'lithium-crash',

    name: '리튬 반 토막',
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

  // ───────────── 개별 기업: 회사 일반 (꼬리표 없이 성격으로 고름) ─────────────
  {
    id: 'earnings',

    name: '실적 발표',
    layer: 'company',
    cooldown: 55,
    group: 'earnings',
    weight: 3,
    impact: { target: 0.05 },
    days: 3,
    start: 'rumor',
    stages: {
      rumor: {
        tag: '소문', title: '{stock}, 실적 잘 나왔다는 말이 돈다', body: '증권가 단톡방에 "이번 분기 깜짝 실적"이라는 글이 올라왔다.', hype: 0.6, next: [{ to: 'beat', p: 0.55 }, { to: 'miss', p: 0.45 }],
        versions: [
          { title: '{stock} 공장 주차장, 주말에도 꽉 찼다', body: '주말 특근 사진이 돈다. 일이 많다는 건 팔 게 많다는 뜻이라고 다들 믿기로 했다.' },
          { title: '{stock} 직원 "이번 성과급은 기대해도 된다"', body: '회사 익명 게시판에 한 줄이 올라왔다. 직원 성과급 이야기에 주주들이 먼저 들떴다.' },
          { title: '{stock}, 실적 발표 앞두고 목표가 줄상향', body: '증권사 세 곳이 목표가를 올렸다. 보고서에 적힌 이유는 "기대감"이다.' },
          { title: '{stock} 물건, 대리점 창고가 텅 비었다는 말', body: '물건이 날개 돋친 듯 나갔다는 글이 올라왔다. 출처는 "아는 형의 사촌"이다.' },
        ],
      },
      beat: {
        tag: '공식 발표', title: '{stock}, 분기 영업이익 예상보다 30% 많아', body: '숫자는 좋았다. 그런데 이미 오른 주가는 "알던 얘기"라며 숨을 고른다.', after: [1, 5], unwind: true, impact: 1, shock: 0.3,
        versions: [
          { title: '{stock}, 분기 최대 실적', body: '주말 특근은 진짜였다. 다만 주가는 소문 때 이미 올라서 오늘은 제자리걸음이다.' },
          { title: '{stock}, 영업이익 두 배', body: '직원들은 정말 성과급을 받는다. 주주들은 "이미 반영됐다"는 보고서를 받았다.' },
          { title: '{stock}, 시장 예상 웃돈 실적', body: '보고서가 맞았다. 그런데 좋은 숫자에 오히려 판다. 소문에 사서 뉴스에 판다는 말이 또 맞았다.' },
          { title: '{stock}, 흑자 폭 커졌다', body: '물건은 정말 잘 팔렸다. 미리 산 사람들은 오늘 조용히 차익을 챙긴다.' },
        ],
      },
      miss: {
        tag: '공식 발표', title: '{stock}, 분기 실적 기대에 못 미쳐', body: '소문과 달랐다. 기대감에 샀던 사람들이 한꺼번에 판다.', after: [1, 5], unwind: true, impact: -0.8, shock: -1,
        versions: [
          { title: '{stock}, 깜짝 실적은 없었다', body: '주말 특근은 밀린 수리 때문이었다. 주차장 사진을 믿고 산 사람만 남았다.' },
          { title: '{stock}, 영업이익 시장 예상의 절반', body: '성과급 이야기는 작년 이야기였다. "일회성 비용" 때문이라는데, 지난 분기에도 있던 일회성이다.' },
          { title: '{stock}, 실적 발표 뒤 목표가 줄하향', body: '지난주에 목표가를 올린 그 증권사들이 오늘 다시 내렸다. 보고서 날짜만 바뀌었다.' },
          { title: '{stock}, 매출은 늘었는데 이익은 줄었다', body: '많이 팔긴 팔았다. 남은 게 없을 뿐이다. 주주들은 장사의 기본을 다시 배운다.' },
        ],
      },
    },
  },
  {
    id: 'earnings-shock',

    name: '어닝 쇼크',
    layer: 'company',
    cooldown: 55,
    group: 'earnings',
    weight: 1.5,
    impact: { target: -0.07 },
    days: 3,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock}, 어닝 쇼크… 영업이익 반 토막', body: '장 시작과 함께 파란불. 증권사들이 목표가를 줄줄이 내린다.', impact: 1, shock: 1,
        versions: [
          { title: '{stock}, 분기 적자로 돌아서', body: '실적 자료에 "일시적"이라는 낱말이 일곱 번 나온다. 주가는 한 번에 빠졌다.' },
          { title: '{stock}, 영업이익 80% 줄어', body: '사장님이 전화 회의에서 "내년은 다르다"고 했다. 작년 회의 녹음과 토씨 하나 다르지 않다.' },
          { title: '{stock}, 창고에 재고 쌓여 이익 곤두박질', body: '창고는 꽉 찼다. 비어 가는 것은 주주들의 계좌뿐이다.' },
          { title: '{stock}, 실적 충격에 개장 직후 급락', body: '출근길 지하철에서 앱을 연 사람들의 표정이 한꺼번에 굳었다.' },
        ],
      },
    },
  },
  {
    id: 'embezzle',

    name: '경영진 횡령',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { characters: ['theme', 'dream', 'penny', 'cyclical'] },
    impact: { target: -0.2 },
    days: 5,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock}, 경영진 횡령 혐의', body: '회삿돈 수백억 원이 사라졌다. 개미들의 비명이 들린다.', impact: 1, shock: 1, next: [{ to: 'more', p: 0.4 }, { to: 'clear', p: 0.3 }],
        versions: [
          { title: '{stock} 재무 임원, 회삿돈 들고 잠적', body: '통장에서 수백억 원이 하룻밤 새 빠져나갔다. 마지막으로 찍힌 곳은 공항 면세점이다.' },
          { title: '{stock} 회장 일가, 회삿돈 유용 혐의', body: '법인 카드로 별장을 지었다는 의혹이다. 별장 문패에도 회사 이름이 적혀 있었다.' },
        ],
      },
      more: {
        tag: '후속 보도', title: '{stock}, 추가 횡령 정황', body: '파면 팔수록 나온다. 회장님 집 주차장에서 차가 세 대 더 나왔다.', after: [2, 6], impact: 0.5, shock: 0.6,
        versions: [
          { title: '{stock}, 사라진 돈 다시 세 보니 두 배', body: '면세점 영수증만 상자 세 개다. 집 주차장에서는 덮개 씌운 차가 나왔다.' },
          { title: '{stock}, 별장 말고 차도 나왔다', body: '법인 카드 내역이 끝이 없다. 주차장 덮개를 들출 때마다 주가가 내려간다.' },
        ],
      },
      clear: {
        tag: '해명', title: '{stock}, "일부 오해" 해명', body: '회사가 해명 자료를 냈다. 믿는 사람은 반쯤.', after: [2, 6], impact: -0.3, shock: -0.3,
        versions: [
          { title: '{stock}, "돈은 해외 계좌에 그대로 있다"', body: '회사가 돈은 찾았다고 한다. 사람은 아직 못 찾았다.' },
          { title: '{stock}, "별장은 직원 연수원이었다"', body: '직원들은 그런 연수원이 있는지 오늘 처음 들었다. 믿는 사람은 반쯤.' },
        ],
      },
    },
  },
  {
    id: 'buyback',

    name: '자사주 소각',
    layer: 'company',
    cooldown: 60,
    weight: 0.8,
    pick: { characters: ['bluechip', 'defensive', 'growth', 'cyclical'] },
    impact: { target: 0.04 },
    days: 3,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock}, 자사주 3천억 원어치 사서 없앤다', body: '회사가 자기 주식을 사들인다. 주주들은 박수, 직원들은 "우리 성과급은?"', impact: 1, shock: 0.5,
        versions: [
          { title: '{stock}, 사들인 자기 주식 태운다', body: '주식 수가 줄면 한 주의 몫이 커진다. 주주들은 계산기를 꺼냈고 직원들은 한숨을 꺼냈다.' },
          { title: '{stock}, 처음으로 "주주 환원" 발표', body: '남는 돈으로 자기 주식을 사서 없앤다고 한다. 배당 기다리던 은퇴 큰손들이 고개를 끄덕인다.' },
          { title: '{stock}, 남는 현금으로 자기 주식 산다', body: '회사가 자기 주식이 싸다고 본다는 뜻이다. 회사 말을 마지막으로 믿어 본 게 언제였더라.' },
        ],
      },
    },
  },
  {
    id: 'rights-offering',

    name: '유상증자',
    layer: 'company',
    cooldown: 90,
    weight: 0.7,
    pick: { characters: ['dream', 'penny', 'theme', 'growth'] },
    impact: { target: -0.1 },
    days: 3,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock}, 주식 30% 새로 찍는 유상증자', body: '돈이 모자라 새 주식을 찍는다고 한다. 내 주식의 몫이 그만큼 얇아진다.',
        impact: 1, shock: 1.2, next: [{ to: 'cancel', p: 0.15 }],
        versions: [
          { title: '{stock}, 유상증자로 2천억 원 마련', body: '어디에 쓸지는 "미래 성장 동력"이라고만 적혀 있다. 내 주식의 미래는 얇아졌다.' },
          { title: '{stock}, 주가 오르자마자 유상증자', body: '오를 때를 기다렸다는 듯이 새 주식을 찍는다. 기다린 건 회사뿐이었다.' },
          { title: '{stock}, 주주에게 "새 주식 사 달라"', body: '안 사면 내 몫이 줄고, 사면 내 돈이 준다. 주주들은 둘 중 덜 아픈 쪽을 고르는 중이다.' },
        ],
      },
      cancel: {
        tag: '해명', title: '{stock}, 주주 반발에 유상증자 철회', body: '성난 주주들이 이겼다. 대신 회사 통장은 여전히 비어 있다.', after: [2, 6], impact: -0.5, shock: -0.6,
        versions: [
          { title: '{stock}, 유상증자 없던 일로', body: '회사로 항의 전화 수천 통이 걸려 왔다. 회사는 "시장 상황"을 이유로 접었다.' },
          { title: '{stock}, 증자 계획 접었다', body: '토론방이 이겼다. 회사 통장이 비어 있다는 것만 빼면 완벽한 승리다.' },
        ],
      },
    },
  },
  {
    id: 'dividend-up',

    name: '배당 두 배',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { characters: ['defensive', 'bluechip'] },
    impact: { target: 0.03 },
    days: 3,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock}, 배당 두 배로', body: '"우리 회사는 주주를 사랑합니다." 은퇴한 큰손들이 조용히 담는다.', impact: 1, shock: 0.4,
        versions: [
          { title: '{stock}, 배당금 역대 최대', body: '한 주에 3천 원이다. 은퇴한 큰손들의 문자에 웃음 표시가 늘었다.' },
          { title: '{stock}, "번 돈 절반은 주주에게"', body: '배당을 크게 늘린다. 연말까지 들고만 있으면 된다는데, 들고만 있는 게 제일 어렵다.' },
        ],
      },
    },
  },
  {
    id: 'stock-split',

    name: '액면 분할',
    layer: 'company',
    cooldown: 250,
    weight: 0.3,
    pick: { characters: ['bluechip', 'growth'] },
    impact: { target: 0.03 },
    days: 3,
    start: 'announce',
    stages: {
      // 회사 가치는 그대로라 impact 없이 분위기만
      announce: {
        tag: '공식 발표', title: '{stock}, 주식 10분의 1로 쪼갠다', body: '회사 가치는 그대로인데 왠지 싸 보인다. 개미들이 몰려온다.', shock: 1.2,
        versions: [
          { title: '{stock}, 1주를 5주로', body: '만 원짜리 한 장을 천 원짜리 열 장으로 바꾼 기분이다. 지갑이 두꺼워지니 마음도 넉넉해진다.' },
          { title: '{stock}, 액면 분할 결정', body: '한 주 값이 커피 한 잔 값이 됐다. "싸 보이면 산다"는 사람이 생각보다 많다.' },
        ],
      },
    },
  },
  {
    id: 'block-sale',

    name: '대주주 매각',
    layer: 'company',
    cooldown: 90,
    weight: 0.6,
    pick: { characters: ['growth', 'theme', 'dream'] },
    impact: { target: -0.06 },
    days: 2,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock} 대주주, 장 끝나고 지분 대량 매각', body: '"회사 미래를 믿는다"던 사람이 먼저 팔았다.', impact: 0.5, shock: 1,
        versions: [
          { title: '{stock} 대표 가족, 밤사이 주식 대량 처분', body: '공시는 밤 9시에 올라왔다. 아침에야 본 주주들만 모르는 일이었다.' },
          { title: '{stock} 2대 주주, 시세보다 싸게 지분 넘겨', body: '8% 깎아서 팔았다. 산 쪽도 판 쪽도 웃는데 개미만 운다.' },
          { title: '{stock} 회장, "세금 내려고" 주식 판다', body: '파는 이유까지 친절하게 알려 줬다. 그래도 파는 건 파는 거다.' },
        ],
      },
    },
  },
  {
    id: 'delisting',

    name: '상장폐지 위기',
    layer: 'company',
    cooldown: 200,
    weight: 0.3,
    pick: { characters: ['penny', 'dream'] },
    impact: { target: -0.3 },
    days: 5,
    start: 'late',
    stages: {
      late: {
        tag: '소문', title: '{stock}, 감사 보고서 제출 늦어져', body: '마감일이 지났는데 소식이 없다. 종목 토론방이 불안하다.',
        shock: 0.4, next: [{ to: 'reject', p: 0.4 }, { to: 'fine', p: 0.6 }],
        versions: [
          { title: '{stock} 감사인, "자료를 못 받았다"', body: '회계사들이 손을 들었다. 회사는 "서류가 너무 많아서"라고 했다.' },
          { title: '{stock}, 감사 보고서 마감 연장 신청', body: '"조금만 더"라는 공시가 올라왔다. 주주들은 조금도 더 못 기다리겠다.' },
        ],
      },
      reject: {
        tag: '공식 발표', title: '{stock}, 감사의견 거절… 상장폐지 위기', body: '장부를 믿을 수 없다는 판정이 나왔다. 토론방에는 "탈출은 지능순"이라는 글만 올라온다.',
        after: [1, 3], impact: 1, shock: 1.2, next: [{ to: 'revive', p: 0.5 }],
        versions: [
          { title: '{stock}, "판단할 수 없음"… 거래 정지', body: '서류는 끝내 오지 않았다. 토론방 공지가 "버티자"에서 "기도하자"로 바뀌었다.' },
          { title: '{stock}, 감사의견 거절에 관리 종목', body: '종목 이름 옆에 낯선 빨간 딱지가 붙었다. 매도 버튼만 바빠졌다.' },
        ],
      },
      revive: {
        tag: '후속 보도', title: '{stock}, 이의 신청 받아들여져 기사회생', body: '상장폐지는 피했다. 살아남은 주주들이 서로를 위로한다.', after: [5, 15], impact: -0.6, shock: -0.8,
        versions: [{ title: '{stock}, 개선 기간 1년 받아 살아남아', body: '거래가 다시 열렸다. 주주 단톡방 이름이 "생존자 모임"으로 바뀌었다.' }],
      },
      fine: {
        tag: '해명', title: '{stock}, "단순 지연" 감사 보고서 제출', body: '늦었을 뿐이라고 한다. 그동안 던진 사람만 억울하다.', after: [1, 3], shock: -0.4,
        versions: [
          { title: '{stock}, 밀린 서류 내고 "적정" 의견', body: '서류가 많긴 많았다고 한다. 그사이 던진 사람만 억울하다.' },
          { title: '{stock}, 늦은 감사 보고서 "문제없음"', body: '늦은 이유는 담당자의 휴가였다. 휴가 동안 주가는 혼자 일을 많이 했다.' },
        ],
      },
    },
  },
  {
    id: 'celeb-buy',

    name: '큰손 매수설',
    layer: 'company',
    cooldown: 90,
    weight: 0.6,
    pick: { characters: ['theme', 'penny', 'dream', 'growth'] },
    impact: { target: 0.08 },
    days: 3,
    start: 'rumor',
    stages: {
      rumor: {
        tag: '소문', title: '{stock}, 유명 큰손이 샀다는 소문', body: '"그분이 담았다더라"는 한마디에 거래량이 열 배로 뛰었다.', hype: 0.8, shock: 0.3, next: [{ to: 'filed', p: 0.4 }, { to: 'nope', p: 0.6 }],
        versions: [
          { title: '{stock}, "그 큰손 계좌에 찍혔다"는 말', body: '증권사 지점 직원의 사촌의 친구가 봤다고 한다. 출처가 길수록 거래량이 많아진다.' },
          { title: '{stock}, 슈퍼개미 매수설에 거래량 폭증', body: '"그분은 틀린 적이 없다"는 글이 돈다. 그분이 누군지는 아무도 모른다.' },
          { title: '{stock}, 유명 투자자 강연 화면에 로고?', body: '강연 화면 구석에 이 회사 로고가 비쳤다는 캡처가 돈다. 확대할수록 흐려진다.' },
        ],
      },
      filed: {
        tag: '공식 발표', title: '{stock}, 큰손 지분 5% 공시', body: '진짜였다. 주인공은 "슈퍼개미" {person} 씨. 그가 언제 팔지는 아무도 모른다.', after: [1, 4], unwind: true, impact: 1, shock: 0.3,
        versions: [
          { title: '{stock}, 슈퍼개미 {person} 씨 지분 공시', body: '사촌의 친구가 맞았다. 이제 {person} 씨가 언제 파느냐가 이 종목의 가장 큰 뉴스다.' },
          { title: '{stock}, "그분" 정체는 {person} 씨', body: '5%를 넘게 사서 공시가 나왔다. 따라 산 사람들은 그분의 다음 공시를 기다린다. 파는 공시일까 봐.' },
          { title: '{stock}, 큰손 {person} 씨 5% 보유', body: '캡처는 흐렸지만 공시는 또렷했다. 따라 사려던 사람들은 이미 오른 값에 고민 중이다.' },
        ],
      },
      nope: {
        tag: '해명', title: '{stock}, "그런 투자자 모른다"', body: '회사도 처음 듣는 이야기라고 한다. 소문만 믿고 산 {person} 씨가 제일 먼저 물렸다.', after: [1, 4], unwind: true, shock: -0.5,
        versions: [
          { title: '{stock}, 큰손 매수설 "사실무근"', body: '지점 직원은 그런 말을 한 적이 없다고 한다. 사촌의 친구는 연락이 안 된다.' },
          { title: '{stock}, 그 큰손 "처음 듣는 종목"', body: '본인이 직접 아니라고 했다. 소문을 퍼뜨린 계정은 오늘 아침 사라졌다.' },
          { title: '{stock}, 로고는 "다른 회사 것"', body: '확대해 보니 비슷하게 생긴 치킨집 로고였다. 소문만 믿고 산 {person} 씨가 제일 먼저 물렸다.' },
        ],
      },
    },
  },
  {
    id: 'ma-target',

    name: '인수합병설',
    layer: 'company',
    cooldown: 120,
    weight: 0.7,
    pick: { characters: ['theme', 'growth', 'cyclical', 'dream', 'penny'] },
    impact: { target: 0.15 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: {
        tag: '소문', title: '{stock}, 대기업에 팔린다는 소문', body: '대기업 회계사들이 사옥에 한 달째 드나든다고 한다. 비싸게 사 줄 거라는 기대가 붙는다.', hype: 0.8, shock: 0.3, next: [{ to: 'deal', p: 0.3 }, { to: 'deny', p: 0.7 }],
        versions: [
          { title: '{stock}, 사옥 1층 카페에 대기업 전략실 사람', body: '아메리카노 한 잔 마시는 모습이 찍혔다. 그 한 잔에 거래량이 스무 배.' },
          { title: '{stock}, 외국계 펀드가 눈독 들인다는 말', body: '외국 사람들이 공장 견학을 왔다고 한다. 견학 기념품이 뭐였는지까지 소문이 돈다.' },
        ],
      },
      deal: {
        tag: '공식 발표', title: '{stock}, 대기업에 인수 확정… 웃돈 40%', body: '웃돈을 얹어 사 가기로 했다. 끝까지 버틴 주주들의 승리.', after: [2, 8], unwind: true, impact: 1, shock: 0.5,
        versions: [
          { title: '{stock}, 경쟁사가 웃돈 35% 얹어 사 간다', body: '그 아메리카노는 진짜였다. 어제 판 사람은 조용히 알림을 껐다.' },
          { title: '{stock}, 외국계 펀드에 팔린다', body: '견학 기념품은 계약서였다. 끝까지 버틴 주주들이 웃고, 중간에 판 사람은 사진을 안 본다.' },
        ],
      },
      deny: {
        tag: '해명', title: '{stock}, "매각 검토한 적 없다"', body: '회사가 공시로 못을 박았다. 한 달째 드나들던 회계사들은 세무 조사 때문이었다.', after: [1, 5], unwind: true, shock: -0.4,
        versions: [
          { title: '{stock}, 인수설 "전혀 사실 아니다"', body: '1층 카페의 그 사람은 회의실을 빌리러 온 세무 공무원이었다.' },
          { title: '{stock}, 매각 협상 결렬', body: '값이 맞지 않았다고 한다. 미리 오른 주가가 협상 테이블보다 먼저 일어섰다.' },
        ],
      },
    },
  },
  {
    id: 'political-theme',

    name: '대선 테마주',
    layer: 'company',
    cooldown: 60,
    weight: 0.7,
    pick: { characters: ['theme', 'penny'] },
    impact: { target: 0.15 },
    days: 3,
    start: 'rumor',
    stages: {
      // 회사와 상관없는 이야기라 실제 가치는 그대로. 기대감만 왔다 간다. 진짜여도(real) 결말에서 기대감이 걷힌다
      rumor: {
        tag: '소문', title: '{stock} 대표, 유력 대선 후보와 동창?', body: '회사와 아무 관계 없는 이야기에 거래량이 50배 터졌다.', hype: 1,
        next: [{ to: 'real', p: 0.15, since: '2026-11-23' }, { to: 'deny', p: 0.85 }],
        versions: [
          { title: '{stock} 회장, 유력 후보와 같은 고향?', body: '후보 연설에 회장님 고향 마을 이름이 나왔다. 그 마을에 사는 사람만 3천 명이다.' },
          { title: '{stock}, 후보 공약 수혜주로 묶였다', body: '공약집 47쪽에 업종 이름이 한 번 나온다. 그것으로 충분했다.' },
          { title: '{stock} 사외이사, 후보 캠프 출신?', body: '사외이사의 대학 동아리 선배가 캠프에 있다고 한다. 한 다리 건너면 다 테마주다.' },
        ],
      },
      deny: {
        tag: '해명', title: '{stock}, "대표는 그분과 일면식도 없다"', body: '같은 학교도 아니었다. 올라간 계단을 엘리베이터로 내려온다.', after: [1, 4], unwind: true, shock: -0.6,
        versions: [
          { title: '{stock}, "회장님은 옆 마을 출신"', body: '같은 고향이 아니라 옆 마을이었다. 3km 차이에 주가가 30% 빠졌다.' },
          { title: '후보 측 "그 업종 지원은 검토 안 해"', body: '공약집 47쪽은 다음 판에서 빠졌다. 올라간 계단을 엘리베이터로 내려온다.' },
          { title: '{stock}, "사외이사는 캠프와 무관"', body: '동아리 선배는 다른 캠프였다. 한 다리 건너면 테마주지만 두 다리 건너면 그냥 남이다.' },
        ],
      },
      real: {
        tag: '후속 보도', title: '{stock} 대표, 그 후보와 진짜 동창이었다', body: '졸업 앨범 속 둘이 같은 반 같은 줄에 서 있다. 회사 실적과는 여전히 아무 관계가 없다.',
        after: [1, 4], hype: 1.6, shock: 0.5, next: [{ to: 'elected', p: 0.5 }, { to: 'dropout', p: 0.5 }],
        versions: [
          { title: '{stock} 회장, 후보와 진짜 한동네', body: '둘이 같은 개울에서 가재 잡던 사진이 돈다. 가재는 회사 사업과 상관없다.' },
          { title: '후보, 유세에서 {stock} 업종 직접 언급', body: '"꼭 키우겠다"는 한마디가 나왔다. 그 업종에서 제일 작은 회사가 제일 크게 뛰었다.' },
          { title: '{stock} 사외이사, 캠프 정책 자문 합류', body: '명함에 "자문"이 찍혔다. 무슨 자문인지는 아무도 모르지만 거래량은 다 안다.' },
        ],
      },
      elected: {
        tag: '종결', title: '{stock} 테마 후보 당선… 다음 날 하한가', body: '축하 화환은 회사로, 매도 주문은 개장 전에 도착했다. 재료 소멸이라고 한다.',
        after: [5, 12], unwind: true, shock: -0.8,
        versions: [{ title: '당선 축하 현수막 아래 {stock} 파랗게', body: '기다리던 일이 일어나자 다들 팔았다. 소문에 사서 뉴스에 판다는 말이 교과서처럼 맞았다.' }],
      },
      dropout: {
        tag: '종결', title: '{stock} 테마 후보, 경선에서 탈락', body: '토론방 대문의 후보 사진이 내려갔다. 주가도 조용히 원래 자리로 돌아갔다.',
        after: [5, 12], unwind: true, shock: -0.5,
        versions: [{ title: '{stock} 테마 후보, 지지율 3위로', body: '여론 조사 한 장에 테마가 끝났다. 회사는 원래 하던 일을 계속한다.' }],
      },
    },
  },
  {
    id: 'youtuber-pick',

    name: '유튜버 추천주',
    layer: 'company',
    cooldown: 60,
    weight: 0.6,
    pick: { characters: ['penny', 'theme', 'dream'] },
    impact: { target: 0.12 },
    days: 3,
    start: 'rumor',
    stages: {
      rumor: {
        tag: '소문', title: '주식 유튜버 "{person}TV", "{stock} 무조건 간다"', body: '구독자 백만 유튜버의 영상이 올라오고 5분 만에 매수 주문이 쏟아졌다.', hype: 0.9, shock: 0.5,
        next: [{ to: 'real', p: 0.15, since: '2026-11-23' }, { to: 'dump', p: 0.85 }],
        versions: [
          { title: '"{person}TV" 라이브, "{stock} 안 사면 평생 후회"', body: '새벽 2시 라이브에 3만 명이 들어왔다. 채팅창이 종목 이름으로 도배됐다.' },
          { title: '"{person}TV" 썸네일에 {stock}, "10배 간다"', body: '빨간 화살표 세 개짜리 썸네일이 올라왔다. 조회수가 오르는 속도로 주가도 올랐다.' },
          { title: '"{person}TV", "{stock}에 전 재산 걸었다"', body: '계좌 인증 화면까지 띄웠다. 구독자들이 의리로 따라 샀다.' },
        ],
      },
      dump: {
        tag: '후속 보도', title: '{stock} 추천한 "{person}TV", 미리 사 두고 팔았다', body: '영상 올리기 전에 사서, 오르자마자 팔았다고 한다. 구독 취소 버튼이 바쁘다.', after: [1, 3], unwind: true, shock: -0.8,
        versions: [
          { title: '"{person}TV", 라이브 끝나자 {stock} 다 팔았다', body: '라이브 중에 팔고 있었다는 계좌 내역이 돌았다. "평생 후회"는 시청자 몫이었다.' },
          { title: '"{person}TV", {stock} 영상 슬쩍 지웠다', body: '"10배 간다" 영상이 사라졌다. 남은 것은 캡처와 반 토막 난 계좌다.' },
          { title: '"전 재산" 걸었다던 "{person}TV", 다음 날 팔았다', body: '인증 화면은 모의 투자 계좌였다고 한다. 의리로 산 사람들은 의리로 버틴다.' },
        ],
      },
      real: {
        tag: '공식 발표', title: '"{person}TV"가 찍은 {stock}, 진짜 큰 계약 따냈다', body: '영상 속 근거는 엉망이었는데 결과는 맞았다. 댓글 창이 성지 순례 인증으로 가득하다.',
        after: [2, 6], unwind: true, impact: 1.2, shock: 0.5,
        versions: [{ title: '{stock} 대형 공급 계약… "{person}TV" 성지 됐다', body: '유튜버 본인도 왜 맞혔는지 모른다. 다음 영상 제목은 벌써 "제가 뭐랬습니까"다.' }],
      },
    },
  },
  {
    id: 'factory-fire',

    name: '공장 화재',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['semi', 'battery', 'consumer', 'oil', 'defense'], characters: ['bluechip', 'cyclical', 'growth', 'defensive'] },
    impact: { target: -0.05 },
    days: 4,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock} 공장에 불, 생산 멈춰', body: '다친 사람은 없다고 한다. 언제 다시 돌릴지는 아직 모른다.',
        impact: 1, shock: 1, next: [{ to: 'resume', p: 0.6 }],
        versions: [
          { title: '{stock} 물류 창고에 불, 출하 멈춰', body: '밤사이 창고 지붕이 내려앉았다. 다친 사람은 없고, 물건이 갈 곳이 없다.' },
          { title: '{stock} 공장 보일러실 화재, 라인 정지', body: '소방차 열두 대가 왔다. 불은 금방 잡혔는데 라인은 한동안 못 돈다.' },
        ],
      },
      resume: {
        tag: '후속 보도', title: '{stock}, 공장 일주일 만에 재가동', body: '생각보다 빨리 돌아왔다. 걱정했던 만큼은 아니었다.', after: [3, 8], impact: -0.6, shock: -0.5,
        versions: [
          { title: '{stock}, 임시 창고 빌려 출하 재개', body: '옆 동네 창고를 빌렸다. 트럭 기사님들이 길을 한 번씩 잃었을 뿐이다.' },
          { title: '{stock}, 보일러 새로 달고 라인 다시 돌린다', body: '새 보일러가 예전 것보다 좋다고 한다. 주가는 원래 자리로 돌아왔다.' },
        ],
      },
    },
  },
  {
    id: 'ceo-gaffe',

    name: '새벽 SNS 막말',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { characters: ['bluechip', 'growth', 'cyclical', 'defensive'] },
    impact: { target: -0.03 },
    days: 2,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock} 회장님, 새벽 SNS에 폭탄 발언', body: '"요즘 직원들은 너무 편하다"는 글이 캡처돼 퍼졌다. 불매 이야기까지 나온다.',
        impact: 0.5, shock: 1.2, next: [{ to: 'sorry', p: 0.6 }],
        versions: [
          { title: '{stock} 회장님, 새벽 SNS에 "주주는 손님일 뿐"', body: '새벽 3시의 철학이 캡처돼 아침 출근길에 퍼졌다.' },
          { title: '{stock} 회장님, 새벽 SNS로 경쟁사 저격', body: '"우리 제품이 백 배 낫다"는 글에 경쟁사 사장님이 웃는 얼굴로 답했다. 주가는 웃지 못했다.' },
        ],
      },
      sorry: {
        tag: '해명', title: '{stock} 회장님, "새벽 감성이었다" 사과', body: '글은 지워졌지만 캡처는 영원하다.', after: [1, 3], shock: -0.6,
        versions: [
          { title: '{stock} 회장님, "주주님 사랑합니다" 새 글', body: '하트가 열 개 붙었다. 캡처는 하나도 안 지워졌다.' },
          { title: '{stock} 회장님, "계정을 해킹당했다"', body: '해커의 말투가 회장님과 똑같았다는 댓글이 맨 위에 올랐다.' },
        ],
      },
    },
  },
  {
    id: 'patent-suit',

    name: '특허 소송',
    layer: 'company',
    cooldown: 150,
    weight: 0.5,
    pick: { sectors: ['semi', 'bio', 'battery'], characters: ['growth', 'bluechip', 'cyclical', 'dream'] },
    impact: { target: -0.06 },
    days: 4,
    start: 'sued',
    stages: {
      sued: {
        tag: '공식 발표', title: '{stock}, 해외 경쟁사에 특허 소송 당해', body: '"우리 기술을 베꼈다"는 소장이 날아왔다. 결과는 몇 주 뒤.',
        impact: 0.5, shock: 0.8, next: [{ to: 'win', p: 0.5 }, { to: 'lose', p: 0.5 }],
        versions: [
          { title: '{stock}, 먼나라 회사에 특허 침해로 피소', body: '"디자인이 똑같다"는 소장에 사진 두 장이 붙어 있다. 정말 똑같다.' },
          { title: '{stock}, 특허 괴물 회사에 소송 당해', body: '물건은 안 만들고 소송만 하는 회사다. 올해 마흔 번째 소송이라고 한다.' },
        ],
      },
      win: {
        tag: '후속 보도', title: '{stock}, 특허 소송 승소', body: '법원이 손을 들어 줬다. 걱정에 팔았던 사람들이 다시 산다.', after: [5, 15], impact: -0.5, shock: -0.8,
        versions: [
          { title: '{stock}, "특허 침해 아니다" 판결', body: '두 사진의 차이를 법원은 찾아냈다. 개미들은 아직 못 찾았다.' },
          { title: '{stock}, 특허 괴물에 이겼다', body: '마흔 번째 소송은 졌다. 괴물 회사는 벌써 마흔한 번째 소장을 쓰고 있다.' },
        ],
      },
      lose: {
        tag: '후속 보도', title: '{stock}, 특허 소송 패소… 배상금 4천억 원', body: '1년 치 이익이 배상금으로 나간다. 회사는 항소하겠다지만 주가는 기다려 주지 않는다.', after: [5, 15], impact: 1, shock: 1,
        versions: [
          { title: '{stock}, 특허 소송 져서 그 제품 못 판다', body: '법원이 판매 금지를 내렸다. 창고의 재고를 어떻게 할지는 아무도 말하지 않는다.' },
          { title: '{stock}, 특허 괴물에 패소… 사용료 수천억', body: '물건을 안 만드는 회사가 이겼다. 이제 하나 팔 때마다 사용료가 나간다.' },
        ],
      },
    },
  },

  // ───────────── 개별 기업: 세력 소식 (엔진이 세력이 띄우는 날 직접 붙인다. 맨 위 "세력 소식") ─────────────
  {
    id: 'force-pump',

    name: '이유 없는 급등',
    layer: 'company',
    weight: 0,
    since: '2026-11-17',
    impact: {},
    days: 1,
    start: 'pump',
    stages: {
      pump: {
        tag: '소문', title: '{stock}, 이유 없이 오른다', body: '공시도 기사도 없다. 종목 토론방에는 "세력 들어왔다"는 글만 백 개째다.', next: [{ to: 'dump', p: 1 }],
        versions: [
          { title: '{stock}, 오르는 이유를 회사도 모른다', body: '회사에 전화했더니 "저희도 궁금합니다"라는 답이 왔다. 토론방은 벌써 "세력 형님들 감사합니다".' },
          { title: '{stock}, 소식 하나 없이 거래량 서른 배', body: '어제까지 하루 거래 대금이 커피 몇 잔 값이었다. 토론방에서는 "큰 거 들어왔다"는 말만 돈다.' },
          { title: '{stock}, 갑자기 빨갛다', body: '어제까지 아무도 이름을 몰랐다. 오늘은 검색어 1위다. 이유는 여전히 아무도 모른다.' },
        ],
      },
      against: {
        tag: '소문', title: '{stock}, 나쁜 소식에도 오른다', body: '악재가 나왔는데 빨갛다. 토론방은 "세력이 받쳐 준다"며 들떴다. 받쳐 주는 사람은 보이지 않는다.', next: [{ to: 'dump', p: 1 }],
        versions: [
          { title: '{stock}, 악재 뜬 날 거꾸로 급등', body: '뉴스를 두 번 읽었다. 분명 나쁜 소식이다. 토론방에서는 "세력 들어왔다"가 답이 됐다.' },
          { title: '{stock}, 거꾸로 가는 주가', body: '떨어져야 할 날 오른다. 증권가는 설명을 포기했고 토론방은 "세력"이라는 말로 설명을 끝냈다.' },
        ],
      },
      dump: {
        tag: '후속 보도', title: '{stock}, 오른 만큼 내렸다', body: '오른 이유를 모르니 내린 이유도 모른다. 토론방의 "세력 형님"들은 연락이 끊겼다.',
        versions: [
          { title: '{stock}, 세력 빠졌다는 말에 급락', body: '들어올 때처럼 나갈 때도 말이 없었다. 꼭대기에서 산 사람만 남았다.' },
          { title: '{stock}, 사흘 천하', body: '검색어 1위는 하루 만에 내려왔다. 주가는 그보다 빨리 내려왔다.' },
          { title: '{stock}, 아침부터 매도 폭탄', body: '누군가 한꺼번에 던졌다. 누군지는 오를 때처럼 아무도 모른다.' },
        ],
      },
    },
  },

  // ───────────── 개별 기업: 대박 연재 (몇 주에 걸쳐 한 종목이 몇 배 가거나 무너진다. 한 번에 하나) ─────────────
  // 단서(소문) → 부분 확인 → 과열 → 결말(대박·반쪽·붕괴). 기대감(hype)으로 몇 배까지 올렸다가 결말에서 갈린다
  {
    id: 'saga-cure',

    name: '기적의 물질',
    layer: 'company',
    weight: 0.025,
    cooldown: 250,
    group: 'saga',
    solo: true,
    since: '2026-11-23',
    pick: { sectors: ['bio'], characters: ['dream'], tags: ['cancer', 'stemcell', 'gene'] },
    impact: { target: 1 },
    days: 10,
    start: 'clue',
    stages: {
      clue: {
        tag: '소문', title: '{stock}, 학회 초록에 "완치"라는 한 단어', body: '해외 학회 초록집 구석에서 누군가 찾아냈다. 회사는 말이 없고, 토론방은 밤새 그 한 단어를 번역하고 있다.',
        hype: 0.3, shock: 0.15, next: [{ to: 'partial', p: 1 }],
        versions: [
          { title: '{stock} 연구소, 사흘째 밤새 불이 켜져 있다', body: '주차장 사진 한 장이 돈다. 연구원들이 집에 안 간다고 한다. 왜인지는 아무도 모른다.' },
          { title: '{stock}, 큰나라 제약사 사람들이 다녀갔다는 말', body: '공항에서 그 회사 이름 피켓을 봤다는 글이 올라왔다. 사진은 흔들렸고 거래량은 흔들리지 않았다.' },
        ],
      },
      partial: {
        tag: '후속 보도', title: '{stock}, 중간 결과 "환자 열 명 중 셋 호전"', body: '회사는 "초기 결과일 뿐"이라고 선을 그었다. 토론방은 이미 완치 축하 케이크를 주문했다.',
        after: [5, 8], hype: 0.8, shock: 0.25, next: [{ to: 'frenzy', p: 1 }],
        versions: [
          { title: '{stock} 동물 실험, 학술지 표지에 실렸다', body: '표지에서 쥐 한 마리가 웃고 있다. 그 쥐가 오늘 시가총액을 2천억 원 올렸다.' },
          { title: '{stock} 대표, "결과는 숫자가 말해 줄 것"', body: '숫자는 아직 안 나왔다. 대신 대표의 미소가 캡처돼 토론방 대문에 걸렸다.' },
        ],
      },
      frenzy: {
        tag: '후속 보도', title: '{stock}, 한 달 새 주가 다섯 배', body: '점심시간 식당의 절반이 이 종목 이야기다. 어제 처음 산 사람이 오늘 강의를 한다.',
        after: [5, 8], hype: 1.5, shock: 0.3, next: [{ to: 'boom', p: 0.4 }, { to: 'half', p: 0.15 }, { to: 'bust', p: 0.45 }],
        versions: [
          { title: '{stock} 주주 카페 회원 10만 명 돌파', body: '카페 이름은 "완치원정대". 공지에는 "절대 팔지 마세요"가 굵은 글씨로 박혀 있다.' },
          { title: '{stock}, 시가총액이 대형 제약사를 넘었다', body: '매출은 그 회사의 백분의 일이다. 증권가 보고서는 "설명하기 어렵다"로 끝난다.' },
        ],
      },
      boom: {
        tag: '공식 발표', title: '{stock}, 큰나라 제약사에 기술 수출… 5조 원', body: '진짜였다. 카페 회원들이 서로를 "형님"이라고 부르기 시작했다. 판 사람은 조용히 탈퇴했다.',
        after: [6, 10], impact: 0.5, shock: 0.4,
        versions: [{ title: '{stock}, 임상 성공… "치료법을 바꿀 것"', body: '학회장에서 기립 박수가 나왔다. 처음 소문을 올린 사람의 글에 성지 순례 댓글이 줄을 선다.' }],
      },
      half: {
        tag: '후속 보도', title: '{stock}, 결과는 "일부 환자에게만 효과"', body: '실패는 아니라는데 성공도 아니라고 한다. 다섯 배였던 주가가 두 배로 줄었다. 이것도 두 배이긴 하다.',
        after: [6, 10], hype: 0.5, shock: -0.6,
      },
      bust: {
        tag: '공식 발표', title: '{stock}, 임상 결과 "가짜 약과 차이 없음"', body: '약을 먹은 쪽과 설탕물을 먹은 쪽이 똑같았다. 카페 공지가 "절대 팔지 마세요"에서 "서로 탓하지 맙시다"로 바뀌었다.',
        after: [6, 10], unwind: true, impact: -0.35, shock: -1,
        versions: [{ title: '{stock}, 중간 결과 다시 세어 보니 틀렸다', body: '호전된 환자 셋은 둘이었고, 하나는 원래 괜찮았다. 하한가에 팔겠다는 주문만 천만 주 쌓였다.' }],
      },
    },
  },
  {
    id: 'saga-stone',

    name: '공중에 뜬 돌',
    layer: 'company',
    weight: 0.03,
    cooldown: 250,
    group: 'saga',
    solo: true,
    since: '2026-11-23',
    pick: { characters: ['theme', 'penny'] },
    impact: { target: 1.3 },
    days: 10,
    start: 'clue',
    stages: {
      // 회사가 지분을 가진 연구소의 신소재 이야기(어느 업종에나 붙는 "관련주")
      clue: {
        tag: '소문', title: '{stock} 투자한 연구소, "공중에 뜨는 돌" 영상', body: '논문 사전 공개 사이트에 영상이 올라왔다. 검은 돌멩이가 자석 위에 반쯤 떠 있다. 그 연구소 주주 명단 맨 위에 이 회사가 있다.',
        hype: 0.3, shock: 0.15, next: [{ to: 'partial', p: 1 }],
        versions: [
          { title: '{stock} 관계 연구소, "상온에서 전기 저항 0"', body: '물리학과 대학원생들이 밤새 논문을 읽었다. 개미들은 논문 대신 관련주 목록을 읽었다.' },
        ],
      },
      partial: {
        tag: '후속 보도', title: '먼나라 대학 "일부 재현"… {stock} 상한가', body: '돌멩이가 반의반쯤 떴다고 한다. 반의반이면 충분하다는 것이 토론방의 결론이다.',
        after: [5, 8], hype: 0.8, shock: 0.25, next: [{ to: 'frenzy', p: 1 }],
        versions: [
          { title: '먼나라 연구팀 "비슷한 현상 봤다"… {stock} 급등', body: '"비슷한"이 어디까지인지는 아무도 묻지 않았다. 편의점 계산대에서도 자석 이야기가 나온다.' },
        ],
      },
      frenzy: {
        tag: '후속 보도', title: '{stock}, 3주 만에 주가 다섯 배', body: '회사가 하는 일은 그대로인데 주가만 공중에 떴다. 택시 기사님이 "그 돌멩이 주식"을 추천했다.',
        after: [5, 8], hype: 1.5, shock: 0.3, next: [{ to: 'boom', p: 0.4 }, { to: 'half', p: 0.15 }, { to: 'bust', p: 0.45 }],
        versions: [
          { title: '{stock}, 투자 경고 딱지 붙고도 또 상한가', body: '거래소가 "투자 경고"를 붙였다. 토론방은 그 딱지를 훈장처럼 캡처해 돌린다.' },
          { title: '문방구 자석 품절… {stock} 주주들 집에서 실험 중', body: '초등학생 과학 숙제도 "공중에 뜨는 돌"이다. 주주들은 집에서 직접 돌을 띄워 보고 있다.' },
        ],
      },
      boom: {
        tag: '공식 발표', title: '"공중에 뜬 돌" 검증 통과… {stock} 또 상한가', body: '검증 위원회가 진짜라고 했다. 세상을 바꿀 기술이라는데, 일단 바뀐 건 주주 단톡방 이름이다.',
        after: [6, 10], impact: 0.5, shock: 0.4,
        versions: [{ title: '{stock}, 신소재 양산 공장 짓는다', body: '처음 영상을 비웃던 교수님이 오늘 인터뷰에서 "처음부터 가능성을 봤다"고 했다.' }],
      },
      half: {
        tag: '후속 보도', title: '신소재 "진짜지만 영하 200도에서만"… {stock} 급락', body: '뜨기는 뜬다. 액체 질소 통 안에서만. 냉동실에 돌을 넣어 본 주주들이 실망했다.',
        after: [6, 10], hype: 0.5, shock: -0.6,
      },
      bust: {
        tag: '공식 발표', title: '검증 위원회 "그냥 자석이었다"… {stock} 하한가', body: '돌멩이에 쇳가루가 섞여 있었다고 한다. 뜬 것은 돌이 아니라 주가였다.',
        after: [6, 10], unwind: true, impact: -0.3, shock: -1,
        versions: [{ title: '"공중에 뜬 돌" 재현 실패… {stock} 하한가', body: '세계 연구소 스무 곳이 해 봤는데 돌은 한 번도 안 떴다. 주가만 땅을 뚫고 내려간다.' }],
      },
    },
  },

  // ───────────── 개별 기업: 주력 사업 이야기 (꼬리표로 고름, stocks.ts의 tags) ─────────────

  // 반도체·AI
  {
    id: 'memory-supply',

    name: 'AI 메모리 공급',
    layer: 'company',
    cooldown: 120,
    weight: 0.8,
    pick: { sectors: ['semi'], tags: ['memory'] },
    impact: { target: 0.1 },
    days: 5,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 큰나라 AI 회사와 차세대 메모리 공급 협상', body: '큰나라로 출장 간 임원들이 돌아오지 않는다. "품질 시험 마지막 단계"라는 업계 이야기가 돈다.', hype: 0.7, next: [{ to: 'signed', p: 0.55 }, { to: 'lost', p: 0.45 }] },
      signed: { tag: '공식 발표', title: '{stock}, 큰나라 AI 회사에 메모리 5년 독점 공급', body: '계약 규모만 20조 원. {person} 연구원은 목표가를 두 배로 올렸다.', after: [2, 8], unwind: true, impact: 1, shock: 0.5 },
      lost: { tag: '공식 발표', title: '{stock} 차세대 메모리, 품질 시험 탈락', body: '열이 너무 난다는 판정. 물량은 경쟁사가 가져갔다.', after: [2, 8], unwind: true, impact: -0.4, shock: -0.9 },
    },
  },
  {
    id: 'ai-chip-launch',

    name: '새 AI 칩',
    layer: 'company',
    cooldown: 120,
    weight: 0.7,
    pick: { sectors: ['semi'], tags: ['ai-chip'] },
    impact: { target: 0.12 },
    days: 4,
    start: 'leak',
    stages: {
      leak: { tag: '소문', title: '{stock} 새 AI 칩 "전기 절반, 속도 두 배" 유출', body: '해외 기술 블로그에 벤치마크 표가 올라왔다. 진짜인지는 아무도 모른다.', hype: 0.8, next: [{ to: 'hit', p: 0.5 }, { to: 'meh', p: 0.5 }] },
      hit: { tag: '공식 발표', title: '{stock}, AI 칩 "반딧불" 공개… 빅테크들 줄 서', body: '발표를 맡은 {person} 연구원의 한마디 "전기세 걱정 마세요"가 화제다.', after: [2, 6], unwind: true, impact: 1, shock: 0.6 },
      meh: { tag: '후속 보도', title: '{stock} AI 칩, 실제 성능은 광고의 절반', body: '{person} 연구원은 "가장 좋은 조건에서 잰 것"이라고 해명했다.', after: [2, 6], unwind: true, impact: -0.3, shock: -0.8 },
    },
  },
  {
    id: 'chip-localize',

    name: '소재 국산화',
    layer: 'company',
    cooldown: 150,
    weight: 0.5,
    pick: { sectors: ['semi'], tags: ['chip-supply'] },
    impact: { target: 0.08 },
    days: 5,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '먼나라 소재 수출 규제설… {stock} 국산화 기대', body: '"우리 걸 쓰면 된다"는 기대에 매수가 몰린다.', hype: 0.8, shock: 0.3, next: [{ to: 'ban', p: 0.5 }, { to: 'nothing', p: 0.5 }] },
      ban: { tag: '공식 발표', title: '수출 규제 현실로… {stock}, 대형 반도체 회사 납품 두 배로', body: '어제까지 "품질이 안 된다"던 반도체 회사 구매팀이 오늘은 "언제 되냐"고 묻는다.', after: [2, 7], unwind: true, impact: 1, shock: 0.5 },
      nothing: { tag: '해명', title: '먼나라 "수출 규제 없다"… {stock} 기대감 빠져', body: '외교부끼리 웃으며 악수했다. 테마도 같이 끝났다.', after: [2, 7], unwind: true, shock: -0.6 },
    },
  },
  {
    id: 'ai-assistant',

    name: '수학 만점 AI',
    layer: 'company',
    cooldown: 120,
    weight: 0.6,
    pick: { sectors: ['semi', 'platform'], tags: ['ai-app'] },
    impact: { target: 0.08 },
    days: 3,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock} AI 비서, 대학 수학 시험 만점', body: '출시 사흘 만에 가입자 백만. 직장인들은 보고서를 대신 써 달라고 한다.',
        impact: 1, shock: 0.8, next: [{ to: 'cheat', p: 0.35 }],
      },
      cheat: { tag: '후속 보도', title: '{stock} AI, 알고 보니 시험 문제를 미리 외웠다', body: '문제 순서만 바꾸니 점수가 반으로 떨어졌다.', after: [2, 6], impact: -0.5, shock: -0.8 },
    },
  },
  {
    id: 'robot-order',

    name: '물류 로봇 수주',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['semi'], tags: ['robot'] },
    impact: { target: 0.09 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 대형 물류센터 로봇 수주설', body: '물류센터 안에서 {stock} 로봇이 시범 운행하는 영상이 돈다.', hype: 0.7, next: [{ to: 'signed', p: 0.5 }, { to: 'test', p: 0.5 }] },
      signed: { tag: '공식 발표', title: '{stock}, 새벽배송 물류센터에 로봇 500대 공급', body: '사람 대신 밤새 상자를 나른다. 로봇은 야근 수당이 없다.', after: [2, 6], unwind: true, impact: 1, shock: 0.5 },
      test: { tag: '해명', title: '{stock}, "시범 운행일 뿐, 계약은 아직"', body: '영상 속 로봇은 빌려 간 한 대였다.', after: [2, 6], unwind: true, shock: -0.5 },
    },
  },
  {
    id: 'quantum-demo',

    name: '상온 양자 칩',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['semi'], tags: ['quantum'] },
    impact: { target: 0.2 },
    days: 4,
    start: 'teaser',
    stages: {
      teaser: { tag: '소문', title: '{stock}, "상온 양자 칩" 시연회 연다', body: '세계 최초라는 말에 매수 주문이 쏟아진다. 매출은 여전히 0원.', hype: 1, shock: 0.3, next: [{ to: 'success', p: 0.2 }, { to: 'fail', p: 0.8 }] },
      success: { tag: '공식 발표', title: '{stock}, 상온 양자 칩 시연 성공', body: '해외 학계도 놀랐다. 정말로 돌아갔다.', after: [2, 6], unwind: true, impact: 1, shock: 0.6 },
      fail: { tag: '후속 보도', title: '{stock} 양자 칩 시연회, 화면에 "로딩 중"만 30분', body: '{person} 대표는 "환경 문제"라고 했다. 객석의 절반이 먼저 나갔다.', after: [2, 6], unwind: true, impact: -0.2, shock: -0.9 },
    },
  },

  // 방산
  {
    id: 'tank-export',

    name: '전차 400대',
    layer: 'company',
    cooldown: 150,
    weight: 0.6,
    pick: { sectors: ['defense'], tags: ['arms'] },
    impact: { target: 0.1 },
    days: 5,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '먼나라, {stock} 전차 400대 도입 검토', body: '시험장에서 진흙탕을 달리는 영상이 먼나라 뉴스에 나왔다.', hype: 0.7, next: [{ to: 'signed', p: 0.6 }, { to: 'lost', p: 0.4 }] },
      signed: { tag: '공식 발표', title: '{stock}, 전차 400대 9조 원 수출 계약', body: '역대 최대다. 협상을 이끈 {person} 상무는 먼나라에서 석 달을 지냈다.', after: [3, 10], unwind: true, impact: 1, shock: 0.5 },
      lost: { tag: '공식 발표', title: '{stock} 전차 수출, 막판에 경쟁국이 가져가', body: '값을 더 깎아 준 나라가 이겼다. 진흙탕 영상은 조회수만 남았다.', after: [3, 10], unwind: true, impact: -0.3, shock: -0.8 },
    },
  },
  {
    id: 'missile-test',

    name: '요격 미사일',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['defense'], tags: ['missile'] },
    impact: { target: 0.09 },
    days: 3,
    start: 'set',
    stages: {
      set: { tag: '소문', title: '{stock} 요격 미사일, 이번 주 시험 발사', body: '발사대 사진이 공개됐다. 성공하면 수출 길이 열린다.', hype: 0.6, next: [{ to: 'hit', p: 0.65 }, { to: 'miss', p: 0.35 }] },
      hit: { tag: '공식 발표', title: '{stock} 요격 미사일, 표적 정확히 맞혀', body: '관제실에서 박수가 터졌다. 중동에서 문의 전화가 온다.', after: [2, 6], unwind: true, impact: 1, shock: 0.5 },
      miss: { tag: '공식 발표', title: '{stock} 요격 미사일, 표적 빗나가 바다에 풍덩', body: '다음 시험은 몇 달 뒤. 바다에 빠진 건 미사일만이 아니다.', after: [2, 6], unwind: true, impact: -0.5, shock: -1 },
    },
  },
  {
    id: 'warship-order',

    name: '잠수함 수주',
    layer: 'company',
    cooldown: 150,
    weight: 0.5,
    pick: { sectors: ['defense'], tags: ['warship'] },
    impact: { target: 0.1 },
    days: 5,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 먼나라 잠수함 3척 최종 후보', body: '먼나라 해군 대표단이 조선소를 둘러봤다고 한다.', hype: 0.7, next: [{ to: 'signed', p: 0.5 }, { to: 'lost', p: 0.5 }] },
      signed: { tag: '공식 발표', title: '{stock}, 잠수함 3척 4조 원 수주', body: '용접 불꽃이 밤새 꺼지지 않을 것 같다.', after: [3, 10], unwind: true, impact: 1, shock: 0.5 },
      lost: { tag: '공식 발표', title: '{stock} 잠수함 수주 불발', body: '먼나라는 다른 나라 잠수함을 골랐다. 조선소 구내식당 메뉴가 조용히 바뀌었다.', after: [3, 10], unwind: true, impact: -0.3, shock: -0.8 },
    },
  },
  {
    id: 'ammo-order',

    name: '1조 원 탄약',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['defense'], tags: ['ammo'] },
    impact: { target: 0.07 },
    days: 4,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 유럽 군대에 1조 원 장기 납품 계약', body: '전쟁이 길어지며 창고가 비었다고 한다. 공장은 3교대로 돈다.', impact: 1, shock: 0.6 },
    },
  },
  {
    id: 'drone-deploy',

    name: '국경의 드론',
    layer: 'company',
    cooldown: 100,
    weight: 0.5,
    pick: { sectors: ['defense'], tags: ['drone'] },
    impact: { target: 0.1 },
    days: 3,
    start: 'clip',
    stages: {
      clip: { tag: '소문', title: '먼나라 국경 영상에 {stock} 드론이 찍혔다?', body: '날개 모양이 똑같다는 분석 글이 퍼진다.', hype: 0.8, shock: 0.4, next: [{ to: 'confirm', p: 0.4 }, { to: 'other', p: 0.6 }] },
      confirm: { tag: '공식 발표', title: '{stock}, 정찰 드론 2천 대 추가 주문 받아', body: '날개 모양 분석 글이 맞았다. 실전에서 잘 버텼다고 한다.', after: [1, 5], unwind: true, impact: 1, shock: 0.5 },
      other: { tag: '해명', title: '{stock}, "영상 속 드론은 우리 것 아님"', body: '모양만 비슷한 장난감이었다.', after: [1, 4], unwind: true, shock: -0.6 },
    },
  },
  {
    id: 'space-launch',

    name: '위성 발사',
    layer: 'company',
    cooldown: 150,
    weight: 0.5,
    pick: { sectors: ['defense'], tags: ['space'] },
    impact: { target: 0.12 },
    days: 3,
    start: 'countdown',
    stages: {
      countdown: { tag: '소문', title: '{stock} 위성, 내일 새벽 발사', body: '발사 생중계 예약자가 50만 명을 넘었다.', hype: 0.7, next: [{ to: 'orbit', p: 0.65 }, { to: 'lost', p: 0.35 }] },
      orbit: { tag: '공식 발표', title: '{stock} 초소형 위성, 궤도 진입 성공', body: '첫 사진이 내려왔다. 한반도가 또렷하다.', after: [1, 2], unwind: true, impact: 1, shock: 0.6 },
      lost: { tag: '공식 발표', title: '{stock} 위성, 발사 73초 만에 교신 끊겨', body: '로켓은 날았는데 위성이 대답이 없다.', after: [1, 2], unwind: true, impact: -0.6, shock: -1 },
    },
  },
  {
    id: 'peace-hotline',

    name: '남북 핫라인',
    layer: 'company',
    cooldown: 120,
    weight: 0.4,
    pick: { sectors: ['defense'], tags: ['peace'] },
    impact: { target: 0.12 },
    days: 3,
    start: 'rumor',
    stages: {
      // 평화 뉴스가 뜨면 오르는 종목. 실체보다 기대감이 크다
      rumor: { tag: '소문', title: '남북 핫라인 복원설… {stock} 통신 장비 납품 기대', body: '"판문점에서 전화기를 설치하는 걸 봤다"는 글이 돈다.', hype: 1, next: [{ to: 'yes', p: 0.3 }, { to: 'no', p: 0.7 }] },
      yes: { tag: '공식 발표', title: '남북 통신선 다시 연결, {stock} 암호 장비 들어간다', body: '첫 통화는 "잘 들립니까?"였다고 한다.', after: [2, 6], unwind: true, impact: 1, shock: 0.4 },
      no: { tag: '해명', title: '북쪽 "응답 없음"… {stock} 하루 만에 원위치', body: '전화기는 그냥 고장 난 걸 고친 것이었다.', after: [1, 4], unwind: true, shock: -0.7 },
    },
  },

  // 정유·에너지
  {
    id: 'crude-deal',

    name: '원유 할인 계약',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['oil'], tags: ['refinery'] },
    impact: { target: 0.05 },
    days: 4,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 산유국과 원유 10년 할인 도입 계약', body: '남들보다 싸게 사서 같은 값에 판다. 정제 마진이 두툼해진다.', impact: 1, shock: 0.5 },
    },
  },
  {
    id: 'oil-discovery',

    name: '동해 가스전',
    layer: 'company',
    cooldown: 150,
    weight: 0.5,
    pick: { sectors: ['oil'], tags: ['drilling'] },
    impact: { target: 0.2 },
    days: 5,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 동해 가스전 시추 결과 발표 임박', body: '"산유국이 될 수도 있다"는 기사 한 줄에 매수 주문이 쏟아진다.', hype: 0.9, shock: 0.4, next: [{ to: 'found', p: 0.15 }, { to: 'dry', p: 0.85 }] },
      found: { tag: '공식 발표', title: '{stock}, 동해서 30년 쓸 가스 발견', body: '정말 나왔다. 이 회사 주주들은 오늘 저녁 고기를 먹는다.', after: [3, 10], unwind: true, impact: 1, shock: 0.6 },
      dry: { tag: '공식 발표', title: '{stock}, 시추 결과 "물만 나왔다"', body: '바닷물이었다. 산유국의 꿈은 다음 기회에.', after: [3, 10], unwind: true, impact: -0.2, shock: -0.8 },
    },
  },
  {
    id: 'solar-record',

    name: '태양전지 신기록',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['oil'], tags: ['renewable'] },
    impact: { target: 0.08 },
    days: 4,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock}, 효율 세계 최고 태양전지 개발', body: '같은 지붕에서 전기가 30% 더 나온다. 큰나라 발전소들이 관심을 보인다.',
        impact: 1, shock: 0.6, next: [{ to: 'order', p: 0.4 }],
      },
      order: { tag: '후속 보도', title: '{stock}, 큰나라 사막 태양광 단지 수주', body: '축구장 3천 개 넓이다. 모래 위에 유리판을 까는 데만 3년이 걸린다.', after: [5, 15], impact: 0.6, shock: 0.4 },
    },
  },
  {
    id: 'hydrogen-plan',

    name: '수소 충전소',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['oil'], tags: ['hydrogen'] },
    impact: { target: 0.1 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '정부, 수소 충전소 천 곳 짓는다… {stock} 들썩', body: '국무회의 자료에 "수소"가 열두 번 나왔다고 한다.', hype: 0.8, next: [{ to: 'yes', p: 0.5 }, { to: 'cut', p: 0.5 }] },
      yes: { tag: '공식 발표', title: '수소 충전소 천 곳 확정, {stock} 첫 300곳 따내', body: '고속도로 휴게소마다 수소 충전기가 선다.', after: [3, 10], unwind: true, impact: 1, shock: 0.5 },
      cut: { tag: '공식 발표', title: '수소 예산 반 토막… {stock} 실망', body: '천 곳이 오백 곳이 됐고, 그마저 내년부터다.', after: [3, 10], unwind: true, impact: -0.3, shock: -0.8 },
    },
  },
  {
    id: 'gas-price-up',

    name: '가스 요금 인상',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['oil'], tags: ['gas'] },
    impact: { target: 0.05 },
    days: 3,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '도시가스 요금 15% 인상 확정, {stock} 숨통', body: '집집마다 보일러 온도를 한 칸씩 내린다. 회사 장부는 한 칸 올라간다.', impact: 1, shock: 0.5 },
    },
  },
  {
    id: 'plastic-recycle',

    name: '페트병 원료',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['oil'], tags: ['chemical'] },
    impact: { target: 0.06 },
    days: 4,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 버린 페트병으로 새 원료 뽑는 공장 착공', body: '음료 회사들이 "우리 병도 받아 달라"며 줄을 섰다.', impact: 1, shock: 0.6 },
    },
  },

  // 제약·바이오
  {
    id: 'clinical',

    name: '췌장암 신약',
    layer: 'company',
    cooldown: 150,
    group: 'clinical',
    weight: 0.7,
    pick: { sectors: ['bio'], tags: ['cancer'] },
    impact: { target: 0.15 },
    days: 3,
    start: 'leak',
    stages: {
      leak: { tag: '소문', title: '{stock} 췌장암 신약, "종양이 줄었다" 학회 초록 유출', body: '학회 발표를 사흘 앞두고 요약본이 먼저 돌았다.', hype: 0.8, next: [{ to: 'success', p: 0.35 }, { to: 'fail', p: 0.45 }, { to: 'delay', p: 0.2 }] },
      success: { tag: '공식 발표', title: '{stock}, 세계 최초 췌장암 표적치료제 임상 3상 성공', body: '생존 기간이 두 배로 늘었다. 연구를 이끈 {person} 박사는 "10년 걸렸다"며 울었다.', after: [2, 6], unwind: true, impact: 1.5, shock: 0.6 },
      fail: { tag: '공식 발표', title: '{stock} 항암제, 생존 기간 늘리지 못해', body: '주요 지표를 달성하지 못했다. 하한가 직행.', after: [2, 6], unwind: true, impact: -1.6, shock: -1.2 },
      delay: { tag: '후속 보도', title: '{stock}, 항암제 임상 결과 발표 연기', body: '"추가 분석이 필요하다"고 한다. 토론방은 좋은 뜻이라는 쪽과 나쁜 뜻이라는 쪽으로 반반 갈렸다.', after: [2, 6], unwind: true, shock: -0.4, next: [{ to: 'success', p: 0.4 }, { to: 'fail', p: 0.6 }] },
    },
  },
  {
    id: 'drug-approval',

    name: '비만약',
    layer: 'company',
    cooldown: 150,
    group: 'clinical',
    weight: 0.7,
    pick: { sectors: ['bio'], tags: ['obesity'] },
    impact: { target: 0.12 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock} 비만약, "한 달에 8kg" 임상 후기', body: '임상 참가자의 체중계 사진이 커뮤니티에 올라왔다.', hype: 0.7, next: [{ to: 'ok', p: 0.55 }, { to: 'no', p: 0.45 }] },
      ok: { tag: '공식 발표', title: '{stock} 먹는 비만약, 판매 허가… 상용화 돌입', body: '주사 대신 알약 하나. 출시 전 선주문이 생산량의 세 배다.', after: [2, 8], unwind: true, impact: 1, shock: 0.6 },
      no: { tag: '공식 발표', title: '{stock} 비만약, 부작용 논란에 허가 보류', body: '살은 빠지는데 머리카락도 빠진다는 보고가 나왔다.', after: [2, 8], unwind: true, impact: -0.6, shock: -1 },
    },
  },
  {
    id: 'hairloss-trial',

    name: '탈모약',
    layer: 'company',
    cooldown: 150,
    group: 'clinical',
    weight: 0.6,
    pick: { sectors: ['bio'], tags: ['hairloss'] },
    impact: { target: 0.14 },
    days: 3,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock} 탈모약 쓴 {person} 상무, 주총에 모자 벗고 등장', body: '정수리 사진이 확대돼 돈다. 개미들이 돋보기를 꺼냈다.', hype: 0.9, shock: 0.3, next: [{ to: 'success', p: 0.3 }, { to: 'fail', p: 0.7 }] },
      success: { tag: '공식 발표', title: '{stock} 탈모약 3상 성공, "머리카락 30% 늘어"', body: '전 세계 탈모인이 기다리던 소식. 주문 문의에 회사 전화가 먹통이다.', after: [2, 6], unwind: true, impact: 1, shock: 0.7 },
      fail: { tag: '공식 발표', title: '{stock} 탈모약, 가짜 약 바른 쪽이 더 났다', body: '{person} 상무의 머리는 가발이었다는 말까지 나온다.', after: [2, 6], unwind: true, impact: -0.4, shock: -1 },
    },
  },
  {
    id: 'stemcell-approval',

    name: '무릎 연골 주사',
    layer: 'company',
    cooldown: 150,
    group: 'clinical',
    weight: 0.5,
    pick: { sectors: ['bio'], tags: ['stemcell'] },
    impact: { target: 0.15 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock} 줄기세포 주사, "닳은 무릎 연골이 다시 자랐다"', body: '등산 동호회 단톡방에서 시작된 이야기다.', hype: 0.8, next: [{ to: 'ok', p: 0.4 }, { to: 'probe', p: 0.6 }] },
      ok: { tag: '공식 발표', title: '{stock}, 무릎 관절염 줄기세포 치료제 조건부 허가', body: '주사 한 번에 계단을 다시 오른다. 정형외과 예약이 밀린다.', after: [3, 8], unwind: true, impact: 1, shock: 0.6 },
      probe: { tag: '후속 보도', title: '{stock}, 임상 자료 조작 의혹… 당국 조사', body: '사진 두 장이 똑같은 무릎이었다는 지적이 나왔다.', after: [3, 8], unwind: true, impact: -0.6, shock: -1.1 },
    },
  },
  {
    id: 'gene-export',

    name: '유전자 편집 수출',
    layer: 'company',
    cooldown: 150,
    weight: 0.5,
    pick: { sectors: ['bio'], tags: ['gene'] },
    impact: { target: 0.12 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 큰나라 제약사와 유전자 편집 기술 수출 협상', body: '외신 단신 한 줄에 거래량이 스무 배로 뛰었다.', hype: 0.7, next: [{ to: 'deal', p: 0.45 }, { to: 'off', p: 0.55 }] },
      deal: { tag: '공식 발표', title: '{stock}, 유전자 편집 기술 3조 원 수출', body: '계약금만 2천억. 다만 나머지는 "성공하면 받는 돈"이다.', after: [2, 8], unwind: true, impact: 1, shock: 0.5 },
      off: { tag: '해명', title: '{stock}, 기술 수출 협상 결렬', body: '조건이 맞지 않았다고 한다. 외신 한 줄에 샀던 사람들이 외신 한 줄에 판다.', after: [2, 8], unwind: true, impact: -0.3, shock: -0.8 },
    },
  },
  {
    id: 'epidemic-order',

    name: '독감 긴급 계약',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['bio'], tags: ['vaccine', 'diagnostic'] },
    impact: { target: 0.1 },
    days: 4,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock}, 신종 독감 대비 정부 긴급 공급 계약', body: '전국 보건소에 들어간다. 직원들은 주말에도 출근한다.',
        impact: 1, shock: 0.8, next: [{ to: 'shrink', p: 0.4 }],
      },
      shrink: { tag: '후속 보도', title: '독감 잠잠해져… {stock} 납품 물량 절반으로', body: '좋은 소식인데 주가는 슬프다.', after: [5, 12], impact: -0.5, shock: -0.6 },
    },
  },
  {
    id: 'cdmo-order',

    name: '비만약 위탁 생산',
    layer: 'company',
    cooldown: 120,
    weight: 0.4,
    pick: { sectors: ['bio'], tags: ['cdmo'] },
    impact: { target: 0.06 },
    days: 4,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 큰나라 비만약 위탁 생산 2조 원 수주', body: '남의 약을 대신 만들어 주는 회사다. 남의 약이 잘 팔릴수록 웃는다.', impact: 1, shock: 0.5 },
    },
  },
  {
    id: 'generic-first',

    name: '복제약 1호',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['bio'], tags: ['generic', 'otc'] },
    impact: { target: 0.05 },
    days: 4,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 특허 끝난 혈압약 복제약 1호 출시', body: '같은 성분, 값은 절반. 약국 진열대 맨 앞자리를 차지했다.', impact: 1, shock: 0.5 },
    },
  },

  // 플랫폼
  {
    id: 'game-launch',

    name: '용사왕국 2',
    layer: 'company',
    cooldown: 120,
    weight: 0.6,
    pick: { sectors: ['platform'], tags: ['game'] },
    impact: { target: 0.12 },
    days: 4,
    start: 'preorder',
    stages: {
      preorder: { tag: '소문', title: '{stock} 신작 "용사왕국 2", 사전 예약 500만', body: '출시 전부터 난리다. 회사는 서버를 세 배로 늘렸다고 한다.', hype: 0.7, next: [{ to: 'hit', p: 0.45 }, { to: 'flop', p: 0.55 }] },
      hit: { tag: '공식 발표', title: '{stock} "용사왕국 2", 출시 첫날 매출 1위', body: '출근길 지하철 화면 절반이 같은 게임이다.', after: [2, 6], unwind: true, impact: 1, shock: 0.6 },
      flop: { tag: '후속 보도', title: '{stock} 신작, "과금 지옥" 혹평에 평점 1.2', body: '칼 한 자루가 30만 원이다. 리뷰창이 불탔다.', after: [2, 6], unwind: true, impact: -0.5, shock: -0.9 },
    },
  },
  {
    id: 'ott-original',

    name: '주식왕 드라마',
    layer: 'company',
    cooldown: 120,
    weight: 0.6,
    pick: { sectors: ['platform', 'ent'], tags: ['ott', 'drama'] },
    impact: { target: 0.09 },
    days: 4,
    start: 'release',
    stages: {
      release: { tag: '소문', title: '{stock} "재벌집 막내는 주식왕" 첫 화 반응 폭발', body: '첫 화가 공개되자마자 회사 탕비실마다 그 이야기다.', hype: 0.6, next: [{ to: 'hit', p: 0.5 }, { to: 'drop', p: 0.5 }] },
      hit: { tag: '공식 발표', title: '{stock} "주식왕", 190개국 시청 1위', body: '주인공의 대사 "물리면 버틴다"가 유행어가 됐다.', after: [3, 8], unwind: true, impact: 1, shock: 0.6 },
      drop: { tag: '후속 보도', title: '{stock} "주식왕", 3화부터 시청자 반 토막', body: '"주인공이 주식을 안 한다"는 혹평이 나왔다.', after: [3, 8], unwind: true, impact: -0.3, shock: -0.6 },
    },
  },
  {
    id: 'sns-challenge',

    name: '물렸다 챌린지',
    layer: 'company',
    cooldown: 100,
    weight: 0.5,
    pick: { sectors: ['platform'], tags: ['sns'] },
    impact: { target: 0.1 },
    days: 3,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock} "물렸다 챌린지" 유행, 하루 가입 천만', body: '파란 화면 앞에서 웃는 영상을 찍어 올리는 놀이다. 처음 올린 사람은 출근길의 직장인 {person} 씨.',
        impact: 1, shock: 1, next: [{ to: 'fade', p: 0.6 }],
      },
      fade: { tag: '후속 보도', title: '{stock} 챌린지 유행 2주 만에 시들', body: '새 유행은 경쟁 앱에서 시작됐다.', after: [5, 10], impact: -0.5, shock: -0.6 },
    },
  },
  {
    id: 'outage',

    name: '데이터센터 먹통',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['platform', 'finance'], tags: ['messenger', 'portal', 'netbank', 'cloud'] },
    impact: { target: -0.05 },
    days: 3,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock}, 데이터센터 화재로 하루 종일 먹통', body: '점심값도 못 보내고 단톡방도 멈췄다. 사과문 아래 댓글이 만 개.',
        impact: 1, shock: 1, next: [{ to: 'compensate', p: 0.5 }],
      },
      compensate: { tag: '후속 보도', title: '{stock} 전원 보상… 1인당 커피 쿠폰 한 장', body: '보상금 총액이 분기 이익의 4분의 1이다.', after: [2, 6], impact: 0.3, shock: 0.3 },
    },
  },
  {
    id: 'fee-hike',

    name: '수수료 인상',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['platform'], tags: ['delivery-app', 'secondhand'] },
    impact: { target: -0.05 },
    days: 4,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock}, 수수료 인상 강행… 사장님들 "탈퇴 운동"', body: '가게마다 "다른 앱으로 주문하세요" 쪽지가 붙었다.',
        impact: 1, shock: 0.8, next: [{ to: 'back', p: 0.5 }],
      },
      back: { tag: '해명', title: '{stock}, 수수료 인상 일주일 만에 철회', body: '이용자가 하루 만에 20% 빠졌다고 한다.', after: [3, 7], impact: -0.6, shock: -0.6 },
    },
  },
  {
    id: 'cloud-deal',

    name: '정부 클라우드',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['platform'], tags: ['cloud'] },
    impact: { target: 0.07 },
    days: 4,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 정부 전산망 클라우드 통째로 수주', body: '공무원 백만 명의 문서가 {stock} 서버로 옮겨 온다.', impact: 1, shock: 0.6 },
    },
  },
  {
    id: 'virtual-concert',

    name: '가상 아이돌',
    layer: 'company',
    cooldown: 120,
    weight: 0.4,
    pick: { sectors: ['platform', 'ent'], tags: ['metaverse'] },
    impact: { target: 0.12 },
    days: 3,
    start: 'teaser',
    stages: {
      teaser: { tag: '소문', title: '{stock}, 가상 아이돌 첫 단독 공연 예고', body: '티켓이 3분 만에 매진됐다는 말이 돈다.', hype: 0.8, next: [{ to: 'hit', p: 0.35 }, { to: 'flop', p: 0.65 }] },
      hit: { tag: '공식 발표', title: '{stock} 가상 공연, 동시 접속 100만… 서버는 버텼다', body: '응원봉 대신 키보드를 두드리는 공연이 성공했다.', after: [1, 4], unwind: true, impact: 1, shock: 0.6 },
      flop: { tag: '후속 보도', title: '{stock} 가상 공연, 동시 접속 37명', body: '매진은 회사가 표를 직원들에게 나눠 준 것이었다.', after: [1, 4], unwind: true, impact: -0.3, shock: -0.9 },
    },
  },
  {
    id: 'crypto-rally',

    name: '비트코인 1억 5천',
    layer: 'company',
    cooldown: 60,
    weight: 0.5,
    pick: { sectors: ['platform', 'finance'], tags: ['crypto'] },
    impact: { target: 0.12 },
    days: 3,
    start: 'announce',
    stages: {
      // 코인 따라 춤추는 종목. 회사 가치보다 분위기
      announce: {
        tag: '공식 발표', title: '비트코인 1억 5천만 원 돌파, {stock} 덩달아 들썩', body: '"코인 하는 친구가 차를 바꿨다"는 이야기가 또 돈다.',
        impact: 0.3, shock: 1.5, next: [{ to: 'crash', p: 0.5 }],
      },
      crash: { tag: '후속 보도', title: '비트코인 하루 새 20% 급락, {stock}도 미끄럼', body: '차를 바꾼 친구가 연락이 안 된다.', after: [2, 8], impact: -0.3, shock: -1.5 },
    },
  },
  {
    id: 'crypto-hack',

    name: '코인 지갑 해킹',
    layer: 'company',
    cooldown: 200,
    weight: 0.3,
    pick: { sectors: ['platform', 'finance'], tags: ['crypto'] },
    impact: { target: -0.15 },
    days: 4,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock} 지갑 해킹, 코인 300억 원어치 증발', body: '해커는 새벽 3시에 들어와 3분 만에 나갔다.', impact: 1, shock: 1.2 },
    },
  },

  // 엔터
  {
    id: 'idol-debut',

    name: '신인 걸그룹',
    layer: 'company',
    cooldown: 120,
    weight: 0.6,
    pick: { sectors: ['ent'], tags: ['idol'] },
    impact: { target: 0.08 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock} 신인 걸그룹, 데뷔 전 연습 영상 천만 뷰', body: '연습실 거울 앞에서 찍은 영상 하나가 해외에서 터졌다.', hype: 0.7, next: [{ to: 'hit', p: 0.45 }, { to: 'flop', p: 0.55 }] },
      hit: { tag: '공식 발표', title: '{stock} 신인, 데뷔 앨범 첫 주 50만 장… 음원 1위', body: '"괴물 신인"이라는 말이 붙었다. 소속사 주가도 같이 춤춘다.', after: [3, 10], unwind: true, impact: 1, shock: 0.6 },
      flop: { tag: '후속 보도', title: '{stock} 신인, 데뷔 성적 "아쉽다"', body: '음원 차트 100위 밖. 기대가 컸던 만큼 실망도 크다.', after: [3, 10], unwind: true, impact: -0.3, shock: -0.5 },
    },
  },
  {
    id: 'comeback',

    name: '간판 그룹 컴백',
    layer: 'company',
    cooldown: 90,
    weight: 0.6,
    pick: { sectors: ['ent'], tags: ['idol'] },
    impact: { target: 0.07 },
    days: 4,
    start: 'preorder',
    stages: {
      preorder: { tag: '소문', title: '{stock} 간판 그룹 컴백, 선주문 300만 장 신기록', body: '앨범 한 장에 포토카드 한 장. 팬들은 열 장씩 산다.', hype: 0.6, next: [{ to: 'hit', p: 0.6 }, { to: 'lip', p: 0.4 }] },
      hit: { tag: '공식 발표', title: '{stock} 간판 그룹, 큰나라 차트 1위', body: '큰나라 아침 방송에서 한국어 노래가 흘러나왔다.', after: [2, 7], unwind: true, impact: 1, shock: 0.5 },
      lip: { tag: '후속 보도', title: '{stock} 컴백 무대 립싱크 논란', body: '마이크를 떨어뜨렸는데 노래가 계속 나왔다.', after: [2, 7], unwind: true, impact: -0.3, shock: -0.7 },
    },
  },
  {
    id: 'idol-dating',

    name: '열애설',
    layer: 'company',
    cooldown: 60,
    weight: 0.7,
    pick: { sectors: ['ent'], tags: ['idol'] },
    impact: { target: -0.04 },
    days: 2,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock} 간판 그룹 멤버 열애설', body: '창가에서 찍힌 사진 한 장이 퍼지고 있다. 팬덤이 술렁인다.', shock: 0.6, next: [{ to: 'admit', p: 0.5 }, { to: 'deny', p: 0.5 }] },
      admit: { tag: '공식 발표', title: '{stock}, "좋은 감정으로 만나는 중"', body: '소속사가 인정했다. 팬 카페 탈퇴 버튼과 앨범 환불 버튼이 같이 눌린다.', after: [0, 2], impact: 1, shock: 0.6 },
      deny: { tag: '해명', title: '{stock}, "친한 동료일 뿐"', body: '"친한 동료"가 같은 창가에 서 있었을 뿐이라고 한다. 주가는 금방 제자리.', after: [0, 2], shock: -0.4 },
    },
  },
  {
    id: 'contract-renewal',

    name: '재계약 불투명',
    layer: 'company',
    cooldown: 200,
    weight: 0.4,
    pick: { sectors: ['ent'], tags: ['idol'] },
    impact: { target: -0.08 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock} 간판 그룹, 재계약 불투명', body: '멤버들이 SNS에서 소속사를 언팔로우했다는 말이 돈다.', shock: 0.7, next: [{ to: 'renew', p: 0.5 }, { to: 'leave', p: 0.5 }] },
      renew: { tag: '공식 발표', title: '{stock}, 간판 그룹 전원 재계약', body: '"우리는 가족입니다." 팬들도 주주들도 한숨 돌렸다.', after: [2, 8], impact: -0.3, shock: -1 },
      leave: { tag: '공식 발표', title: '{stock} 간판 그룹, 소속사 떠난다', body: '매출의 절반이 문을 열고 나갔다.', after: [2, 8], impact: 1, shock: 1 },
    },
  },
  {
    id: 'world-tour',

    name: '월드투어 매진',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['ent'], tags: ['concert'] },
    impact: { target: 0.06 },
    days: 4,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 월드투어 40회 전석 매진', body: '큰나라 경기장 표가 웃돈 열 배에 거래된다.', impact: 1, shock: 0.6 },
    },
  },
  {
    id: 'movie-hit',

    name: '물린 자들',
    layer: 'company',
    cooldown: 100,
    weight: 0.5,
    pick: { sectors: ['ent'], tags: ['movie'] },
    impact: { target: 0.09 },
    days: 4,
    start: 'open',
    stages: {
      open: { tag: '소문', title: '{stock} "물린 자들" 시사회, 평론가 "인생 영화"', body: '평론가들이 별 다섯 개를 줬다. 개봉은 다음 주.', hype: 0.6, next: [{ to: 'hit', p: 0.45 }, { to: 'flop', p: 0.55 }] },
      hit: { tag: '공식 발표', title: '{stock} "물린 자들", 개봉 12일 만에 천만 관객', body: '주연 배우 {person}의 마지막 장면에서 극장마다 훌쩍이는 소리가 났다.', after: [5, 12], unwind: true, impact: 1, shock: 0.6 },
      flop: { tag: '후속 보도', title: '{stock} 여름 대작, 손익분기점 못 넘어', body: '같은 주에 개봉한 해외 영웅 영화에 밀렸다.', after: [5, 12], unwind: true, impact: -0.4, shock: -0.7 },
    },
  },
  {
    id: 'webtoon-drama',

    name: '웹툰 드라마화',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['ent'], tags: ['webtoon'] },
    impact: { target: 0.07 },
    days: 4,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock} 인기 웹툰, 큰나라 OTT 드라마로 만든다', body: '판권료만 300억 원. 원작자 {person} 작가는 퇴근길 지하철에서 소식을 들었다고 한다.', impact: 1, shock: 0.6 },
    },
  },
  {
    id: 'audition-rigging',

    name: '투표 조작 의혹',
    layer: 'company',
    cooldown: 200,
    weight: 0.3,
    pick: { sectors: ['ent'], tags: ['audition'] },
    impact: { target: -0.12 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock} 오디션 프로, 문자 투표 조작 의혹', body: '득표수가 모두 7의 배수였다는 분석 글이 돈다.', shock: 0.5, next: [{ to: 'rigged', p: 0.5 }, { to: 'cleared', p: 0.5 }] },
      rigged: { tag: '공식 발표', title: '{stock} PD, 투표 조작 시인', body: '방송사가 다음 시즌을 취소했다. 7의 배수를 찾아낸 시청자는 수학과에 특채됐다는 농담이 돈다.', after: [3, 10], impact: 1, shock: 1 },
      cleared: { tag: '해명', title: '{stock}, "7의 배수는 우연"… 경찰도 무혐의', body: '수학과 교수들이 확률을 계산해 줬다.', after: [3, 10], shock: -0.5 },
    },
  },
  {
    id: 'ad-award',

    name: '라면 광고 대상',
    layer: 'company',
    cooldown: 200,
    weight: 0.3,
    pick: { sectors: ['ent'], tags: ['ad'] },
    impact: { target: 0.04 },
    days: 3,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 세계 광고제 대상… 라면 광고 하나로', body: '"한 입만"이라는 대사가 12개 나라 말로 번역됐다.', impact: 1, shock: 0.6 },
    },
  },

  // 항공·여행
  {
    id: 'new-route',

    name: '몰디브 직항',
    layer: 'company',
    cooldown: 100,
    weight: 0.5,
    pick: { sectors: ['travel'], tags: ['airline'] },
    impact: { target: 0.05 },
    days: 3,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 몰디브 직항 노선 따내', body: '첫 비행기 표가 10분 만에 다 팔렸다. 사무실 달력에 휴가 계획이 늘어난다.', impact: 1, shock: 0.6 },
    },
  },
  {
    id: 'airline-merger',

    name: '항공사 합병설',
    layer: 'company',
    cooldown: 250,
    weight: 0.3,
    pick: { sectors: ['travel'], tags: ['airline'] },
    impact: { target: 0.1 },
    days: 5,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 경쟁 항공사와 합병설', body: '두 회사 사장이 같은 골프장에서 목격됐다.', hype: 0.7, next: [{ to: 'ok', p: 0.4 }, { to: 'block', p: 0.6 }] },
      ok: { tag: '공식 발표', title: '{stock} 합병 승인… 국내 최대 항공사 탄생', body: '비행기 200대, 마일리지는 어떻게 되냐는 문의가 폭주한다.', after: [5, 15], unwind: true, impact: 1, shock: 0.5 },
      block: { tag: '공식 발표', title: '공정위, {stock} 합병 불허', body: '"항공권 값이 오를 수 있다"는 이유다. 골프장 목격담은 그냥 골프였다.', after: [5, 15], unwind: true, shock: -0.6 },
    },
  },
  {
    id: 'group-tour',

    name: '단체 관광 재개',
    layer: 'company',
    cooldown: 150,
    weight: 0.5,
    pick: { sectors: ['travel'], tags: ['tour', 'dutyfree', 'casino'] },
    impact: { target: 0.08 },
    days: 5,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '먼나라 단체 관광 7년 만에 풀린다?… {stock} 들썩', body: '먼나라 여행사 홈페이지에 "한국" 상품이 올라왔다가 내려갔다.', hype: 0.8, next: [{ to: 'yes', p: 0.5 }, { to: 'no', p: 0.5 }] },
      yes: { tag: '공식 발표', title: '먼나라 단체 관광 재개… {stock} 첫 배에 3천 명', body: '관광버스 50대가 항구에 줄을 섰다.', after: [3, 10], unwind: true, impact: 1, shock: 0.6 },
      no: { tag: '해명', title: '먼나라 "단체 관광 재개 계획 없다"', body: '홈페이지 상품은 직원의 실수였다고 한다.', after: [2, 6], unwind: true, shock: -0.7 },
    },
  },
  {
    id: 'air-taxi-flight',

    name: '하늘 택시',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['travel'], tags: ['air-taxi'] },
    impact: { target: 0.15 },
    days: 3,
    start: 'set',
    stages: {
      set: { tag: '소문', title: '{stock} 하늘 택시, 한강 위 첫 유인 비행 예고', body: '여의도에서 잠실까지 8분. 조종석에는 시험 비행 조종사 {person} 기장이 앉는다.', hype: 0.8, next: [{ to: 'ok', p: 0.6 }, { to: 'bad', p: 0.4 }] },
      ok: { tag: '공식 발표', title: '{stock} 하늘 택시, 첫 유인 비행 성공', body: '내린 {person} 기장의 첫마디는 "출퇴근이 바뀝니다"였다.', after: [1, 3], unwind: true, impact: 1, shock: 0.6 },
      bad: { tag: '공식 발표', title: '{stock} 하늘 택시, 이륙 3분 만에 비상 착륙', body: '조종사는 무사하다. 시험 일정은 무기한 연기.', after: [1, 3], unwind: true, impact: -0.5, shock: -1 },
    },
  },
  {
    id: 'cruise-reopen',

    name: '크루즈 재개',
    layer: 'company',
    cooldown: 150,
    weight: 0.3,
    pick: { sectors: ['travel'], tags: ['cruise'] },
    impact: { target: 0.08 },
    days: 4,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 부산–먼나라 크루즈 노선 다시 연다', body: '배 안에 수영장과 카지노가 있다. 첫 출항 표는 이미 매진.', impact: 1, shock: 0.8 },
    },
  },

  // 2차전지·자동차
  {
    id: 'ev-preorder',

    name: '전기차 번개',
    layer: 'company',
    cooldown: 120,
    weight: 0.6,
    pick: { sectors: ['battery'], tags: ['car'] },
    impact: { target: 0.07 },
    days: 4,
    start: 'reveal',
    stages: {
      reveal: { tag: '소문', title: '{stock} 새 전기차 "번개", 출시 전 사진 유출', body: '얼굴이 너무 잘생겼다는 반응이다. 값은 아직 비밀.', hype: 0.6, next: [{ to: 'hit', p: 0.55 }, { to: 'pricey', p: 0.45 }] },
      hit: { tag: '공식 발표', title: '{stock} "번개", 사전 계약 하루 4만 대', body: '지금 계약하면 1년 뒤에 받는다.', after: [2, 6], unwind: true, impact: 1, shock: 0.5 },
      pricey: { tag: '후속 보도', title: '{stock} "번개" 값 공개… "이 돈이면 집을"', body: '보조금을 받아도 8천만 원이다.', after: [2, 6], unwind: true, impact: -0.3, shock: -0.7 },
    },
  },
  {
    id: 'battery-supply',

    name: '배터리 공급',
    layer: 'company',
    cooldown: 150,
    weight: 0.6,
    pick: { sectors: ['battery'], tags: ['battery'] },
    impact: { target: 0.1 },
    days: 5,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 큰나라 완성차와 배터리 대형 공급 협상', body: '큰나라 공장 부지에 {stock} 깃발이 꽂혔다는 사진이 돈다.', hype: 0.7, next: [{ to: 'signed', p: 0.55 }, { to: 'lost', p: 0.45 }] },
      signed: { tag: '공식 발표', title: '{stock}, 큰나라 완성차에 배터리 30조 원 공급', body: '10년짜리 계약이다. 다만 깃발 사진 보고 미리 산 사람들이 오늘 판다.', after: [3, 10], unwind: true, impact: 1, shock: 0.5 },
      lost: { tag: '공식 발표', title: '{stock} 배터리 공급, 경쟁사가 더 싸게 써내 불발', body: '값싼 배터리를 앞세운 먼나라 회사가 가져갔다.', after: [3, 10], unwind: true, impact: -0.4, shock: -0.8 },
    },
  },
  {
    id: 'battery-fire',

    name: '지하 주차장 화재',
    layer: 'company',
    cooldown: 200,
    weight: 0.4,
    pick: { sectors: ['battery'], tags: ['battery', 'car'] },
    impact: { target: -0.08 },
    days: 5,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock} 부품 들어간 전기차, 지하 주차장 화재', body: '불이 일곱 시간 동안 꺼지지 않았다. 아파트마다 "전기차 지하 주차 금지" 쪽지가 붙는다.',
        impact: 1, shock: 1.1, next: [{ to: 'recall', p: 0.5 }, { to: 'cleared', p: 0.3 }],
      },
      recall: { tag: '후속 보도', title: '{stock}, 전기차 10만 대 리콜 비용 떠안아', body: '"불편을 드려 죄송합니다." 사과문은 짧고 비용은 길다.', after: [3, 10], impact: 0.6, shock: 0.6 },
      cleared: { tag: '해명', title: '화재 원인은 충전기 문제… {stock} "우리 탓 아니다"', body: '조사 결과가 나오자 주가가 한숨을 돌렸다.', after: [3, 10], impact: -0.6, shock: -0.7 },
    },
  },
  {
    id: 'solid-state-demo',

    name: '꿈의 배터리',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['battery'], tags: ['solid-state'] },
    impact: { target: 0.18 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, "꿈의 배터리" 시제품 완성설', body: '연구소 불이 사흘째 꺼지지 않는다는 목격담이 돈다.', hype: 0.9, shock: 0.3, next: [{ to: 'ok', p: 0.3 }, { to: 'smoke', p: 0.7 }] },
      ok: { tag: '공식 발표', title: '{stock}, 10분 충전에 800km 전고체 배터리 시연', body: '불에 넣어도 안 터졌다. 완성차 회사들이 연구소로 몰려간다.', after: [2, 6], unwind: true, impact: 1, shock: 0.6 },
      smoke: { tag: '후속 보도', title: '{stock} 전고체 시제품, 시연 중 연기', body: '{person} 연구소장은 "연기가 아니라 수증기"라고 했다.', after: [2, 6], unwind: true, impact: -0.3, shock: -1 },
    },
  },
  {
    id: 'robotaxi',

    name: '무인 택시',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['battery'], tags: ['autonomous'] },
    impact: { target: 0.12 },
    days: 4,
    start: 'permit',
    stages: {
      permit: {
        tag: '공식 발표', title: '{stock} 무인 택시, 서울 도심 시범 운행 허가', body: '첫 손님은 회사원 {person} 씨. "기사님이 말을 안 걸어서 좋다"고 했다.',
        impact: 1, shock: 0.8, next: [{ to: 'crash', p: 0.35 }],
      },
      crash: { tag: '후속 보도', title: '{stock} 무인 택시, 운행 첫 주에 화단 돌진', body: '다친 사람은 없다. 화단의 국화가 다쳤다.', after: [2, 6], impact: -0.7, shock: -1 },
    },
  },
  {
    id: 'lithium-stake',

    name: '리튬 광산',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['battery'], tags: ['lithium'] },
    impact: { target: 0.12 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}, 남미 소금 호수 리튬 광산 지분 인수설', body: '현지 신문에 {stock} 사람들이 호숫가에서 찍힌 사진이 실렸다.', hype: 0.9, next: [{ to: 'deal', p: 0.35 }, { to: 'trip', p: 0.65 }] },
      deal: { tag: '공식 발표', title: '{stock}, 남미 리튬 광산 지분 20% 확보', body: '10년 동안 쓸 리튬을 미리 사 뒀다.', after: [2, 8], unwind: true, impact: 1, shock: 0.5 },
      trip: { tag: '해명', title: '{stock}, "직원 단체 여행이었다"', body: '호숫가 사진은 회사 워크숍이었다.', after: [1, 4], unwind: true, shock: -0.7 },
    },
  },
  {
    id: 'charger-mandate',

    name: '충전기 의무화',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['battery'], tags: ['charger'] },
    impact: { target: 0.1 },
    days: 4,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '정부, 모든 아파트에 전기차 충전기 의무화 검토', body: '{stock} 공장에 야간 조가 생겼다는 말이 돈다.', hype: 0.8, next: [{ to: 'yes', p: 0.5 }, { to: 'later', p: 0.5 }] },
      yes: { tag: '공식 발표', title: '아파트 충전기 의무화 확정, {stock} 최대 수혜', body: '전국 아파트 2만 단지가 충전기를 달아야 한다.', after: [3, 10], unwind: true, impact: 1, shock: 0.5 },
      later: { tag: '공식 발표', title: '충전기 의무화 3년 뒤로 미뤄져', body: '"주민 부담이 크다"는 반대가 이겼다. 야간 조는 다시 낮에 출근한다.', after: [3, 10], unwind: true, shock: -0.6 },
    },
  },

  // 금융
  {
    id: 'mis-selling',

    name: '원금 보장 상품',
    layer: 'company',
    cooldown: 200,
    weight: 0.4,
    pick: { sectors: ['finance'], tags: ['bank', 'insurance', 'securities'] },
    impact: { target: -0.06 },
    days: 4,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock}, "원금 보장"이라던 해외 지수 상품 손실 1조', body: '"은행이 안전하다고 했다"는 고객들이 본사 앞에 모였다.',
        impact: 1, shock: 0.8, next: [{ to: 'pay', p: 0.6 }],
      },
      pay: { tag: '후속 보도', title: '{stock}, 손실의 절반 배상 명령', body: '배상금이 1년 치 배당과 맞먹는다.', after: [5, 15], impact: 0.5, shock: 0.5 },
    },
  },
  {
    id: 'netbank-users',

    name: '가입자 2천만',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['finance'], tags: ['netbank'] },
    impact: { target: 0.08 },
    days: 4,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock}, 가입자 2천만 돌파… "은행 창구 갈 일 없다"', body: '20대의 열 명 중 아홉이 쓴다. 지점 하나 없이 은행 순위가 뒤집혔다.', impact: 1, shock: 0.6 },
    },
  },
  {
    id: 'data-leak',

    name: '고객 정보 유출',
    layer: 'company',
    cooldown: 200,
    weight: 0.4,
    pick: { sectors: ['finance', 'platform', 'consumer'], tags: ['card', 'messenger', 'portal', 'retail'] },
    impact: { target: -0.06 },
    days: 4,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock}, 고객 정보 1,200만 건 유출', body: '내 전화번호도 들어 있을지 모른다. 스팸 문자가 늘어난 이유가 있었다.',
        impact: 1, shock: 1, next: [{ to: 'fine', p: 0.5 }],
      },
      fine: { tag: '후속 보도', title: '{stock}, 역대 최대 과징금 1,500억 원', body: '벌금 액수에 0이 몇 개인지 세다가 포기했다.', after: [5, 15], impact: 0.5, shock: 0.5 },
    },
  },
  {
    id: 'vc-ipo',

    name: '투자사 상장',
    layer: 'company',
    cooldown: 120,
    weight: 0.4,
    pick: { sectors: ['finance'], tags: ['vc'] },
    impact: { target: 0.15 },
    days: 3,
    start: 'rumor',
    stages: {
      rumor: { tag: '소문', title: '{stock}가 투자한 AI 회사, 큰나라 증시 상장 추진', body: '큰나라 증권 당국에 서류가 들어갔다는 외신이 떴다. 투자금이 100배가 된다는 계산이 돈다.', hype: 0.9, next: [{ to: 'ipo', p: 0.4 }, { to: 'delay', p: 0.6 }] },
      ipo: { tag: '공식 발표', title: '{stock} 투자사, 큰나라 상장 첫날 두 배', body: '10억 원 넣은 지분이 1,200억 원이 됐다.', after: [3, 10], unwind: true, impact: 1, shock: 0.5 },
      delay: { tag: '해명', title: '{stock} 투자사, 상장 무기한 연기', body: '"시장 상황이 좋지 않다"고 한다. 100배 계산기는 서랍에 들어갔다.', after: [3, 10], unwind: true, shock: -0.7 },
    },
  },

  // 식품·유통
  {
    id: 'ramen-viral',

    name: '불지옥면',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['consumer'], tags: ['ramen'] },
    impact: { target: 0.07 },
    days: 4,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock} "불지옥면", 해외 먹방 타고 품절', body: '매운맛에 우는 영상이 1억 뷰. 큰나라 마트 진열대가 비었다.',
        impact: 1, shock: 1, next: [{ to: 'factory', p: 0.4 }],
      },
      factory: { tag: '후속 보도', title: '{stock}, "불지옥면" 해외 공장 짓는다', body: '하루 300만 봉지를 만든다. 공장이 다 지어질 때까지 유행이 남아 있을지는 모른다.', after: [5, 15], impact: 0.5, shock: 0.3 },
    },
  },
  {
    id: 'chicken-overseas',

    name: '줄 8시간 치킨',
    layer: 'company',
    cooldown: 120,
    weight: 0.4,
    pick: { sectors: ['consumer'], tags: ['chicken'] },
    impact: { target: 0.08 },
    days: 4,
    start: 'open',
    stages: {
      open: { tag: '공식 발표', title: '{stock} 큰나라 1호점, 개업 첫날 줄 8시간', body: '양념 반 후라이드 반을 처음 먹어 본 큰나라 사람들이 울었다.', impact: 1, shock: 0.8, next: [{ to: 'more', p: 0.4 }] },
      more: { tag: '후속 보도', title: '{stock}, 큰나라에 매장 100곳 더 연다', body: '닭이 모자랄까 걱정이다.', after: [5, 15], impact: 0.5, shock: 0.3 },
    },
  },
  {
    id: 'snack-craze',

    name: '구름바 대란',
    layer: 'company',
    cooldown: 120,
    weight: 0.5,
    pick: { sectors: ['consumer'], tags: ['snack', 'food'] },
    impact: { target: 0.06 },
    days: 3,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock} 새 과자 "구름바", 편의점마다 품절 대란', body: '중고 앱에서 정가의 세 배에 거래된다.',
        impact: 1, shock: 1, next: [{ to: 'fade', p: 0.5 }],
      },
      fade: { tag: '후속 보도', title: '"구름바" 열풍 한 달 만에 식어', body: '공장을 늘렸더니 유행이 끝났다.', after: [10, 20], impact: -0.6, shock: -0.6 },
    },
  },
  {
    id: 'makgeolli-boom',

    name: '막리 열풍',
    layer: 'company',
    cooldown: 120,
    weight: 0.4,
    pick: { sectors: ['consumer'], tags: ['liquor'] },
    impact: { target: 0.1 },
    days: 3,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock} 막걸리, 큰나라 젊은이들 "막리" 열풍', body: '뉴욕 술집에서 막걸리를 와인 잔에 따라 마신다.', impact: 1, shock: 1 },
    },
  },
  {
    id: 'kbeauty-star',

    name: '팝스타 화장대',
    layer: 'company',
    cooldown: 120,
    weight: 0.4,
    pick: { sectors: ['consumer'], tags: ['cosmetic'] },
    impact: { target: 0.1 },
    days: 3,
    start: 'spotted',
    stages: {
      spotted: { tag: '소문', title: '큰나라 팝스타 화장대에 {stock} 쿠션 포착', body: '라이브 방송 뒤쪽에 분홍 뚜껑이 보였다.', hype: 0.8, shock: 0.4, next: [{ to: 'yes', p: 0.4 }, { to: 'no', p: 0.6 }] },
      yes: { tag: '공식 발표', title: '{stock} 쿠션, 큰나라 온라인몰 판매 1위', body: '팝스타가 "매일 쓴다"고 직접 말했다.', after: [1, 4], unwind: true, impact: 1, shock: 0.5 },
      no: { tag: '해명', title: '팝스타 쿠션, {stock} 아닌 다른 회사 것', body: '뚜껑 색만 같았다.', after: [1, 4], unwind: true, shock: -0.6 },
    },
  },
  {
    id: 'contamination',

    name: '만두 이물질',
    layer: 'company',
    cooldown: 150,
    weight: 0.4,
    pick: { sectors: ['consumer'], tags: ['ramen', 'food', 'snack', 'chicken'] },
    impact: { target: -0.06 },
    days: 3,
    start: 'announce',
    stages: {
      announce: {
        tag: '공식 발표', title: '{stock} 냉동만두에서 이물질 발견', body: '만두 속에서 나온 것의 사진이 하루 종일 돈다. 오늘 점심 메뉴가 바뀐다.',
        impact: 1, shock: 1.1, next: [{ to: 'clear', p: 0.4 }],
      },
      clear: { tag: '해명', title: '{stock}, "제조 과정 문제 아니다" 조사 결과', body: '공장에서 들어간 것은 아니라고 한다. 그래도 한동안은 다른 걸 사 먹을 것 같다.', after: [3, 8], impact: -0.6, shock: -0.6 },
    },
  },
  {
    id: 'retail-hit',

    name: '반값 도시락',
    layer: 'company',
    cooldown: 120,
    weight: 0.4,
    pick: { sectors: ['consumer'], tags: ['retail'] },
    impact: { target: 0.05 },
    days: 3,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock} 3,900원 반값 도시락, 한 달 500만 개 팔려', body: '점심값을 아끼려는 직장인들이 문 열기 전부터 기다린다.', impact: 1, shock: 0.6 },
    },
  },
  {
    id: 'health-food-fine',

    name: '키 크는 음료',
    layer: 'company',
    cooldown: 150,
    weight: 0.3,
    pick: { sectors: ['consumer'], tags: ['health-food'] },
    impact: { target: -0.1 },
    days: 3,
    start: 'announce',
    stages: {
      announce: { tag: '공식 발표', title: '{stock} 홈쇼핑, "마시면 키 큰다" 과장 광고 제재', body: '광고 모델의 키가 원래 컸던 것으로 밝혀졌다.', impact: 1, shock: 1 },
    },
  },
];
