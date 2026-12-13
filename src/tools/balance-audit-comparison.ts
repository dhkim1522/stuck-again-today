import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import { RESPONSE_POLICIES, responsePolicy, type ResponsePolicy } from './balance-audit-response.ts';
import { STRATEGIES, STRATEGY_IDS } from './balance-audit-strategies.ts';
import type { LifeResult, simulateBalance } from './balance-audit.ts';

export type RecoveryPhase = 'normal' | 'shortfall' | 'grace' | 'repaying' | 'recovered';

export interface RecoveryAuditOutcome {
  confirmedSettlements: number;
  crisisEntries: number;
  crisisCleared: number;
  bankruptcies: number;
  reinvestmentsRestored: number;
  firstRebuys: number;
  shopShifts: number;
  shopShiftIncome: number;
  budgetWeeks: number;
  saved: number;
  adjusted: number;
  finalPhase: RecoveryPhase;
}

type AuditLife = LifeResult & { recovery?: RecoveryAuditOutcome };
type Pair = { before: AuditLife; after: AuditLife };
type AuditMetadata = { seedOffset: number; decisionSeeds: number; markets: ReturnType<typeof simulateBalance>['markets'] };

const responseLabels: Record<ResponsePolicy, string> = {
  sell: '매도 우선',
  income: '소득 우선',
  hold: '보유 유지',
};

function readJson<T>(directory: string, name: string): T {
  return JSON.parse(readFileSync(resolve(directory, name), 'utf8')) as T;
}

function readAudit(directory: string, requireRecovery: boolean) {
  const { seedOffset, decisionSeeds, markets } = readJson<AuditMetadata>(directory, 'summary.json');
  const lives = readJson<AuditLife[]>(directory, 'runs.json');
  if (!Number.isSafeInteger(seedOffset) || seedOffset < 0 || !Number.isSafeInteger(decisionSeeds) ||
      decisionSeeds < 1 || !Number.isSafeInteger(seedOffset + decisionSeeds) ||
      markets.length !== LIFE_AGES.length || lives.length !== decisionSeeds * STRATEGY_IDS.length ||
      markets.some((market, index) => market.age !== LIFE_AGES[index] || market.days < 1)) {
    throw new Error(`시드 수 또는 시장 자료가 올바르지 않습니다. ${directory}`);
  }
  const byKey = new Map<string, AuditLife>();
  for (const life of lives) {
    const key = `${life.decisionSeed}/${life.strategy}`;
    const index = Number(life.decisionSeed.split('/').at(-1));
    if (!Number.isInteger(index) || index < seedOffset || index >= seedOffset + decisionSeeds ||
        life.decisionSeed !== `balance-audit-v1/${index}` || !STRATEGY_IDS.includes(life.strategy) ||
        life.responsePolicy !== responsePolicy(index) || byKey.has(key) || life.endingReached !== true ||
        Boolean(life.recovery) !== requireRecovery || life.chapters.length !== markets.length ||
        life.chapters.some((part, i) => !part.response || part.age !== markets[i]!.age ||
          part.startDate !== markets[i]!.entryDate || part.endDate !== markets[i]!.endDate ||
          part.marketVersion !== markets[i]!.dataVersion || part.days !== markets[i]!.days ||
          (i > 0 && part.startCash !== life.chapters[i - 1]!.endCash)) ||
        life.finalCash !== life.chapters.at(-1)!.endCash) {
      throw new Error(`짝비교 원자료가 올바르지 않습니다. ${directory} ${key}`);
    }
    byKey.set(key, life);
  }
  return { seedOffset, decisionSeeds, markets, byKey };
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const chapterSum = (life: AuditLife, value: (part: AuditLife['chapters'][number]) => number) => sum(life.chapters.map(value));
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return (sorted[Math.floor((sorted.length - 1) / 2)]! + sorted[Math.ceil((sorted.length - 1) / 2)]!) / 2;
};

interface Metric {
  label: string;
  unit: string;
  collect: 'sum' | 'median' | 'percent';
  value: (life: AuditLife) => number | undefined;
  denominator?: (life: AuditLife) => boolean;
}

