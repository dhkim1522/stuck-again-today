// life-v3 시장의 소문 규칙. 기존 사건의 이름표와 단계는 그대로 두고, 소문에서 갈라지는 새 결말을 덧붙인다.
// 수치만 바꾸면 v3 시세가 바뀐다. 이미 시작한 v3 판이 있으면 새 버전(life-v4)을 만든다.
// 후보 A~F의 측정값과 고른 이유는 handoff/features/market-v3.md에 있다.
// 글은 copy.ts(기본 글)와 eras.ts(나이별 글·덧붙이는 글)에 있다. 글만 고치면 시세와 기사 순서는 그대로다.
import { EVENTS, PUMP_EVENT, type EventStage, type EventTemplate } from '../events.ts';
import { Rng } from '../../engine/rng.ts';
import { LIFE_V3_CLUES, LIFE_V3_COPY, type StageCopy } from './copy.ts';
import { LIFE_V3_ERA_CLUES, LIFE_V3_ERA_COPY, LIFE_V3_MORE_COPY, type ClueSet, type EraAge, type EraCopy } from './eras.ts';

export interface LifeV3Rules {
  /** 기업 호재 소문에서 새 결말로 가는 몫. 나머지는 원래 결말의 비율을 따른다 */
  share: { cut: number; doubt: number; snap: number; big: number };
  /** 바로 들통나는 헛소문: 소문 뒤 몇 분, 충격 */
  cut: { delay: [number, number]; shock: number };
  /** 바로 나오는 의심과 며칠 뒤 반전 */
  doubt: { delay: [number, number]; shock: number; late: number; lateAfter: [number, number]; lateImpact: number; lateShock: number };
  /** 같은 날 공시 */
  snap: { delay: [number, number]; impact: number; shock: number };
  /** 소문보다 큰 발표 뒤 며칠 이어지는 상승 */
  big: { after: [number, number]; impact: number; shock: number; hype: [number, number]; runShock: number; topShock: number };
  /** 큰 발표 다음 거래일에 "재료가 다 나왔다"며 내리는 몫. 없으면 늘 이어 오른다 */
  fade?: { p: number; impact: number; shock: number };
  /** 이어 오르던 다음 날(또는 그다음 날) 하루 만에 꺾이는 몫 */
  break?: { p: number; impact: number; shock: number };
  /** 악재 소문: 사건 하나의 뽑힘 무게와 결말 몫 */
  bad: { weight: number; cut: number; clear: number; cutDelay: [number, number]; cutShock: number; clearShock: number };
  /** 단서 글: 소문 기사 중 단서가 든 몫, 단서가 실제 결말 쪽일 확률 */
  clues: { show: number; rate: number };
}

