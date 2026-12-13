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

/** 새 경제 규칙은 이 시장에서 시작한 판에만 적용한다. */
export function isRecoveryLifeMarket(market: ChapterMarket): boolean {
  return recoveryLifeMarkets.some(known => sameMarketWorld(market, known));
}

/** 자료 생성은 같은 세계의 다른 진입일도 열 수 있다. */
export function lifeMarketSeriesEvents(market: ChapterMarket): LifeMarketSeriesEvents | undefined {
  return allSeriesProfiles.find(({ market: known }) => sameMarketWorld(market, known))?.events;
}

/** 이미 시작한 판은 다음 나이에서도 시작할 때의 시장 규격을 쓴다. */
export function nextLifeMarket(current: ChapterMarket, chapter: number): ChapterMarket | undefined {
  for (const markets of lifeMarketSequences) {
    if (markets.some(known => sameMarket(current, known))) return markets[chapter];
  }
  if (sameMarket(current, candidateMarket)) return previousLifeMarkets[chapter];
}