const metrics: Metric[] = [
  { label: '순자산 고갈 경험', unit: '판', collect: 'sum', value: life => Number(life.wealth.firstNonPositive !== undefined) },
  { label: '순자산 고갈 경험률', unit: '%', collect: 'percent', value: life => Number(life.wealth.firstNonPositive !== undefined) },
  { label: '현금 음수 경험', unit: '판', collect: 'sum', value: life => Number(life.wealth.firstCashNegative !== undefined) },
  { label: '20시 결산 현금 부족 일수', unit: '판·거래일', collect: 'sum', value: life => chapterSum(life, p => p.response!.settlementShortfallDays) },
  { label: '20시 결산 현금 음수 및 순자산 0원 이하 경험', unit: '판', collect: 'sum',
    value: life => Number(life.chapters.some(p => p.response!.insolventSettlementDays > 0)) },
  { label: '20시 결산 현금 음수 및 순자산 0원 이하 일수', unit: '판·거래일', collect: 'sum',
    value: life => chapterSum(life, p => p.response!.insolventSettlementDays) },
  { label: '결산 부족 상태 최장 지속일 중앙값', unit: '거래일', collect: 'median',
    value: life => Math.max(...life.chapters.map(p => p.response!.longestInsolvency)) },
  { label: '20시 결산 현금·순자산 동시 고갈 후 해소', unit: '건', collect: 'sum',
    value: life => chapterSum(life, p => p.response!.resolvedInsolvencyEpisodes) },
  { label: '장기 위기 안내 확인', unit: '회', collect: 'sum', value: life => life.recovery?.confirmedSettlements },
  { label: '지급 유예 진입', unit: '판', collect: 'sum', value: life => life.recovery && Number(life.recovery.crisisEntries > 0) },
  { label: '지급 유예 진입률', unit: '%', collect: 'percent', value: life => life.recovery && Number(life.recovery.crisisEntries > 0) },
  { label: '파산 전 위기 해소', unit: '건', collect: 'sum', value: life => life.recovery?.crisisCleared },
  { label: '파산 확정', unit: '판', collect: 'sum', value: life => life.recovery && Number(life.recovery.bankruptcies > 0) },
  { label: '파산 확정률', unit: '%', collect: 'percent', value: life => life.recovery && Number(life.recovery.bankruptcies > 0) },
  { label: '재투자 자격 회복', unit: '판', collect: 'sum', value: life => life.recovery && Number(life.recovery.reinvestmentsRestored > 0) },
  { label: '파산 후 재투자 자격 회복률', unit: '%', collect: 'percent',
    value: life => life.recovery && Number(life.recovery.reinvestmentsRestored > 0),
    denominator: life => (life.recovery?.bankruptcies ?? 0) > 0 },
  { label: '자격 회복 후 실제 첫 재매수', unit: '판', collect: 'sum', value: life => life.recovery && Number(life.recovery.firstRebuys > 0) },
  { label: '지급 유예 상태로 엔딩', unit: '판', collect: 'sum', value: life => life.recovery && Number(life.recovery.finalPhase === 'grace') },
  { label: '상환 중 엔딩', unit: '판', collect: 'sum', value: life => life.recovery && Number(life.recovery.finalPhase === 'repaying') },
  { label: '실제 부업 완료', unit: '회', collect: 'sum',
    value: life => chapterSum(life, p => p.response!.incomeDays) + (life.recovery?.shopShifts ?? 0) },
  { label: '실제 부업 입금', unit: '원', collect: 'sum',
    value: life => chapterSum(life, p => p.response!.incomeWon) + (life.recovery?.shopShiftIncome ?? 0) },
  { label: '은퇴 뒤 가게 마감 완료', unit: '회', collect: 'sum', value: life => life.recovery?.shopShifts },
  { label: '은퇴 뒤 가게 마감 입금', unit: '원', collect: 'sum', value: life => life.recovery?.shopShiftIncome },
  { label: '일주일 지출 줄이기 선택', unit: '회', collect: 'sum', value: life => life.recovery?.budgetWeeks },
  { label: '실제 생활비 절감', unit: '원', collect: 'sum', value: life => life.recovery?.saved },
  { label: '파산 후 채무 조정', unit: '원', collect: 'sum', value: life => life.recovery?.adjusted },
  { label: '생활비를 위한 매도', unit: '회', collect: 'sum', value: life => chapterSum(life, p => p.response!.saleOrders) },
  { label: '생활비를 위한 매도 대금', unit: '원', collect: 'sum', value: life => chapterSum(life, p => p.response!.saleProceeds) },
  { label: '생활비를 위한 매도 기회', unit: '판·거래일', collect: 'sum', value: life => chapterSum(life, p => p.response!.saleOpportunityDays) },
  { label: '부업 기회', unit: '판·거래일', collect: 'sum', value: life => chapterSum(life, p => p.response!.incomeOpportunityDays) },
  { label: '최종 자산 중앙값', unit: '원', collect: 'median', value: life => life.finalCash },
  { label: '누적 성장률 중앙값', unit: '%', collect: 'median', value: life => life.growthFromStart * 100 },
  { label: '투자 손익 중앙값', unit: '원', collect: 'median', value: life => life.totalInvestmentProfit },
  { label: '생활 수지 중앙값', unit: '원', collect: 'median', value: life => life.totalLifeCashFlow },
  { label: '최대 낙폭 중앙값', unit: '%', collect: 'median', value: life => life.wealth.maxDrawdown * 100 },
  { label: '매매 없는 연속 거래일 중앙값', unit: '거래일', collect: 'median',
    value: life => Math.max(...life.chapters.map(p => p.response!.longestNoOrderStreak)) },
  { label: '주문 수 중앙값', unit: '건', collect: 'median', value: life => chapterSum(life, p => p.orders) },
  { label: '생활 카드 선택 수 중앙값', unit: '건', collect: 'median', value: life => chapterSum(life, p => p.cardsChosen) },
  { label: '연계 이야기 선택 수 중앙값', unit: '건', collect: 'median', value: life => chapterSum(life, p => p.storyChoices) },
];