export const LIFE_V3_CANDIDATES: Record<string, LifeV3Rules> = {
  // A. 반전을 조금만 더한다.
  mild: {
    share: { cut: 0.18, doubt: 0.1, snap: 0.05, big: 0.07 },
    cut: { delay: [40, 300], shock: -2 },
    doubt: { delay: [40, 240], shock: -1.4, late: 0.65, lateAfter: [1, 4], lateImpact: 1, lateShock: 0.8 },
    snap: { delay: [40, 240], impact: 1, shock: 0.8 },
    big: { after: [1, 3], impact: 1.5, shock: 1.2, hype: [2, 3], runShock: 0.4, topShock: -0.8 },
    bad: { weight: 0.3, cut: 0.4, clear: 0.25, cutDelay: [40, 300], cutShock: -2, clearShock: -1.2 },
    clues: { show: 0.45, rate: 0.6 },
  },
  // B. 오후 폭로를 자주 낸다.
  exposed: {
    share: { cut: 0.32, doubt: 0.12, snap: 0.05, big: 0.08 },
    cut: { delay: [30, 300], shock: -2.6 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.65, lateAfter: [1, 4], lateImpact: 1, lateShock: 0.8 },
    snap: { delay: [30, 240], impact: 1, shock: 0.8 },
    big: { after: [1, 3], impact: 1.5, shock: 1.2, hype: [2, 3], runShock: 0.4, topShock: -0.8 },
    bad: { weight: 0.45, cut: 0.4, clear: 0.25, cutDelay: [30, 300], cutShock: -2.4, clearShock: -1.2 },
    clues: { show: 0.45, rate: 0.6 },
  },
  // C. 폭로와 큰 판을 함께 키운다.
  jackpot: {
    share: { cut: 0.28, doubt: 0.14, snap: 0.06, big: 0.13 },
    cut: { delay: [30, 300], shock: -2.6 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.7, lateAfter: [1, 4], lateImpact: 1.2, lateShock: 1 },
    snap: { delay: [30, 240], impact: 1.2, shock: 1 },
    big: { after: [1, 3], impact: 2, shock: 1.6, hype: [3, 4.5], runShock: 0.6, topShock: -1 },
    bad: { weight: 0.45, cut: 0.4, clear: 0.25, cutDelay: [30, 300], cutShock: -2.6, clearShock: -1.4 },
    clues: { show: 0.45, rate: 0.6 },
  },
  // D. 같은 날 공시로 크게 뛰는 소문을 늘리고 폭로는 조금 줄인다.
  surge: {
    share: { cut: 0.24, doubt: 0.12, snap: 0.14, big: 0.12 },
    cut: { delay: [30, 300], shock: -2.2 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.7, lateAfter: [1, 4], lateImpact: 1.2, lateShock: 1 },
    snap: { delay: [30, 240], impact: 1.5, shock: 1.8 },
    big: { after: [1, 3], impact: 2, shock: 1.6, hype: [3, 4.5], runShock: 0.6, topShock: -1 },
    bad: { weight: 0.45, cut: 0.4, clear: 0.25, cutDelay: [30, 300], cutShock: -2.6, clearShock: -1.4 },
    clues: { show: 0.45, rate: 0.6 },
  },
  // E. D보다 폭로와 같은 날 공시를 함께 늘린다. 그날 끝나는 소문이 더 많다.
  swing: {
    share: { cut: 0.28, doubt: 0.12, snap: 0.17, big: 0.12 },
    cut: { delay: [30, 300], shock: -2.6 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.7, lateAfter: [1, 4], lateImpact: 1.2, lateShock: 1 },
    snap: { delay: [30, 240], impact: 1.5, shock: 2.2 },
    big: { after: [1, 3], impact: 2, shock: 1.6, hype: [3, 4.5], runShock: 0.6, topShock: -1 },
    bad: { weight: 0.45, cut: 0.4, clear: 0.25, cutDelay: [30, 300], cutShock: -2.6, clearShock: -1.4 },
    clues: { show: 0.45, rate: 0.6 },
  },
  // F. 해마다 둘 중 하나. 소문이 잘 맞는 해(D보다 같은 날 공시가 많다)와 헛소문이 들통나는 해(B보다 폭로가 많다).
  hot: {
    share: { cut: 0.2, doubt: 0.1, snap: 0.2, big: 0.14 },
    cut: { delay: [30, 300], shock: -2.2 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.7, lateAfter: [1, 4], lateImpact: 1.2, lateShock: 1 },
    snap: { delay: [30, 240], impact: 1.5, shock: 2.2 },
    big: { after: [1, 3], impact: 2, shock: 1.6, hype: [1.5, 11], runShock: 0.6, topShock: -1 },
    fade: { p: 0.32, impact: -1, shock: -2.4 },
    break: { p: 0.55, impact: -1, shock: -3.5 },
    bad: { weight: 0.3, cut: 0.45, clear: 0.25, cutDelay: [30, 300], cutShock: -2.6, clearShock: -1.4 },
    clues: { show: 0.45, rate: 0.6 },
  },
  cold: {
    share: { cut: 0.38, doubt: 0.12, snap: 0.05, big: 0.08 },
    cut: { delay: [30, 300], shock: -2.6 },
    doubt: { delay: [30, 240], shock: -1.6, late: 0.65, lateAfter: [1, 4], lateImpact: 1, lateShock: 0.8 },
    snap: { delay: [30, 240], impact: 1, shock: 0.8 },
    big: { after: [1, 3], impact: 1.5, shock: 1.2, hype: [1.5, 6.5], runShock: 0.4, topShock: -0.8 },
    fade: { p: 0.25, impact: -0.75, shock: -2 },
    break: { p: 0.5, impact: -0.75, shock: -3 },
    bad: { weight: 0.5, cut: 0.35, clear: 0.25, cutDelay: [30, 300], cutShock: -2.4, clearShock: -1.2 },
    clues: { show: 0.45, rate: 0.6 },
  },
};

/**
 * v3 시장은 장(한 해)마다 소문 규칙 하나를 시드로 고른다. 소문 매매가 통하는 해와 당하는 해가 섞여서,
 * 같은 매매를 해도 해마다 결과가 크게 갈린다. 기사 하나하나의 폭은 기존 상한(shockCap)을 그대로 쓴다.
 */
