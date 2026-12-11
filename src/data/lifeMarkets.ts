import { ARRIVAL_TEST_MARKET } from './chapterMarkets.ts';
import { FIRST_CHAPTER } from './firstChapter.ts';
import { FIRST_LIFE_MARKET_EVENTS } from './firstLifeMarketEvents.ts';
import { HOLIDAYS } from './holidays.ts';
import { LIFE_MARKET_SERIES_EVENTS, PACED_LIFE_MARKET_SERIES_EVENTS, PREVIOUS_LIFE_MARKET_SERIES_EVENTS, type LifeMarketSeriesEvents } from './lifeMarketSeriesEvents.ts';
import type { ChapterMarket } from '../engine/chapterProgress.ts';
import { chapterMarketVersion, firstLifeMarketVersion, lifeMarketSeriesVersion } from '../engine/checkpoints.ts';

function withVersion({ seed, startDate, entryDate }: Omit<ChapterMarket, 'dataVersion'>, balanced = false): ChapterMarket {
  return { seed, startDate, entryDate, dataVersion: chapterMarketVersion(seed, startDate, HOLIDAYS, balanced) };
}

export function sameMarket(a: ChapterMarket, b: ChapterMarket): boolean {
  return a.seed === b.seed && a.startDate === b.startDate && a.entryDate === b.entryDate && a.dataVersion === b.dataVersion;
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

function seriesProfilesFor(chapters: typeof LIFE_MARKET_SERIES_EVENTS) {
  return chapters.map((chapter, index) => {
    const events: LifeMarketSeriesEvents = index === 0 ? {
      ...chapter,
      templates: [...FIRST_LIFE_MARKET_EVENTS.templates, ...chapter.templates],
      schedule: [...FIRST_LIFE_MARKET_EVENTS.schedule, ...chapter.schedule],
    } : chapter;
    const { seed, startDate, entryDate } = lifeMarketDates[index]!;
    const dataVersion = lifeMarketSeriesVersion(seed, startDate, HOLIDAYS, events);
    return { market: { seed, startDate, entryDate, dataVersion }, events };
  });
}

const seriesProfiles = seriesProfilesFor(LIFE_MARKET_SERIES_EVENTS);
const pacedSeriesProfiles = seriesProfilesFor(PACED_LIFE_MARKET_SERIES_EVENTS);
const previousSeriesProfiles = seriesProfilesFor(PREVIOUS_LIFE_MARKET_SERIES_EVENTS);
const allSeriesProfiles = [...seriesProfiles, ...pacedSeriesProfiles, ...previousSeriesProfiles];
export const lifeMarkets = seriesProfiles.map(profile => profile.market);
export const previousPacedLifeMarkets = pacedSeriesProfiles.map(profile => profile.market);
export const previousSeriesLifeMarkets = previousSeriesProfiles.map(profile => profile.market);
export const lifeMarketSequences = [lifeMarkets, previousPacedLifeMarkets, previousSeriesLifeMarkets, previousAiLifeMarkets, previousBalancedLifeMarkets, previousLifeMarkets];

/** 자료 생성은 같은 세계의 다른 진입일도 열 수 있다. */
export function lifeMarketSeriesEvents(market: ChapterMarket): LifeMarketSeriesEvents | undefined {
  return allSeriesProfiles.find(({ market: known }) =>
    known.dataVersion === market.dataVersion && known.seed === market.seed && known.startDate === market.startDate)?.events;
}

/** 이미 시작한 판은 다음 나이에서도 시작할 때의 시장 규격을 쓴다. */
export function nextLifeMarket(current: ChapterMarket, chapter: number): ChapterMarket | undefined {
  for (const markets of lifeMarketSequences) {
    if (markets.some(known => sameMarket(current, known))) return markets[chapter];
  }
  if (sameMarket(current, candidateMarket)) return previousLifeMarkets[chapter];
}
