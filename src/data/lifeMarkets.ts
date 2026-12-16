import { planLifeRegimes } from '../engine/lifeRegimePlan.ts';
import { hashKey } from '../engine/rng.ts';
import { SEEDED_LAYER_INTERVAL } from './seededMarketSampling.ts';
import { REGIME_TIMING } from './lifeRegimes.ts';
import { DELISTING_RULES } from './delistingRules.ts';
import { ARRIVAL_TEST_MARKET } from './chapterMarkets.ts';
import { RECOVERY_STOCK_MOOD_HALF_LIFE } from './chapterVolatility.ts';
import { FIRST_CHAPTER } from './firstChapter.ts';
import { FIRST_LIFE_MARKET_EVENTS } from './firstLifeMarketEvents.ts';
import { HOLIDAYS } from './holidays.ts';
import {
  FUNDING_LIFE_MARKET_SERIES_EVENTS, HEATWAVE_LIFE_MARKET_SERIES_EVENTS, LIFE_MARKET_SERIES_EVENTS, PACED_LIFE_MARKET_SERIES_EVENTS,
  PREVIOUS_LIFE_MARKET_SERIES_EVENTS, RECOVERY_LIFE_MARKET_SERIES_EVENTS, type LifeMarketSeriesEvents,
} from './lifeMarketSeriesEvents.ts';
import type { ChapterMarket } from '../engine/chapterProgress.ts';
import { chapterMarketVersion, firstLifeMarketVersion, lifeMarketSeriesVersion } from '../engine/checkpoints.ts';

function withVersion({ seed, startDate, entryDate }: Omit<ChapterMarket, 'dataVersion'>, balanced = false): ChapterMarket {
  return { seed, startDate, entryDate, dataVersion: chapterMarketVersion(seed, startDate, HOLIDAYS, balanced) };
}

function sameMarketWorld(a: ChapterMarket, b: ChapterMarket): boolean {
  return a.seed === b.seed && a.startDate === b.startDate && a.dataVersion === b.dataVersion;
}

export function sameMarket(a: ChapterMarket, b: ChapterMarket): boolean {
  return sameMarketWorld(a, b) && a.entryDate === b.entryDate;
}

export const firstMarket = withVersion(FIRST_CHAPTER);
// 각 시대는 해당 해 1월 둘째 월요일에 시작한다. 첫 장 이후의 시장은 같은 시드에서 재현한다.
const lifeMarketDates = [FIRST_CHAPTER, ...[2032, 2042, 2052, 2064].map(year => {
  const jan = new Date(Date.UTC(year, 0, 1));
  const monday = 1 + (8 - jan.getUTCDay()) % 7;
  const date = (day: number) => new Date(Date.UTC(year, 0, day)).toISOString().slice(0, 10);
  return { seed: 'life-' + year, startDate: date(monday), entryDate: date(monday + 7) };
})];
export const previousBalancedLifeMarkets = lifeMarketDates.map(market => withVersion(market, true));
export const previousAiLifeMarkets = [
  { ...previousBalancedLifeMarkets[0]!, dataVersion: firstLifeMarketVersion(HOLIDAYS) },
  ...previousBalancedLifeMarkets.slice(1),
];
export const previousLifeMarkets = lifeMarketDates.map(market => withVersion(market));
export const candidateMarket = withVersion(ARRIVAL_TEST_MARKET);

function seriesProfileFor(chapter: LifeMarketSeriesEvents, index: number) {
  const events = index === 0 ? {
    ...chapter,
    templates: [...FIRST_LIFE_MARKET_EVENTS.templates, ...chapter.templates],
    schedule: [...FIRST_LIFE_MARKET_EVENTS.schedule, ...chapter.schedule],
  } : chapter;
  const { seed, startDate, entryDate } = lifeMarketDates[index]!;
  const dataVersion = lifeMarketSeriesVersion(seed, startDate, HOLIDAYS, events);
  return { market: { seed, startDate, entryDate, dataVersion }, events };
}

// 같은 시세를 쓰는 장도 다음 장의 버전을 담아 시작한 판의 일정을 이어 간다.
function linkedSeriesProfiles(chapters: readonly LifeMarketSeriesEvents[], stockMoodHalfLife?: number) {
  return chapters.reduceRight<ReturnType<typeof seriesProfileFor>[]>((profiles, chapter, index) => {
    const next = profiles[0];
    const events = {
      ...chapter,
      ...(next && { nextChapterVersion: next.market.dataVersion }),
      ...(stockMoodHalfLife !== undefined && { stockMoodHalfLife }),
    };
    return [seriesProfileFor(events, index), ...profiles];
  }, []);
}

const seriesProfiles = linkedSeriesProfiles(LIFE_MARKET_SERIES_EVENTS);
const recoverySeriesProfiles = linkedSeriesProfiles(RECOVERY_LIFE_MARKET_SERIES_EVENTS, RECOVERY_STOCK_MOOD_HALF_LIFE);