export interface LifeV3Year { id: string; rules: LifeV3Rules; weight: number }
export const LIFE_V3_YEARS: readonly LifeV3Year[] = [
  { id: 'hot', rules: LIFE_V3_CANDIDATES.hot!, weight: 0.45 },
  { id: 'cold', rules: LIFE_V3_CANDIDATES.cold!, weight: 0.55 },
];

const SKIP = new Set(['delisting', PUMP_EVENT.id]);
/** 회사가 날짜를 미리 알린 일정(발사·시연·개봉·출시·컴백 등)과 이미 일어난 일의 보도. 헛소문이 아니라서 해명·의심·바로 확인 결말이 붙으면 모순이므로 원래 성공·실패 결말을 쓴다 */
export const LIFE_V3_SCHEDULED = new Set([
  'space-launch', 'missile-test', 'quantum-demo', 'air-taxi-flight', 'virtual-concert', 'oil-discovery', 'movie-hit', 'game-launch', 'comeback',
  // 이미 일어난 일을 알리는 기사로 시작하는 사건(첫 화 공개 반응, 데뷔 전 영상 조회수). 회사가 부인할 소문이 없다
  'ott-original', 'idol-debut',
]);

/** 새 결말을 붙일 기업 호재 소문 */
export function rewritesRumor(tpl: EventTemplate): boolean {
  const start = tpl.stages[tpl.start];
  return tpl.layer === 'company' && tpl.group !== 'saga' && !SKIP.has(tpl.id) && !LIFE_V3_SCHEDULED.has(tpl.id) && (tpl.impact.target ?? 0) > 0 &&
    start?.tag === '소문' && !!start.hype && !!start.next?.length;
}

function outcomeSign(stage: EventStage): number {
  return Math.sign(stage.impact ?? stage.shock ?? 0);
}

/** 꺾인 종목이 새 기업 이야기를 받지 않는 거래일 수(그 기사를 낸 날부터).
 *  꺾인 뒤 종가 -15% 이하가 이어지는 날: v3-top 사흘, v3-break·v3-fade 하루 (handoff/features/market-v3.md 「꺾인 종목 쉬기」) */
export const LIFE_V3_REST = { 'v3-top': 4, 'v3-break': 2, 'v3-fade': 2 } as const;
/** 원래 사건 중 며칠 하한가가 이어지는 단계. 같은 방식으로 v3에서만 쉬게 한다(events.ts는 그대로).
 *  기사를 낸 날부터 -15% 이하가 끝나는 날까지: 대박 연재 붕괴 최대 8일, 반쪽 최대 5일, 대주주 매각은 대개 이튿날 하루 */
export const LIFE_V3_REST_STAGES: Readonly<Record<string, number>> = {
  'saga-cure:bust': 8, 'saga-stone:bust': 8, 'saga-cure:half': 5, 'saga-stone:half': 5, 'block-sale:announce': 2,
};

/** 나이별 글이 시작하는 날. 각 장은 그해 1월에 시작해 이듬해 1월에 끝나서, 한 장의 이야기는 모두 한 나이의 글을 쓴다 */
export const AGE_SINCE: Record<EraAge, string> = { 35: '2032-01-01', 45: '2042-01-01', 55: '2052-01-01', 67: '2064-01-01' };

/**
 * 앞뒤 단계와 번호 짝을 쓰는 사건 단계. stageText는 이야기마다 번호 하나를 정해 단계마다 같은 번호의 글을 고른다.
 * - age: 나이별 글은 서로 받지 않는다. 대신 같은 나이를 함께 채운다. 한쪽만 바뀌면 남은 쪽의 기본 글이 보이지 않은 글을 받는다.
 * - number: 나이별 글도 번호끼리 이어진다. 같은 나이를 함께 채우고 나이마다 글 수가 같다.
 * 짝 단계에는 공통 글('*:단계')을 붙이지 않는다. 글 수가 달라져 번호가 어긋난다.
 * 덧붙이는 글(LIFE_V3_MORE_COPY)은 짝 단계 모두에 같은 수·같은 순서로 더할 때만 쓴다. 번호가 같은 글끼리 한 이야기로 쓴다.
 * 나이별 글이 있는 나이에는 나이별 글만 나오므로, 덧붙이는 글은 나이별 글이 없는 장(29세)의 글 수를 늘린다(eraWiring.test.ts).
 */