function summarizeMetric(metric: Metric, pairs: Pair[]) {
  const summarize = (side: keyof Pair) => {
    const sample = pairs.map(pair => pair[side]);
    if (sample.some(life => metric.value(life) === undefined)) return { value: null, count: null };
    const included = metric.denominator ? sample.filter(metric.denominator) : sample;
    const values = included.map(life => metric.value(life)!);
    const value = metric.collect === 'sum' ? sum(values) : values.length === 0 ? null :
      metric.collect === 'percent' ? sum(values) / values.length * 100 : median(values);
    return { value, count: values.length };
  };
  const before = summarize('before');
  const after = summarize('after');
  const comparable = before.value !== null && after.value !== null;
  const changes = comparable && metric.collect === 'median' ?
    pairs.map(pair => metric.value(pair.after)! - metric.value(pair.before)!) : [];
  return {
    지표: metric.label, 단위: metric.unit,
    구판: before.value, 신규판: after.value,
    구판_집계대상: before.count, 신규판_집계대상: after.count,
    차이: comparable ? after.value! - before.value! : null,
    짝별차이_중앙값: changes.length ? median(changes) : null,
  };
}

function csv(rows: readonly object[]) {
  const headings = Object.keys(rows[0]!);
  const escape = (value: unknown) => {
    const cell = value == null ? '' : typeof value === 'boolean' ? value ? '예' : '아니오' : String(value);
    return /[,"\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
  };
  return [headings.map(escape).join(','), ...rows.map(row => Object.values(row).map(escape).join(','))].join('\r\n') + '\r\n';
}

export function compareAudits(directory: string, legacyDirectory: string, recoveryDirectory: string) {
  const before = readAudit(legacyDirectory, false);
  const after = readAudit(recoveryDirectory, true);
  if (before.seedOffset !== after.seedOffset || before.decisionSeeds !== after.decisionSeeds ||
      before.markets.some((market, i) => market.dataVersion === after.markets[i]!.dataVersion)) {
    throw new Error('비교판의 시드 구간은 같아야 하고 다섯 장은 각각 다른 시장 규격이어야 합니다.');
  }
  const pairs = [...before.byKey].map(([key, life]) => {
    const paired = after.byKey.get(key);
    if (!paired || life.responsePolicy !== paired.responsePolicy) throw new Error(`대응하는 신규판을 찾을 수 없습니다. ${key}`);
    return { before: life, after: paired };
  });
  const groups = [
    { 성향: '전체', 대응: '전체', pairs },
    ...RESPONSE_POLICIES.map(policy => ({
      성향: '전체', 대응: responseLabels[policy], pairs: pairs.filter(p => p.before.responsePolicy === policy),
    })),
    ...STRATEGY_IDS.flatMap(strategy => {
      const sameStrategy = pairs.filter(p => p.before.strategy === strategy);
      const label = STRATEGIES[strategy].label;
      return [{ 성향: label, 대응: '전체', pairs: sameStrategy }, ...RESPONSE_POLICIES.map(policy => ({
        성향: label, 대응: responseLabels[policy], pairs: sameStrategy.filter(p => p.before.responsePolicy === policy),
      }))];
    }),
  ].filter(group => group.pairs.length > 0);
  const summary = groups.flatMap(({ 성향, 대응, pairs }) => metrics.map(metric => ({
    성향, 대응, 판수: pairs.length, ...summarizeMetric(metric, pairs),
  })));
  const details = pairs.map(({ before, after }) => ({
    결정_시드: before.decisionSeed,
    성향: STRATEGIES[before.strategy].label,
    대응: responseLabels[before.responsePolicy!],
    구판_고갈: before.wealth.firstNonPositive !== undefined,
    신규판_고갈: after.wealth.firstNonPositive !== undefined,
    신규판_지급_유예: after.recovery!.crisisEntries > 0,
    신규판_파산: after.recovery!.bankruptcies > 0,
    신규판_재투자_회복: after.recovery!.reinvestmentsRestored > 0,
    신규판_재매수: after.recovery!.firstRebuys > 0,
    신규판_종결_상태: after.recovery!.finalPhase,
    구판_부업_입금_원: chapterSum(before, p => p.response!.incomeWon),
    신규판_부업_입금_원: chapterSum(after, p => p.response!.incomeWon) + after.recovery!.shopShiftIncome,
    신규판_가게_마감_입금_원: after.recovery!.shopShiftIncome,
    신규판_생활비_절감_원: after.recovery!.saved,
    구판_최종_자산_원: before.finalCash,
    신규판_최종_자산_원: after.finalCash,
    최종_자산_차이_원: after.finalCash - before.finalCash,
    구판_누적_성장률_퍼센트: before.growthFromStart * 100,
    신규판_누적_성장률_퍼센트: after.growthFromStart * 100,
    누적_성장률_차이_퍼센트포인트: (after.growthFromStart - before.growthFromStart) * 100,
    구판_투자_손익_원: before.totalInvestmentProfit,
    신규판_투자_손익_원: after.totalInvestmentProfit,
    투자_손익_차이_원: after.totalInvestmentProfit - before.totalInvestmentProfit,
  }));
  mkdirSync(directory, { recursive: true });
  writeFileSync(resolve(directory, '비교-요약.csv'), '\uFEFF' + csv(summary));
  writeFileSync(resolve(directory, '짝별-차이.csv'), '\uFEFF' + csv(details));
  writeFileSync(resolve(directory, '비교-요약.json'), JSON.stringify({
    비교_판수: pairs.length,
    시작_시드_번호: before.seedOffset,
    시드_개수: before.decisionSeeds,
    시장: before.markets.map((market, i) => ({
      나이: market.age, 구판_버전: market.dataVersion, 신규판_버전: after.markets[i]!.dataVersion,
      구판_거래일: market.days, 신규판_거래일: after.markets[i]!.days,
    })),
    집계_기준: [
      '결정 시드·투자 성향·위기 대응을 맞춘 한 쌍을 한 번씩 집계했다.',
      '빈 값은 해당 판에 규칙이 없거나 파산 후 재투자 자격 회복률의 분모가 0인 경우다.',
      '비율의 차이와 비율의 짝별차이는 퍼센트포인트다. 짝별차이 중앙값은 각 쌍의 차이를 먼저 구한다.',
      '각 시장은 고정된 하나의 시세 경로를 사용한다. 거래일 길이가 다르면 원자료 일수도 달라질 수 있다.',
      '순자산 고갈은 재생 중 관찰된 0원 이하이며, 지급 유예와 파산은 신규판 엔진의 확정 기록을 센다.',
      '실제 부업에는 대리운전과 은퇴 뒤 가게 마감을 포함한다. 채무 조정은 부업과 투자 손익에 합산하지 않는다.',
    ],
    지표: summary,
  }, null, 2) + '\n');
}