const [firstChapter, secondChapter, ...laterChapters] = HEATWAVE_LIFE_MARKET_SERIES_EVENTS;
const heatwaveSecondProfile = seriesProfileFor(secondChapter, 1);
const heatwaveSeriesProfiles = [
  // 직전 공개판은 첫 장의 버전에만 다음 장을 기록했다.
  seriesProfileFor({ ...firstChapter, nextChapterVersion: heatwaveSecondProfile.market.dataVersion }, 0),
  heatwaveSecondProfile,
  ...laterChapters.map((chapter, index) => seriesProfileFor(chapter, index + 2)),
];
const fundingSeriesProfiles = FUNDING_LIFE_MARKET_SERIES_EVENTS.map(seriesProfileFor);
const pacedSeriesProfiles = PACED_LIFE_MARKET_SERIES_EVENTS.map(seriesProfileFor);
const previousSeriesProfiles = PREVIOUS_LIFE_MARKET_SERIES_EVENTS.map(seriesProfileFor);
const allSeriesProfiles = [
  ...seriesProfiles, ...recoverySeriesProfiles, ...heatwaveSeriesProfiles, ...fundingSeriesProfiles, ...pacedSeriesProfiles, ...previousSeriesProfiles,
];
export const previousRetirementLifeMarkets = seriesProfiles.map(profile => profile.market);
// 시세 분석과 이전 판 재생에서 사용하는 기존 이름.
export const lifeMarkets = previousRetirementLifeMarkets;
export const recoveryLifeMarkets = recoverySeriesProfiles.map(profile => profile.market);
export const previousHeatwaveLifeMarkets = heatwaveSeriesProfiles.map(profile => profile.market);
export const previousFundingLifeMarkets = fundingSeriesProfiles.map(profile => profile.market);
export const previousPacedLifeMarkets = pacedSeriesProfiles.map(profile => profile.market);
export const previousSeriesLifeMarkets = previousSeriesProfiles.map(profile => profile.market);
export const lifeMarketSequences = [
  lifeMarkets, recoveryLifeMarkets, previousHeatwaveLifeMarkets, previousFundingLifeMarkets, previousPacedLifeMarkets, previousSeriesLifeMarkets,
  previousAiLifeMarkets, previousBalancedLifeMarkets, previousLifeMarkets,
];

export const SEEDED_LIFE_MARKET_SEED = /^life-v([12]):([0-9a-f]{32}):([1-5])$/;
type SeededMarketVersion = '1' | '2';
const seededCache = new Map<string, ReturnType<typeof seriesProfileFor>[]>();

function seededProfiles(runSeed: string, version: SeededMarketVersion) {
  if (!/^[0-9a-f]{32}$/.test(runSeed)) throw new RangeError('Invalid life market seed');
  const generator = 'life-v' + version;
  const key = generator + ':' + runSeed;
  const cached = seededCache.get(key);
  if (cached) return cached;

  const chapters = planLifeRegimes(runSeed, lifeMarketDates);
  const profiles = chapters.map((chapter, i) => {
    const { startDate, entryDate } = lifeMarketDates[i]!;
    const seed = key + ':' + (i + 1);
    const events = { ...chapter, stockMoodHalfLife: RECOVERY_STOCK_MOOD_HALF_LIFE };
    // 재사용하는 시장 자료의 지문은 정적으로 계산되어 있다. 요청마다 전체 종목·기사 원문을 다시 해시하지 않는다.
    const payload = JSON.stringify([seed, entryDate, recoveryLifeMarkets[i]!.dataVersion, events, REGIME_TIMING, SEEDED_LAYER_INTERVAL,
      ...(version === '2' ? [DELISTING_RULES] : []),
    ]);
    const digest = [0, 1, 2, 3].map(n => hashKey(generator, n, payload).toString(16).padStart(8, '0')).join('');
    return { market: { seed, startDate, entryDate, dataVersion: generator + '-' + digest }, events };
  });
  if (seededCache.size >= 8) seededCache.delete(seededCache.keys().next().value!);
  seededCache.set(key, profiles);
  return profiles;
}

export function seededLifeMarkets(runSeed: string): ChapterMarket[] {
  return seededProfiles(runSeed, '1').map(({ market }) => ({ ...market }));
}

export function seededLifeMarketsV2(runSeed: string): ChapterMarket[] {
  return seededProfiles(runSeed, '2').map(({ market }) => ({ ...market }));
}

function seededProfile(market: ChapterMarket) {
  const match = SEEDED_LIFE_MARKET_SEED.exec(market.seed);
  if (!match) return;
  const profile = seededProfiles(match[2]!, match[1] as SeededMarketVersion)[Number(match[3]) - 1]!;
  if (sameMarketWorld(profile.market, market)) return profile;
}

export function isSeededLifeMarket(market: ChapterMarket): boolean {
  const profile = seededProfile(market);
  return !!profile && sameMarket(profile.market, market);
}

/** 새 경제 규칙은 이 시장에서 시작한 판에만 적용한다. */
export function isRecoveryLifeMarket(market: ChapterMarket): boolean {
  return !!seededProfile(market) || recoveryLifeMarkets.some(known => sameMarketWorld(market, known));
}

/** 자료 생성은 같은 세계의 다른 진입일도 열 수 있다. */
export function lifeMarketSeriesEvents(market: ChapterMarket): LifeMarketSeriesEvents | undefined {
  return seededProfile(market)?.events ?? allSeriesProfiles.find(({ market: known }) => sameMarketWorld(market, known))?.events;
}

/** 이미 시작한 판은 다음 나이에서도 시작할 때의 시장 규격을 쓴다. */
export function nextLifeMarket(current: ChapterMarket, chapter: number): ChapterMarket | undefined {
  const seeded = SEEDED_LIFE_MARKET_SEED.exec(current.seed);
  if (seeded && isSeededLifeMarket(current)) {
    const next = seededProfiles(seeded[2]!, seeded[1] as SeededMarketVersion)[chapter];
    return next && { ...next.market };
  }
  for (const markets of lifeMarketSequences) {
    if (markets.some(known => sameMarket(current, known))) return markets[chapter];
  }
  if (sameMarket(current, candidateMarket)) return previousLifeMarkets[chapter];
}