export const LIFE_V3_LINKED_STAGES: readonly { id: string; stages: string[]; by: 'age' | 'number' }[] = [
  { id: 'earnings', stages: ['rumor', 'beat', 'miss'], by: 'age' },
  { id: 'embezzle', stages: ['announce', 'more', 'clear'], by: 'number' },
  { id: 'idol-dating', stages: ['rumor', 'admit', 'deny'], by: 'number' },
  { id: 'factory-fire', stages: ['announce', 'resume'], by: 'number' },
  // 나이별 글 없이 덧붙이는 글만 더한다. 당선·낙마 단계는 번호를 받지 않아 그대로 둔다
  { id: 'political-theme', stages: ['rumor', 'deny', 'real'], by: 'number' },
];

/**
 * 앞뒤 단계가 있지만 나이별 글을 혼자 붙여도 되는 단계. 뒤 단계의 기본 글이 앞 글의 내용을 받지 않는다.
 * 'v3-'로 시작하는 단계는 소문 본문이 단서 글로 바뀔 수 있어서 늘 혼자 읽혀야 하므로 여기 적지 않는다.
 * 기존 사건의 단계에 나이별 글을 더할 때는 LIFE_V3_LINKED_STAGES나 여기 가운데 한쪽에 적는다(eraWiring.test.ts).
 */
export const LIFE_V3_LONE_STAGES: readonly string[] = [
  'ceo-gaffe:announce', 'rights-offering:announce',
  'outage:announce', 'outage:compensate', 'memory-supply:rumor', 'group-tour:rumor', 'battery-fire:announce', 'ev-preorder:reveal',
  'comeback:preorder', 'mis-selling:announce', 'contract-renewal:rumor', 'crypto-rally:announce', 'contamination:announce',
  'battery-supply:rumor', 'epidemic-order:announce', 'chip-localize:rumor', 'ai-chip-launch:leak', 'data-leak:announce',
  'comeback:hit', 'comeback:lip',
];

/**
 * 기본 글이 단계끼리 번호로 이어지지만 나이별 글이 없는 기존 사건. 덧붙이는 글(LIFE_V3_MORE_COPY)을
 * 앞뒤 단계 모두에 같은 순서·같은 수로 더한다. 글 수가 같아 번호가 그대로 이어진다(eraWiring.test.ts).
 */
export const LIFE_V3_NUMBER_MORE: readonly string[] = ['ma-target', 'celeb-buy', 'patent-suit', 'idol-debut', 'virtual-concert'];

/**
 * v3-snap·v3-late(그날 또는 며칠 뒤 크게 오르는 발표)에 기존 확인 단계 글을 섞을 때 빼는 글.
 * 원래 단계에서는 맞지만 급등과 반대로 "제자리", "내린다", "오늘 판다"고 적은 글이다.
 * '*'는 그 단계 글을 모두 뺀다. 조각은 본문에 든 말이다. 글이 바뀌어 조각이 없어지면 테스트가 알린다.
 */
export const LIFE_V3_OFF_TONE: Readonly<Record<string, '*' | readonly string[]>> = {
  // 실적 소문이 이미 주가에 반영돼 "알던 얘기"라는 발표. 다섯 벌 모두 오르지 않는다고 적었다
  'earnings:beat': '*',
  'battery-supply:signed': ['미리 산 사람들이 오늘 판다'],
};

/**
 * 기사 글이 단정하는 시세. life-v3에서는 기사가 나올 때의 실제 시세를 보고 맞는 글만 고른다(src/engine/lifeV3News.ts).
 * - bit: 제목이나 본문에 든 말({stock} 그대로). 글이 바뀌어 bit가 없어지면 테스트가 알린다.
 * - rise: 그 이야기의 첫 기사 때보다 이만큼 이상 올라 있을 때만 쓴다.
 * - before: 그 거래일 그 시각(0시부터 센 분) 전에 나온 기사에만 쓴다. 쉬는 날·밤 기사에는 쓰지 않는다.
 * - off: 실제 시세와 늘 어긋난다.
 * - plain: 조건이 맞지 않는데 다른 글을 고를 수 없으면(번호 짝이 정해진 단계) bit를 이 말로 바꾼다.
 */
export interface LifeV3Claim { bit: string; rise?: number; before?: number; off?: true; plain?: string }
export const LIFE_V3_CLAIMS: readonly LifeV3Claim[] = [
  // 의심·해명: 소문 뒤 거의 오르지 않았으면 「급등」「오름폭」이라 쓰지 않는다
  { bit: '급등에 과열 경고', rise: 0.05 },
  { bit: '거래소가 급등 이유 물어', rise: 0.05 },
  { bit: '급등에 투자주의 지정 예고', rise: 0.05 },
  { bit: '오름폭 반납', rise: 0.03 },
  { bit: '올려 준 사람도 내려 줄 사람도', rise: 0.03 },
  // 실적 발표(번호 짝이 정해진 단계라 plain을 둔다). 발표 뒤 주가는 대개 조금 오른다
  { bit: '이미 오른 주가는', rise: 0.03, plain: '주가는' },
  { bit: '주가는 소문 때 이미 올라 오늘은 제자리다.', rise: 0.03, plain: '주가는 숫자를 미리 안 듯 조용하다.' },
  { bit: '주가는 소문 때 미리 올라 버렸다.', rise: 0.03, plain: '주가는 크게 놀라지 않았다.' },
  { bit: '보고서가 맞았는데 주가는 내린다. 소문에 사서 뉴스에 판다더니.', off: true, plain: '보고서가 맞았다. 단톡방에는 "소문에 사서 뉴스에 판다"가 돈다.' },
  // 어닝 쇼크는 밤이나 장중에도 나온다
  { bit: '장 시작과 함께 파란불.', before: 570, plain: '발표가 뜨자 파란불.' },
  { bit: '실적 충격에 개장 직후 급락', before: 570, plain: '실적 충격에 급락' },
  { bit: '출근길 지하철에서 앱을', before: 570, plain: '앱을' },
  // 정치 테마 해명(소문과 번호 짝)
  { bit: '올라간 계단을 엘리베이터로 내려온다.', rise: 0.03, plain: '기대는 올 때보다 빨리 식는다.' },
  { bit: '3km 차이에 주가가 30% 빠졌다.', off: true, plain: '3km 차이가 호가창에서는 꽤 멀었다.' },
  { bit: '오를 땐 계단, 내릴 땐 엘리베이터.', rise: 0.03, plain: '공약집을 다시 읽는 사람이 늘었다.' },
  // 신인 데뷔 흥행(소문과 번호 짝). 흥행 기사가 난 날에도 주가는 내려 있을 수 있다
  { bit: '소속사 주가도 같이 춤춘다.', rise: 0.03, plain: '소속사 복도에도 그 노래가 울린다.' },
  // 유튜버 추천주는 반 토막까지 빠지지 않는다
  { bit: '반 토막 난 계좌', off: true, plain: '물린 계좌' },
  // 세력이 던지는 날. 오른 만큼 다 내리지는 않고, 아침이 아닐 때도 많다
  { bit: '{stock}, 오른 만큼 내렸다', off: true, plain: '{stock}, 올랐던 자리에서 미끄러졌다' },
  { bit: '아침부터 매도 폭탄', before: 600, plain: '한꺼번에 매도 폭탄' },
  // 대박 연재는 세 배 남짓에서 꺾인다
  { bit: '한 달 새 주가 다섯 배', off: true, plain: '한 달 새 주가 세 배' },
  { bit: '3주 만에 주가 다섯 배', off: true, plain: '3주 만에 주가 세 배' },
  { bit: '다섯 배였던 주가가 두 배로 줄었다. 이것도 두 배이긴 하다.', off: true, plain: '꼭대기에서 한참 내려왔다. 그래도 처음보다는 몇 배다.' },
];

function textsOf(stage: EventStage): StageCopy[] {
  return [{ title: stage.title, body: stage.body }, ...(stage.versions ?? [])];
}

function linkOf(id: string, stage: string) {
  return LIFE_V3_LINKED_STAGES.find(link => link.id === id && link.stages.includes(stage));
}

function latest<T extends { age: EraAge }>(list: readonly T[], age: EraAge): T | undefined {
  return list.filter(era => era.age <= age).sort((a, b) => b.age - a.age)[0];
}

/**
 * 나이별 글. 사건 전용 글과 공통 글('*:단계')을 나이마다 합친다. 한쪽에만 그 나이 글이 있으면 다른 쪽은 기본 글을 쓴다.
 * 기본 글에 섞던 다른 단계의 글(fallback)은 나이별 글에 넣지 않는다. 짝 단계는 사건 전용 글만 쓴다.
 */
function erasOf(id: string, stage: string, own: StageCopy[]): EventStage['eras'] {
  const mine = LIFE_V3_ERA_COPY[id + ':' + stage] ?? [];
  const common: EraCopy[] = linkOf(id, stage) ? [] : LIFE_V3_ERA_COPY['*:' + stage] ?? [];
  const shared = [...(LIFE_V3_COPY['*:' + stage] ?? []), ...(LIFE_V3_MORE_COPY['*:' + stage] ?? [])];
  const ages = [...new Set([...mine, ...common].map(era => era.age))].sort((a, b) => a - b);
  const eras = ages.map(age => ({
    since: AGE_SINCE[age],
    versions: [...latest(mine, age)?.versions ?? own, ...common.length ? latest(common, age)?.versions ?? shared : []],
  }));
  return eras.length ? eras : undefined;
}

function copyOf(id: string, stage: string, fallback: StageCopy[] = []): Pick<EventStage, 'title' | 'body' | 'versions' | 'eras'> {
  const key = id + ':' + stage;
  const own = [...(LIFE_V3_COPY[key] ?? []), ...(LIFE_V3_MORE_COPY[key] ?? [])];
  const all = [...own, ...fallback, ...(LIFE_V3_COPY['*:' + stage] ?? []), ...(LIFE_V3_MORE_COPY['*:' + stage] ?? [])];
  const [first, ...versions] = all;
  if (!first) throw new Error('life-v3 글이 없다: ' + key);
  const eras = erasOf(id, stage, own);
  return { title: first.title, body: first.body, ...(versions.length && { versions }), ...(eras && { eras }) };
}

/** 기존 사건 단계에 v3의 덧붙이는 글과 나이별 글을 붙인다. events.ts의 사건은 그대로 두고 새 사건을 만든다 */
function withLifeV3Copy(tpl: EventTemplate): EventTemplate {
  let changed = false;
  const stages: Record<string, EventStage> = {};
  for (const [name, stage] of Object.entries(tpl.stages)) {
    const key = tpl.id + ':' + name;
    if (name.startsWith('v3-') || !(LIFE_V3_ERA_COPY[key] || LIFE_V3_MORE_COPY[key])) {
      stages[name] = stage;
      continue;
    }
    const more = LIFE_V3_MORE_COPY[key] ?? [];
    const versions = [...(stage.versions ?? []), ...more];
    const eras = erasOf(tpl.id, name, [...textsOf(stage), ...more]);
    stages[name] = { ...stage, ...(versions.length && { versions }), ...(eras && { eras }) };
    changed = true;
  }
  return changed ? { ...tpl, stages } : tpl;
}

/** LIFE_V3_REST_STAGES의 단계에 쉬는 날을 붙인 새 사건. 해당 단계가 없으면 그대로 돌려준다 */
function withLifeV3Rest(tpl: EventTemplate): EventTemplate {
  const names = Object.keys(tpl.stages).filter(name => LIFE_V3_REST_STAGES[tpl.id + ':' + name]);
  if (!names.length) return tpl;
  const stages = { ...tpl.stages };
  for (const name of names) stages[name] = { ...stages[name]!, rest: LIFE_V3_REST_STAGES[tpl.id + ':' + name] };
  return { ...tpl, stages };
}

/** 단서 글 묶음. 나이별 단서가 있으면 그 장부터 다섯 묶음을 모두 그 나이의 글로 바꾼다 */
function clueSet(set: ClueSet): { lines: string[]; eras?: { since: string; lines: string[] }[] } {
  const eras = LIFE_V3_ERA_CLUES.map(era => ({ since: AGE_SINCE[era.age], lines: era.lines[set] }));
  return { lines: LIFE_V3_CLUES[set], ...(eras.length && { eras }) };
}

/** 급등하는 발표에 섞을 기존 확인 단계 글. 급등과 어긋나는 글은 뺀다 */
function confirmTexts(id: string, name: string, stage: EventStage): StageCopy[] {
  const off = LIFE_V3_OFF_TONE[id + ':' + name];
  if (off === '*') return [];
  return textsOf(stage).filter(text => !off?.some(bit => text.body.includes(bit)));
}

function rewrite(tpl: EventTemplate, r: LifeV3Rules): EventTemplate {
  const start = tpl.stages[tpl.start]!;
  const origin = start.next!;
  const good = origin.filter(n => outcomeSign(tpl.stages[n.to]!) > 0);
  const bad = origin.filter(n => outcomeSign(tpl.stages[n.to]!) <= 0);
  const denial = bad.map(n => tpl.stages[n.to]!).find(stage => stage.tag === '해명');
  const confirmAt = good.find(n => tpl.stages[n.to]!.tag === '공식 발표')?.to;
  const confirm = confirmAt ? confirmTexts(tpl.id, confirmAt, tpl.stages[confirmAt]!) : undefined;
  const { cut, doubt, snap, big } = r.share;
  const rest = 1 - cut - doubt - snap - big;
  const copy = (stage: string, fallback?: StageCopy[]) => copyOf(tpl.id, stage, fallback);
  const stages: Record<string, EventStage> = {
    ...tpl.stages,
    [tpl.start]: {
      ...start,
      next: [...origin.map(n => ({ to: n.to, p: n.p * rest })),
        { to: 'v3-cut', p: cut }, { to: 'v3-doubt', p: doubt }, { to: 'v3-snap', p: snap }, { to: 'v3-big', p: big }],
      // 장 첫날 예약한 소문은 같은 날 끝나는 갈래(v3-cut, v3-snap)를 빼고 나머지를 같은 비율로 키운다
      fixedNext: [...origin.map(n => ({ to: n.to, p: n.p * rest / (1 - cut - snap) })),
        { to: 'v3-doubt', p: doubt / (1 - cut - snap) }, { to: 'v3-big', p: big / (1 - cut - snap) }],
      clues: { ...r.clues, sets: [
        { to: ['v3-cut', ...bad.map(n => n.to)], ...clueSet('cut') },
        { to: ['v3-snap', 'v3-big', ...good.map(n => n.to)], ...clueSet('good') },
        { to: ['v3-doubt'], ...clueSet('doubt') },
      ] },
    },
    'v3-cut': {
      tag: '해명', ...copy('v3-cut', denial && textsOf(denial)),
      after: [0, 0], sameDay: r.cut.delay, unwind: true, shock: r.cut.shock,
    },
    'v3-doubt': {
      tag: '후속 보도', ...copy('v3-doubt'),
      after: [0, 0], sameDay: r.doubt.delay, unwind: true, shock: r.doubt.shock,
      next: [{ to: 'v3-late', p: r.doubt.late }, ...bad.map(n => ({ to: n.to, p: (1 - r.doubt.late) / bad.length }))],
    },
    'v3-late': {
      tag: '공식 발표', ...copy('v3-late', confirm),
      after: r.doubt.lateAfter, impact: r.doubt.lateImpact, shock: r.doubt.lateShock,
    },
    'v3-snap': {
      tag: '공식 발표', ...copy('v3-snap', confirm),
      after: [0, 0], sameDay: r.snap.delay, unwind: true, impact: r.snap.impact, shock: r.snap.shock,
    },
    'v3-big': {
      tag: '공식 발표', ...copy('v3-big'),
      after: r.big.after, unwind: true, impact: r.big.impact, shock: r.big.shock,
      next: r.fade ? [{ to: 'v3-run', p: 1 - r.fade.p }, { to: 'v3-fade', p: r.fade.p }] : [{ to: 'v3-run', p: 1 }],
    },
    // 이어질지 꺾일지는 다음 기사가 나와야 안다. 꺾이는 기사는 이어지는 기사와 같은 날짜 폭에 나온다
    ...r.fade && { 'v3-fade': {
      tag: '후속 보도', ...copy('v3-fade'),
      after: [1, 1], unwind: true, impact: r.fade.impact, shock: r.fade.shock, rest: LIFE_V3_REST['v3-fade'],
    } satisfies EventStage },
    'v3-run': {
      tag: '후속 보도', ...copy('v3-run'),
      after: [1, 1], hype: r.big.hype[0], shock: r.big.runShock,
      next: r.break ? [{ to: 'v3-run2', p: 1 - r.break.p }, { to: 'v3-break', p: r.break.p }] : [{ to: 'v3-run2', p: 1 }],
    },
    ...r.break && { 'v3-break': {
      tag: '후속 보도', ...copy('v3-break'),
      after: [1, 2], unwind: true, impact: r.break.impact, shock: r.break.shock, rest: LIFE_V3_REST['v3-break'],
    } satisfies EventStage },
    'v3-run2': {
      tag: '후속 보도', ...copy('v3-run2'),
      after: [1, 2], hype: r.big.hype[1], shock: r.big.runShock, next: [{ to: 'v3-top', p: 1 }],
    },
    'v3-top': {
      tag: '후속 보도', ...copy('v3-top'),
      after: [1, 3], unwind: true, shock: r.big.topShock, rest: LIFE_V3_REST['v3-top'],
    },
  };
  // 이미 있는 사건이 v3 단계를 갖고 있으면 덮어쓰지 않는다.
  for (const stage of Object.keys(tpl.stages)) if (stage.startsWith('v3-')) throw new Error('v3 단계 이름이 겹친다: ' + tpl.id + ':' + stage);
  return { ...tpl, stages };
}

const BAD_RUMORS: { id: string; name: string; pick: EventTemplate['pick']; target: number }[] = [
  { id: 'recall-rumor', name: '리콜설', pick: { characters: ['bluechip', 'cyclical', 'growth'] }, target: -0.1 },
  { id: 'loan-call-rumor', name: '자금난설', pick: { characters: ['growth', 'theme', 'penny', 'dream'] }, target: -0.12 },
  { id: 'ceo-exit-rumor', name: '대표 사임설', pick: { characters: ['bluechip', 'growth', 'theme', 'cyclical', 'dream'] }, target: -0.1 },
];

function badRumor({ id, name, pick, target }: typeof BAD_RUMORS[number], r: LifeV3Rules): EventTemplate {
  const b = r.bad;
  const copy = (stage: string) => copyOf(id, stage);
  return {
    id, name, layer: 'company', weight: b.weight, cooldown: 150, pick, impact: { target }, days: 3, start: 'rumor',
    stages: {
      rumor: {
        tag: '소문', ...copy('rumor'), hype: 0.8, shock: 0.4,
        next: [{ to: 'v3-bad-cut', p: b.cut }, { to: 'v3-bad-clear', p: b.clear }, { to: 'v3-bad-true', p: 1 - b.cut - b.clear }],
        clues: { ...r.clues, sets: [
          { to: ['v3-bad-cut', 'v3-bad-clear'], ...clueSet('badCut') },
          { to: ['v3-bad-true'], ...clueSet('badTrue') },
        ] },
      },
      'v3-bad-cut': { tag: '해명', ...copy('v3-bad-cut'), after: [0, 0], sameDay: b.cutDelay, unwind: true, shock: b.cutShock },
      'v3-bad-clear': { tag: '해명', ...copy('v3-bad-clear'), after: [1, 3], unwind: true, shock: b.clearShock },
      'v3-bad-true': { tag: '공식 발표', ...copy('v3-bad-true'), after: [1, 3], unwind: true, impact: 1, shock: 1 },
    },
  };
}

/** 규칙 하나로 만든 v3 사건 목록. 기존 사건에도 나이별 글을 붙인다 */
export function buildLifeV3Events(r: LifeV3Rules): EventTemplate[] {
  return [...EVENTS.map(tpl => withLifeV3Rest(withLifeV3Copy(rewritesRumor(tpl) ? rewrite(tpl, r) : tpl))), ...BAD_RUMORS.map(b => badRumor(b, r))];
}

/** 해마다 쓸 사건 목록. LIFE_V3_YEARS와 순서가 같다 */
export const LIFE_V3_EVENT_SETS: readonly EventTemplate[][] = LIFE_V3_YEARS.map(year => buildLifeV3Events(year.rules));
/** 모든 해의 v3 사건. 같은 id가 해마다 하나씩 있다. 이름표로 찾는 표(이야기 끝 판정 등)에 쓴다 */
export const LIFE_V3_EVENTS: readonly EventTemplate[] = LIFE_V3_EVENT_SETS.flat();

/** 장 시드(life-v3:...:n)로 그해의 소문 규칙을 고른다 */
export function lifeV3YearOf(seed: string): LifeV3Year {
  let roll = Rng.of(seed, 'life-v3-year').next() * LIFE_V3_YEARS.reduce((a, y) => a + y.weight, 0);
  for (const year of LIFE_V3_YEARS) if ((roll -= year.weight) < 0) return year;
  return LIFE_V3_YEARS[LIFE_V3_YEARS.length - 1]!;
}

/** 장 시드에 맞는 v3 사건 목록 */
export function lifeV3EventsFor(seed: string): readonly EventTemplate[] {
  return LIFE_V3_EVENT_SETS[LIFE_V3_YEARS.indexOf(lifeV3YearOf(seed))]!;
}

/**
 * v3에만 있는 사건. 화면의 호재·악재 판정과 이야기 끝 판정이 이 목록도 본다.
 * 수익 인증방(proofRoom.ts)은 사건 틀 없이 기사마다 방향을 적어 내보낸다.
 */
export const LIFE_V3_ONLY_EVENTS = LIFE_V3_EVENT_SETS[0]!.filter(tpl => !EVENTS.some(e => e.id === tpl.id));

const TEXT_KEYS = new Set(['title', 'body', 'versions', 'clues', 'eras', 'name']);
/** 시세에 닿는 구조만 남긴 모양. 시장 버전을 이 값으로 정해서 글만 고친 v3 판이 그대로 이어지게 한다 */
export function lifeV3Structure(templates: readonly EventTemplate[]): unknown {
  return JSON.parse(JSON.stringify(templates, (k, v) => TEXT_KEYS.has(k) ? undefined : v));
}
